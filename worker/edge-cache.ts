/**
 * Edge cache for signed-out visitors.
 *
 * Every page on this site is dynamic (it calls Clerk's `auth()`), so without
 * this each request renders the whole React tree in the Worker. That render is
 * ~30 ms of CPU at the median, three times the Workers Free limit of 10 ms, and
 * about one request in five was being killed for it.
 *
 * A signed-out visitor gets the same HTML as every other signed-out visitor, so
 * that HTML is kept in the colo's Cache API for a few minutes. A hit costs no
 * render, no Clerk call and no D1 read. Signed-in visitors always bypass it.
 *
 * Route responses that already declare themselves shareable (`public` plus
 * `s-maxage`: the Discord forum, statistics and sitemap) are stored for the time
 * they ask for. Cloudflare's CDN never caches what a Worker returns, so those
 * headers did nothing until now.
 */

/** Only the real site: workers.dev is what CI smoke-tests, so it stays live. */
const CACHEABLE_HOSTS = new Set(["windowsonarm.org", "www.windowsonarm.org"]);

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/** App pages: /<post uuid>. */
export const APP_PAGE = new RegExp(`^/(${UUID})$`, "i");

/**
 * Seconds a signed-out copy of each page may be served. These bound how stale a
 * page can look to a signed-out visitor after an edit; signed-in users, the
 * ones who edit and vote, always see a fresh render.
 */
const PAGE_TTLS: ReadonlyArray<readonly [RegExp, number]> = [
  [/^\/$/, 300],
  [APP_PAGE, 900],
  [/^\/statistics$/, 900],
  [new RegExp(`^/blog/${UUID}$`, "i"), 1800],
  [/^\/(privacy-policy|terms-of-service)$/, 86400],
];

/** Click ids and campaign tags change the URL, never the page. */
const IGNORED_PARAMS = /^(utm_.*|fbclid|gclid|gbraid|wbraid|msclkid|ref|ci)$/i;

const ORIGINAL_CACHE_CONTROL = "x-origin-cache-control";

/**
 * Whether the request carries a Clerk session. Clerk suffixes its cookie names
 * per instance in newer versions, hence the prefix match. `__client_uat=0` is
 * what a signed-out browser carries once Clerk has loaded.
 */
export const hasClerkSession = (cookieHeader: string | null): boolean => {
  if (!cookieHeader) return false;

  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;

    const name = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();

    if (name === "__session" || name.startsWith("__session_")) {
      if (value !== "") return true;
    }

    if (name === "__client_uat" || name.startsWith("__client_uat_")) {
      if (value !== "" && value !== "0") return true;
    }
  }

  return false;
};

/**
 * Client-side navigations and prefetches ask for the RSC payload of a route
 * rather than its HTML, and its shape depends on the router state the client
 * sends. They are not cached.
 */
const isRscRequest = (request: Request, url: URL): boolean =>
  url.searchParams.has("_rsc") ||
  request.headers.has("rsc") ||
  request.headers.has("next-router-prefetch") ||
  request.headers.has("next-router-state-tree");

/** Whether the request is one this cache may answer at all. */
export const isCacheableRequest = (request: Request): boolean => {
  if (request.method !== "GET") return false;

  const url = new URL(request.url);

  if (!CACHEABLE_HOSTS.has(url.hostname)) return false;
  if (isRscRequest(request, url)) return false;
  // Clerk's handshake and sync redirects carry their state in the query.
  for (const name of url.searchParams.keys()) {
    if (name.startsWith("__clerk")) return false;
  }

  return !hasClerkSession(request.headers.get("cookie"));
};

/**
 * The cache key: the URL without tracking parameters, in a stable order, and
 * tied to the deployment. A page rendered by an older deployment references
 * chunk files that no longer exist, so it must never be served after a deploy.
 */
export const cacheKey = (request: Request, versionId: string): Request => {
  const url = new URL(request.url);
  const kept = [...url.searchParams.entries()]
    .filter(([name]) => !IGNORED_PARAMS.test(name))
    .sort(([a], [b]) => a.localeCompare(b));

  url.search = "";
  for (const [name, value] of kept) url.searchParams.append(name, value);
  url.searchParams.set("__deployment", versionId);

  return new Request(url.toString(), { method: "GET" });
};

const sharedMaxAge = (cacheControl: string | null): number | null => {
  if (!cacheControl || !/\bpublic\b/i.test(cacheControl)) return null;

  const match = /\bs-maxage=(\d+)/i.exec(cacheControl);
  const seconds = match ? Number(match[1]) : 0;

  return seconds > 0 ? seconds : null;
};

/** How long `response` to a request for `pathname` may be kept, or null. */
export const ttlFor = (pathname: string, response: Response): number | null => {
  if (response.status !== 200) return null;
  // A response that sets a cookie belongs to one visitor.
  if (response.headers.has("set-cookie")) return null;

  const declared = sharedMaxAge(response.headers.get("cache-control"));
  if (declared !== null) return declared;

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) return null;

  for (const [pattern, ttl] of PAGE_TTLS) {
    if (pattern.test(pathname)) return ttl;
  }

  return null;
};

/**
 * The copy that goes into the cache. Its Cache-Control is what the Cache API
 * reads for the lifetime; the route's own header is kept aside and put back on
 * the way out, so browsers keep obeying the app's `no-store` on HTML and never
 * reuse a signed-out page after the visitor signs in.
 */
export const toCacheable = (response: Response, ttl: number): Response => {
  const headers = new Headers(response.headers);

  headers.set(ORIGINAL_CACHE_CONTROL, response.headers.get("cache-control") ?? "");
  headers.set("cache-control", `public, max-age=${ttl}`);
  // The key already separates everything that varies; the Cache API cannot
  // store some Vary values at all.
  headers.delete("vary");
  headers.delete("set-cookie");

  return new Response(response.body, { status: response.status, headers });
};

/** A cached copy, with the route's own Cache-Control restored. */
export const fromCache = (cached: Response): Response => {
  const headers = new Headers(cached.headers);
  const original = headers.get(ORIGINAL_CACHE_CONTROL);

  headers.delete(ORIGINAL_CACHE_CONTROL);
  if (original) {
    headers.set("cache-control", original);
  } else {
    headers.delete("cache-control");
  }
  headers.set("x-edge-cache", "HIT");

  return new Response(cached.body, { status: cached.status, headers });
};

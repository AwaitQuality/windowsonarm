import type { R2Bucket } from "@cloudflare/workers-types";

/**
 * A second, global layer behind the per-colo edge cache (edge-cache.ts), for
 * the signed-out copies of app and blog pages.
 *
 * The Cache API is per data centre. Crawlers sweep the ~600 app pages from many
 * data centres, rarely asking one of them for the same page twice within its
 * 15 minutes, so ~95% of app and blog page requests were rendered from scratch:
 * 60–600 ms of CPU each against the free plan's 10 ms. A copy kept in R2 is
 * shared by every data centre, so a page is rendered once per deployment and
 * then read back, wherever the next crawler comes from.
 *
 * Copies are kept for STORE_TTL_SECONDS and dropped sooner when the data behind
 * them changes (see `invalidate`), so a signed-out visitor never sees a vote,
 * review or edit hours late.
 *
 * Every failure here is swallowed: R2 trouble must cost a render, never a page.
 */

/** How long a stored page may be served. Invalidation covers changes sooner. */
const STORE_TTL_SECONDS = 6 * 60 * 60;

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/** The pages worth storing: the ones crawlers sweep. */
const STORED_PAGE = new RegExp(`^/(?:blog/)?(${UUID})$`, "i");

/** A UUID anywhere in an API path names the post (or blog post) it changes. */
const ID_IN_PATH = new RegExp(UUID, "i");

const PREFIX = "pages/";
const GENERATION_KEY = `${PREFIX}generation`;

/**
 * The generation is part of every key, so bumping it drops every stored page
 * at once: used for changes that touch many pages (statuses, tags, categories)
 * or whose page cannot be told from the request.
 *
 * Each isolate remembers it briefly rather than reading R2 on every miss; a
 * bump reaches the other isolates within this window.
 */
const GENERATION_MEMO_MS = 30_000;
let generationMemo: { value: string; expires: number } | null = null;

const readGeneration = async (bucket: R2Bucket): Promise<string> => {
  const now = Date.now();
  if (generationMemo && generationMemo.expires > now) return generationMemo.value;

  const object = await bucket.get(GENERATION_KEY);
  const value = object ? (await object.text()).trim() || "0" : "0";
  generationMemo = { value, expires: now + GENERATION_MEMO_MS };

  return value;
};

/** The post or blog post id a stored page belongs to, or null. */
export const storedPageId = (pathname: string): string | null => {
  const match = STORED_PAGE.exec(pathname);
  return match ? match[1].toLowerCase() : null;
};

/**
 * Only query-free page URLs are stored (the caller checks), so a page has
 * exactly one key and `invalidate` can always find it.
 */
const pageKey = (deployment: string, generation: string, pathname: string): string =>
  `${PREFIX}${deployment}/${generation}${pathname.toLowerCase()}`;

interface StoredMeta {
  storedAt: string;
  headers: string;
}

/** Headers that are per response, or that the edge cache layer manages. */
const DROPPED_HEADERS = new Set(["set-cookie", "vary", "date", "content-length"]);

/**
 * customMetadata is capped at 2 KB in total. A response whose headers do not
 * fit is simply not stored.
 */
const MAX_HEADERS_JSON = 1800;

/** The stored copy of the page at `pathname`, if there is a fresh one. */
export const readPage = async (
  bucket: R2Bucket,
  deployment: string,
  pathname: string
): Promise<Response | null> => {
  try {
    const generation = await readGeneration(bucket);
    const object = await bucket.get(pageKey(deployment, generation, pathname));
    if (!object) return null;

    const meta = object.customMetadata as Partial<StoredMeta> | undefined;
    const storedAt = Number(meta?.storedAt);
    if (!meta?.headers || !Number.isFinite(storedAt)) return null;
    if (Date.now() - storedAt > STORE_TTL_SECONDS * 1000) return null;

    const headers = new Headers(JSON.parse(meta.headers) as [string, string][]);
    return new Response(object.body as unknown as ReadableStream, { status: 200, headers });
  } catch (error: unknown) {
    console.error("Page store read failed:", error);
    return null;
  }
};

/** Stores a rendered page. `response` must be a 200 meant for anyone. */
export const writePage = async (
  bucket: R2Bucket,
  deployment: string,
  pathname: string,
  response: Response
): Promise<void> => {
  try {
    const headers = [...response.headers.entries()].filter(
      ([name]) => !DROPPED_HEADERS.has(name.toLowerCase())
    );
    const headersJson = JSON.stringify(headers);
    if (headersJson.length > MAX_HEADERS_JSON) return;

    const generation = await readGeneration(bucket);
    const body = await response.arrayBuffer();

    await bucket.put(pageKey(deployment, generation, pathname), body, {
      httpMetadata: { contentType: response.headers.get("content-type") ?? undefined },
      customMetadata: { storedAt: String(Date.now()), headers: headersJson },
    });
  } catch (error: unknown) {
    console.error("Page store write failed:", error);
  }
};

/**
 * Drops the stored pages a successful API write may have changed.
 *
 * A write that names its post in the path (edit, review, status vote, admin
 * edit) or, for upvotes, in the body, drops that page. Anything else bumps the
 * generation and drops them all; those writes are rare (admin changes to
 * statuses, tags or categories, review moderation, new submissions).
 */
export const invalidate = async (
  bucket: R2Bucket,
  deployment: string,
  pathname: string,
  postIdFromBody: string | null
): Promise<void> => {
  try {
    const id = ID_IN_PATH.exec(pathname)?.[0]?.toLowerCase() ?? postIdFromBody?.toLowerCase();
    const touchesOnePost =
      id !== undefined &&
      id !== null &&
      (/^\/api\/v1\/posts\//.test(pathname) ||
        /^\/api\/v1\/admin\/posts\//.test(pathname) ||
        /^\/api\/v1\/blog\//.test(pathname));

    if (touchesOnePost) {
      const generation = await readGeneration(bucket);
      await bucket.delete([
        pageKey(deployment, generation, `/${id}`),
        pageKey(deployment, generation, `/blog/${id}`),
      ]);
      return;
    }

    const generation = String(Date.now());
    await bucket.put(GENERATION_KEY, generation);
    generationMemo = { value: generation, expires: Date.now() + GENERATION_MEMO_MS };
  } catch (error: unknown) {
    console.error("Page store invalidation failed:", error);
  }
};

/**
 * Requests the Worker answers itself, without starting Next.js.
 *
 * Anything that is not one of the app's routes used to fall through to the
 * `[id]` page: `/favicon.ico`, `/admin`, `/wp-login.php`, `/shutdown.php`… Each
 * was a full render with Clerk and a D1 lookup for an "app" with that id, about
 * 60 ms of CPU at the median and over 400 ms on a cold isolate, to produce a
 * soft 404. On the free plan's 10 ms budget those were among the requests killed
 * outright, and they made up a steady share of the daily CPU-limit alerts.
 */

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/**
 * Every path Next.js can answer with something other than a 404. Keep in step
 * with `app/`: a route missing here is answered 404 before Next sees it.
 */
const KNOWN_ROUTES: ReadonlyArray<RegExp> = [
  /^\/$/,
  new RegExp(`^/${UUID}/?$`, "i"),
  new RegExp(`^/blog/${UUID}/?$`, "i"),
  /^\/(statistics|privacy-policy|terms-of-service)\/?$/,
  /^\/sitemap\.xml$/,
  /^\/auth\/(signin|signup)(\/.*)?$/,
  /^\/api\//,
  /^\/_next\//,
];

export const isKnownRoute = (pathname: string): boolean =>
  KNOWN_ROUTES.some((route) => route.test(pathname));

/**
 * Icons that browsers, feed readers and crawlers ask for at the site root by
 * convention. The files live in public/favicons/, which the asset server only
 * answers under that prefix, so the root requests reached Next.js instead.
 */
const ROOT_ICONS: Readonly<Record<string, string>> = {
  "/favicon.ico": "/favicons/favicon.ico",
  "/apple-touch-icon.png": "/favicons/apple-touch-icon.png",
  "/apple-touch-icon-precomposed.png": "/favicons/apple-touch-icon.png",
  "/android-chrome-192x192.png": "/favicons/android-chrome-192x192.png",
  "/android-chrome-512x512.png": "/favicons/android-chrome-512x512.png",
  "/favicon-16x16.png": "/favicons/favicon-16x16.png",
  "/favicon-32x32.png": "/favicons/favicon-32x32.png",
  "/mstile-150x150.png": "/favicons/mstile-150x150.png",
  "/safari-pinned-tab.svg": "/favicons/safari-pinned-tab.svg",
  "/browserconfig.xml": "/favicons/browserconfig.xml",
  "/site.webmanifest": "/favicons/site.webmanifest",
};

export const rootIconAsset = (pathname: string): string | null =>
  ROOT_ICONS[pathname] ?? null;

/**
 * A real 404, which is also what search engines should see for these paths:
 * Next.js could only render a soft 404 (status 200) through the `[id]` page.
 */
export const notFound = (): Response =>
  new Response("Not found", {
    status: 404,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
      "x-robots-tag": "noindex",
    },
  });

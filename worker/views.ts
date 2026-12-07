import type { D1Database } from "@cloudflare/workers-types";

/**
 * View counting, done in the Worker entry rather than inside the page render.
 *
 * The page render cannot do it any more: anonymous page views are served from
 * the edge cache (worker/edge-cache.ts) without running Next.js at all. Doing it
 * here also takes Prisma out of the hot path — two raw statements in one batch.
 */

/** Same digest lib/api.ts used to write, so existing rows keep deduplicating. */
const hashIp = async (ip: string, secret: string): Promise<string> => {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(ip));

  return Array.from(new Uint8Array(mac))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

/**
 * Crawlers and link-preview fetchers were counted as views while the count was
 * taken during server rendering. They are not readers, and each one cost a
 * View row and six D1 row writes.
 */
const NON_HUMAN_AGENT =
  /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|preview|embed|monitor|curl|wget|python|headless/i;

export interface ViewEnv {
  DB: D1Database;
  VIEW_IP_HASH_SECRET?: string;
}

/**
 * Records one view per visitor per post and bumps the denormalised counter.
 *
 * The unique (post_id, ip_hash) index is what keeps the counter honest: a
 * repeat visitor's INSERT fails, and because D1 runs a batch as one
 * transaction, the increment is rolled back with it. The same happens for a
 * post id that does not exist, through the foreign key.
 */
export const recordView = async (
  env: ViewEnv,
  postId: string,
  request: Request
): Promise<void> => {
  const secret = env.VIEW_IP_HASH_SECRET;

  if (!secret) {
    // Fail closed: an unkeyed or plaintext value would reintroduce the
    // per-visitor browsing history the hash exists to avoid.
    console.warn("VIEW_IP_HASH_SECRET is not set; skipping view tracking.");
    return;
  }

  if (NON_HUMAN_AGENT.test(request.headers.get("user-agent") ?? "")) {
    return;
  }

  // Set by Cloudflare's edge; x-forwarded-for would let a client inflate
  // views_count, which drives public ordering.
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const ipHash = await hashIp(ip, secret);
  // The format Prisma's D1 adapter writes, so every row compares alike.
  const createdAt = new Date().toISOString().replace("Z", "+00:00");

  try {
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO "View" ("id", "post_id", "ip_hash", "created_at") VALUES (?, ?, ?, ?)`
      ).bind(crypto.randomUUID(), postId, ipHash, createdAt),
      env.DB.prepare(
        `UPDATE "Post" SET "views_count" = "views_count" + 1 WHERE "id" = ?`
      ).bind(postId),
    ]);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);

    // Already counted, or no such post. Both are expected.
    if (!/UNIQUE constraint|FOREIGN KEY constraint/i.test(message)) {
      console.error("Unexpected error while recording a view:", message);
    }
  }
};

/**
 * How long a visitor stays deduplicated for a post. A reader coming back after
 * this counts again, which is the usual definition of a unique view anyway.
 */
const VIEW_RETENTION = "-30 days";

/**
 * Rows looked at per run. Each deleted row also costs two index entries, so a
 * run of 600 is ~1,800 rows written; hourly that is ~43k of the free plan's
 * 100k daily writes, leaving the rest for the app. The ~400k-row backlog
 * clears in about four weeks, after which a run deletes ~one hour of views.
 */
const TRIM_BATCH = 600;

/**
 * Deletes the oldest View rows past the retention window.
 *
 * Works through the oldest TRIM_BATCH rows by rowid (insertion order) instead
 * of filtering the whole table on created_at, which has no index: that keeps a
 * run to ~TRIM_BATCH rows read, where a full scan would be the 400k rows the
 * statistics page was already paying for. julianday() reads both the ISO
 * strings Prisma writes and the "YYYY-MM-DD HH:MM:SS" SQL default.
 */
export const trimViews = async (db: D1Database): Promise<number> => {
  const result = await db
    .prepare(
      `DELETE FROM "View" WHERE rowid IN (
         SELECT rowid FROM (
           SELECT rowid, "created_at" FROM "View" ORDER BY rowid LIMIT ?
         )
         WHERE julianday("created_at") < julianday('now', ?)
       )`
    )
    .bind(TRIM_BATCH, VIEW_RETENTION)
    .run();

  return result.meta.changes ?? 0;
};

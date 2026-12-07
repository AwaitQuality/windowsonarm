import { unstable_cache } from "next/cache";

interface Entry {
  value: unknown;
  expires: number;
}

/** Bounds memory when a cached function is keyed by id (the forum route). */
const MAX_ENTRIES_PER_FUNCTION = 500;

/**
 * `unstable_cache`, with a per-isolate memory layer in front of it.
 *
 * `unstable_cache` stores its entries in OpenNext's incremental cache, which is
 * R2. When R2 cannot be reached (on this account it was never enabled, so every
 * read failed with error 10042) each call silently recomputes: the 1-hour
 * `getInfo` cache ran ~450 times a day. The memory layer keeps a computed
 * value in the isolate for the same `revalidate` window, so a warm Worker
 * answers repeat calls with no R2 or D1 traffic at all, whatever state R2 is in.
 *
 * Only settled values are kept, never promises: a promise created while serving
 * one request and awaited by another trips workerd's cross-request I/O check.
 * Values are stored as JSON, the form `unstable_cache` itself returns on a cache
 * hit, so callers see the same shape either way.
 */
export const cached = <Args extends string[], Result>(
  fn: (...args: Args) => Promise<Result>,
  keyParts: string[],
  { revalidate }: { revalidate: number }
): ((...args: Args) => Promise<Result>) => {
  const persistent = unstable_cache(fn, keyParts, { revalidate });
  const memory = new Map<string, Entry>();

  return async (...args: Args): Promise<Result> => {
    const key = JSON.stringify(args);
    const now = Date.now();
    const hit = memory.get(key);

    if (hit && hit.expires > now) {
      return hit.value as Result;
    }

    const value = JSON.parse(JSON.stringify(await persistent(...args))) as Result;

    if (memory.size >= MAX_ENTRIES_PER_FUNCTION) {
      // Maps iterate in insertion order: drop the oldest entry.
      const oldest = memory.keys().next().value;
      if (oldest !== undefined) memory.delete(oldest);
    }
    memory.delete(key);
    memory.set(key, { value, expires: now + revalidate * 1000 });

    return value;
  };
};

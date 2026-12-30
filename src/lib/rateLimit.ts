const WINDOW_MS = 60_000;
const MAX_KEYS = 5_000;

/** Counts requests per key in this process. Several server instances each keep their own count. */
export function createRateLimit(max: number, now: () => number = Date.now) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (key: string): boolean => {
    const time = now();
    const entry = hits.get(key);
    if (entry && entry.resetAt > time) return ++entry.count <= max;
    if (hits.size >= MAX_KEYS) {
      for (const [old, value] of hits) if (value.resetAt <= time) hits.delete(old);
      if (hits.size >= MAX_KEYS) hits.delete(hits.keys().next().value!);
    }
    hits.set(key, { count: 1, resetAt: time + WINDOW_MS });
    return true;
  };
}

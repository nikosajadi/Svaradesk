// Counts actions per key (for example per visitor) inside a time window.
// Kept in memory, so it works for one server process.

export type RateLimiter = {
  // true if the action is allowed, false if the key is over the limit
  allow(key: string): boolean;
};

export function createRateLimiter(limit: number, windowMs: number, now: () => number = Date.now): RateLimiter {
  const hits = new Map<string, number[]>();

  // Drop old keys now and then, so the map doesn't grow forever
  const sweep = setInterval(() => {
    const t = now();
    for (const [key, times] of hits) {
      if (times.every((x) => t - x >= windowMs)) hits.delete(key);
    }
  }, windowMs);
  sweep.unref();

  return {
    allow(key) {
      const t = now();
      const recent = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return false;
      }
      recent.push(t);
      hits.set(key, recent);
      return true;
    },
  };
}

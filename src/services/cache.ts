import { redis } from "../config/redis";

export const getOrSet = async <T>(
  key: string,
  ttlSeconds: number,
  fn: () => Promise<T>
): Promise<T> => {
  if (redis) {
    try {
      const hit = await redis.get(key);
      if (hit) return JSON.parse(hit) as T;
    } catch {
      /* cache unavailable: fall through to the database */
    }
  }

  const fresh = await fn();

  if (redis) {
    try {
      await redis.set(key, JSON.stringify(fresh), "EX", ttlSeconds);
    } catch {
      /* ignore */
    }
  }
  return fresh;
};

// Delete cached keys; patterns like "events:list:*" are allowed
export const invalidate = async (...patterns: string[]): Promise<void> => {
  if (!redis) return;
  try {
    for (const pattern of patterns) {
      const keys: string[] = [];
      for await (const batch of redis.scanStream({ match: pattern, count: 100 })) {
        keys.push(...(batch as string[]));
      }
      if (keys.length) await redis.del(...keys);
    }
  } catch {
    /* ignore */
  }
};
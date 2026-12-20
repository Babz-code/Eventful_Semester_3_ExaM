import Redis from "ioredis";

// null when REDIS_URL isn't set, so the app still works without a cache
export const redis: Redis | null = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 1, enableOfflineQueue: false })
  : null;

redis?.on("connect", () => console.log("Redis connected"));
redis?.on("error", (err) => console.error("Redis error:", err.message));
import { redisClient } from "../config/redis.js";

const FEED_CACHE_PREFIX = "projects:feed:";
const FEED_TTL_SECONDS = 60;

// 1. Build a deterministic Redis key from query filters
export function buildProjectFeedCacheKey(query = {}) {
  const normalized = {
    tech: query.tech ? String(query.tech).trim().toLowerCase() : "",
    compensation: query.compensation ? String(query.compensation).trim().toUpperCase() : "",
    minStipend: query.minStipend ? String(query.minStipend).trim() : "",
    persona: query.persona ? String(query.persona).trim().toUpperCase() : "",
    stage: query.stage ? String(query.stage).trim().toUpperCase() : "",
  };

  return `${FEED_CACHE_PREFIX}${JSON.stringify(normalized)}`;
}

// 2. Read cached feed if Redis is connected
export async function getCachedProjectFeed(cacheKey) {
  if (!redisClient.isOpen) return null;

  const raw = await redisClient.get(cacheKey);
  if (!raw) return null;

  return JSON.parse(raw);
}

// 3. Store feed result in Redis for 60 seconds
export async function setCachedProjectFeed(cacheKey, projects) {
  if (!redisClient.isOpen) return;

  await redisClient.set(cacheKey, JSON.stringify(projects), {
    EX: FEED_TTL_SECONDS,
  });
}

// 4. Clear all feed cache keys when a project or role is created/updated
export async function invalidateProjectFeedCache() {
  if (!redisClient.isOpen) return;

  const keys = await redisClient.keys(`${FEED_CACHE_PREFIX}*`);
  if (keys.length > 0) {
    await redisClient.del(keys);
  }
}

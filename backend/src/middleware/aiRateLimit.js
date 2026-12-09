import { redisClient } from "../config/redis.js";

const MAX_REQUESTS_PER_HOUR = 15;
const WINDOW_SECONDS = 3600;

// Fallback memory store only when Redis is unavailable locally
const memoryFallback = new Map();

export async function aiRateLimit(req, res, next) {
  try {
    const userId = req.user?.id || req.ip;
    const key = `rate:ai:${userId}`;

    if (redisClient.isOpen) {
      const currentCount = await redisClient.incr(key);
      if (currentCount === 1) {
        await redisClient.expire(key, WINDOW_SECONDS);
      }

      if (currentCount > MAX_REQUESTS_PER_HOUR) {
        return res.status(429).json({
          success: false,
          message: `AI rate limit exceeded (${MAX_REQUESTS_PER_HOUR} requests/hour). Try again later.`,
        });
      }

      return next();
    }

    // Fallback path if Redis is not connected
    const now = Date.now();
    const record = memoryFallback.get(key);
    if (!record || now > record.resetAt) {
      memoryFallback.set(key, { count: 1, resetAt: now + WINDOW_SECONDS * 1000 });
      return next();
    }

    record.count += 1;
    if (record.count > MAX_REQUESTS_PER_HOUR) {
      return res.status(429).json({
        success: false,
        message: `AI rate limit exceeded (${MAX_REQUESTS_PER_HOUR} requests/hour). Try again later.`,
      });
    }

    return next();
  } catch (err) {
    next(err);
  }
}

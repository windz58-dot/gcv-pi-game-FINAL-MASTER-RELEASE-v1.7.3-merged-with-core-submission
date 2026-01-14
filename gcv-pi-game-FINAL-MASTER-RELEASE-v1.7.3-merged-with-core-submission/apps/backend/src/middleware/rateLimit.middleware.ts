/**
 * Rate Limit Middleware (v1.7.3)
 * Sliding window rate limiting using Redis ZSET.
 * Intended for API layer before expensive work.
 *
 * Env:
 * - REDIS_URL
 * - RATE_LIMIT_PER_IP_PER_MINUTE (default 120)
 */
import { createClient } from "redis";

export function rateLimitMiddleware(opts?: { limitPerMinute?: number }) {
  const limit = opts?.limitPerMinute ?? Number(process.env.RATE_LIMIT_PER_IP_PER_MINUTE || 120);
  const redis = createClient({ url: process.env.REDIS_URL || "redis://redis:6379" });

  async function ensure() { if (!redis.isOpen) await redis.connect(); }

  return async function (req: any, reply: any) {
    await ensure();
    const ip = (req.headers["x-forwarded-for"] ? String(req.headers["x-forwarded-for"]).split(",")[0].trim() : req.ip) || "unknown";
    const now = Date.now();
    const windowMs = 60_000;
    const key = `rl:${ip}:${Math.floor(now / windowMs)}`;
    const member = `${now}:${Math.random().toString(16).slice(2)}`;

    // ZADD + ZCARD within the minute bucket; expire key quickly
    await redis.zAdd(key, [{ score: now, value: member }]);
    await redis.expire(key, 90);

    const count = await redis.zCard(key);
    if (Number(count) > limit) {
      reply.header("retry-after", "60");
      return reply.code(429).send({ ok: false, error: "rate_limited", limitPerMinute: limit });
    }
  };
}

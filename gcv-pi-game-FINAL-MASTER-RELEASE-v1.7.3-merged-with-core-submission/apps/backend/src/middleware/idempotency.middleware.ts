/**
 * Idempotency Middleware (v1.7.1)
 * Optional but recommended for all POST endpoints that can be retried.
 *
 * Client sends: `Idempotency-Key: <uuid>`
 * Server stores: response keyed by (wallet, route, key) for TTL
 * Replays return stored response
 *
 * Storage: Redis
 */
import crypto from "node:crypto";
import { createClient } from "redis";

export function idempotencyGuard(opts?: { ttlSeconds?: number }) {
  const ttl = opts?.ttlSeconds ?? 600;
  const redis = createClient({ url: process.env.REDIS_URL || "redis://redis:6379" });

  async function ensure() {
    if (!redis.isOpen) await redis.connect();
  }

  return async function (req: any, reply: any) {
    const key = req.headers["idempotency-key"];
    if (!key) return;

    const wallet = req.identity?.wallet || "anonymous";
    const route = `${req.method}:${req.url}`;
    const hash = crypto.createHash("sha256").update(`${wallet}:${route}:${key}`).digest("hex");
    const rk = `idem:${hash}`;

    await ensure();
    const cached = await redis.get(rk);
    if (cached) {
      const payload = JSON.parse(cached);
      reply.code(payload.statusCode).send(payload.body);
      return reply;
    }

    const originalSend = reply.send.bind(reply);
    reply.send = (body: any) => {
      const statusCode = reply.statusCode || 200;
      redis.set(rk, JSON.stringify({ statusCode, body }), { EX: ttl }).catch(() => {});
      return originalSend(body);
    };
  };
}

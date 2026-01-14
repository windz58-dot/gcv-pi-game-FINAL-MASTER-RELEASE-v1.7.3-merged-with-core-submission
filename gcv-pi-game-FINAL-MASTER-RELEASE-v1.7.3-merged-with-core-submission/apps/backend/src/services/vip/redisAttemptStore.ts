/**
 * Redis Attempt Store (v1.7.1)
 * Atomic INCR per (wallet,game,windowKey) with TTL.
 * Requires dependency: `redis`
 */
import type { AttemptStore } from "./attemptLedger.service";
import { createClient } from "redis";

export class RedisAttemptStore implements AttemptStore {
  private client = createClient({ url: process.env.REDIS_URL || "redis://redis:6379" });

  private async ensure() {
    if (!this.client.isOpen) await this.client.connect();
  }

  async reserveAttempt(key: string, ttlSeconds: number): Promise<{ used: number }> {
    await this.ensure();
    const used = await this.client.incr(key);
    const curTtl = await this.client.ttl(key);
    if (curTtl < 0) await this.client.expire(key, ttlSeconds);
    return { used: Number(used) };
  }

  async finalizeAttempt(_key: string): Promise<void> {
    // INCR already counts as used; finalize kept for interface parity
  }

  async releaseAttempt(key: string): Promise<void> {
    await this.ensure();
    const used = await this.client.decr(key);
    if (Number(used) < 0) await this.client.set(key, "0");
  }

  async getUsed(key: string): Promise<number> {
    await this.ensure();
    const v = await this.client.get(key);
    return v ? Number(v) : 0;
  }
}

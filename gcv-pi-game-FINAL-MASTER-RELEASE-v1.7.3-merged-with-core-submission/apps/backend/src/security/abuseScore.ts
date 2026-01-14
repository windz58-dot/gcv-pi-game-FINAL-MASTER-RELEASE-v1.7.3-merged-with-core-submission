/**
 * Abuse Score (v1.7.3)
 * Lightweight scoring to gate high-risk actions.
 * Storage: Redis (TTL) to avoid permanent identity tracking.
 *
 * Signals:
 * - repeated invalid tokens
 * - repeated attempt denials
 * - repeated vip denials
 */
import { createClient } from "redis";

export class AbuseScore {
  private redis = createClient({ url: process.env.REDIS_URL || "redis://redis:6379" });
  private async ensure(){ if (!this.redis.isOpen) await this.redis.connect(); }

  private key(wallet: string){ return `abuse:${wallet}`; }

  async add(wallet: string, points: number, ttlSeconds = 3600) {
    await this.ensure();
    const k = this.key(wallet);
    const v = await this.redis.incrBy(k, points);
    await this.redis.expire(k, ttlSeconds);
    return Number(v);
  }

  async get(wallet: string) {
    await this.ensure();
    const v = await this.redis.get(this.key(wallet));
    return v ? Number(v) : 0;
  }

  async isBlocked(wallet: string) {
    const score = await this.get(wallet);
    const threshold = Number(process.env.ABUSE_BLOCK_THRESHOLD || 50);
    return score >= threshold;
  }
}

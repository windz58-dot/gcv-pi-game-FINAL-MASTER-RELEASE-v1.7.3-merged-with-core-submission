/**
 * Redis Session Store (v1.7.1)
 * Requires dependency: `redis`
 * Env: REDIS_URL=redis://redis:6379
 */
import type { SessionStore, PongSession } from "./sessionStore";
import { createClient } from "redis";

export class RedisSessionStore implements SessionStore {
  private client = createClient({ url: process.env.REDIS_URL || "redis://redis:6379" });

  private async ensure() {
    if (!this.client.isOpen) await this.client.connect();
  }

  private key(sessionId: string) { return `pong:session:${sessionId}`; }

  async put(session: PongSession): Promise<void> {
    await this.ensure();
    const ttlSeconds = Math.max(1, Math.floor((session.expiresAtMs - Date.now()) / 1000));
    await this.client.set(this.key(session.sessionId), JSON.stringify(session), { EX: ttlSeconds });
  }

  async get(sessionId: string): Promise<PongSession | null> {
    await this.ensure();
    const v = await this.client.get(this.key(sessionId));
    return v ? (JSON.parse(v) as PongSession) : null;
  }

  async markFinalized(sessionId: string): Promise<boolean> {
    await this.ensure();
    const k = this.key(sessionId);
    for (let i = 0; i < 5; i++) {
      await this.client.watch(k);
      const cur = await this.client.get(k);
      if (!cur) { await this.client.unwatch(); return false; }
      const s = JSON.parse(cur) as PongSession;
      if (s.finalized) { await this.client.unwatch(); return false; }
      s.finalized = true;
      const multi = this.client.multi();
      multi.set(k, JSON.stringify(s));
      const res = await multi.exec();
      if (res) return true;
    }
    return false;
  }

  async delete(sessionId: string): Promise<void> {
    await this.ensure();
    await this.client.del(this.key(sessionId));
  }
}

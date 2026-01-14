/**
 * Attempt Ledger (v1.7)
 * Server-authoritative attempt accounting with reservation + TTL.
 *
 * Backing store can be Postgres/Redis; this reference implementation is interface-driven.
 */

export type AttemptWindow = "daily" | "weekly" | "season";

export type AttemptPolicy = "count_as_used" | "release_after_ttl";

export type AttemptConfig = {
  window: AttemptWindow;
  maxAttempts: number;            // VIP = 6
  sessionTtlSeconds: number;      // reserve TTL
  abandonPolicy: AttemptPolicy;
};

export type AttemptStatus = {
  windowKey: string;
  used: number;
  remaining: number;
  max: number;
};

export interface AttemptStore {
  /** Atomically reserve 1 attempt; returns updated used count. */
  reserveAttempt(key: string, ttlSeconds: number): Promise<{ used: number }>;
  /** Mark a reservation as finalized (used). */
  finalizeAttempt(key: string): Promise<void>;
  /** Release a reservation (only if abandonPolicy=release_after_ttl). */
  releaseAttempt(key: string): Promise<void>;
  /** Get current used count for key. */
  getUsed(key: string): Promise<number>;
}

export class AttemptLedgerService {
  constructor(private store: AttemptStore) {}

  windowKey(opts: { window: AttemptWindow; seasonId: string; now: Date }) {
    const d = opts.now;
    if (opts.window === "season") return `season:${opts.seasonId}`;
    if (opts.window === "weekly") {
      // ISO week key
      const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
      const dayNum = date.getUTCDay() || 7;
      date.setUTCDate(date.getUTCDate() + 4 - dayNum);
      const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
      const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
      return `week:${date.getUTCFullYear()}-${String(weekNo).padStart(2,"0")}`;
    }
    return `day:${d.toISOString().slice(0,10)}`;
  }

  async status(opts: { wallet: string; game: string; cfg: AttemptConfig; seasonId: string; now: Date }): Promise<AttemptStatus> {
    const wk = this.windowKey({ window: opts.cfg.window, seasonId: opts.seasonId, now: opts.now });
    const key = `${opts.wallet}:${opts.game}:${wk}`;
    const used = await this.store.getUsed(key);
    const remaining = Math.max(0, opts.cfg.maxAttempts - used);
    return { windowKey: wk, used, remaining, max: opts.cfg.maxAttempts };
  }

  async reserve(opts: { wallet: string; game: string; cfg: AttemptConfig; seasonId: string; now: Date }) {
    const wk = this.windowKey({ window: opts.cfg.window, seasonId: opts.seasonId, now: opts.now });
    const key = `${opts.wallet}:${opts.game}:${wk}`;
    const usedBefore = await this.store.getUsed(key);
    if (usedBefore >= opts.cfg.maxAttempts) {
      return { ok: false as const, error: "no_attempts_remaining", windowKey: wk };
    }
    const { used } = await this.store.reserveAttempt(key, opts.cfg.sessionTtlSeconds);
    return { ok: true as const, key, windowKey: wk, used };
  }

  async finalize(key: string) {
    await this.store.finalizeAttempt(key);
  }

  async release(key: string) {
    await this.store.releaseAttempt(key);
  }
}

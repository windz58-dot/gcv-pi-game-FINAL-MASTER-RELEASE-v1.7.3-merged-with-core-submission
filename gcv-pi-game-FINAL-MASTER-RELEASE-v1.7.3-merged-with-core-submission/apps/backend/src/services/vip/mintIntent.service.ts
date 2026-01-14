/**
 * Mint Intent Signing (v1.7.3)
 * Produces a signed "intent" payload for /vip/mint.
 * This prevents replay/tampering between frontend and backend and gives Pi operators
 * a safe envelope to build the on-chain tx.
 *
 * Design:
 * - intent includes nonce + expiresAt
 * - signature = HMAC-SHA256 over canonical JSON
 * - nonce stored in Redis to enforce single-use (replay-proof)
 *
 * Env:
 * - MINT_INTENT_SECRET (required in production)
 * - REDIS_URL
 */
import crypto from "node:crypto";
import { createClient } from "redis";

export type MintIntent = {
  type: "MINT_SEASON_PASS";
  seasonId: string;
  collectionMint: string;
  price: string;
  wallet: string;
  nonce: string;
  issuedAt: string;
  expiresAt: string;
};

export class MintIntentService {
  private redis = createClient({ url: process.env.REDIS_URL || "redis://redis:6379" });

  private async ensure(){ if (!this.redis.isOpen) await this.redis.connect(); }

  private secret() {
    const s = process.env.MINT_INTENT_SECRET;
    if (!s) throw new Error("MINT_INTENT_SECRET is required");
    return s;
  }

  private canonical(obj: any) {
    // stable key order
    const keys = Object.keys(obj).sort();
    const out: any = {};
    for (const k of keys) out[k] = obj[k];
    return JSON.stringify(out);
  }

  sign(intent: MintIntent) {
    const payload = this.canonical(intent);
    return crypto.createHmac("sha256", this.secret()).update(payload).digest("hex");
  }

  async issue(params: Omit<MintIntent, "nonce" | "issuedAt" | "expiresAt"> & { ttlSeconds?: number }) {
    await this.ensure();
    const ttl = params.ttlSeconds ?? 300;
    const now = new Date();
    const expires = new Date(now.getTime() + ttl * 1000);
    const nonce = crypto.randomUUID();

    const intent: MintIntent = {
      ...params,
      nonce,
      issuedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
    };

    const sig = this.sign(intent);
    // store nonce as unused
    await this.redis.set(`mint:intent:${nonce}`, "1", { EX: ttl });
    return { intent, signature: sig };
  }

  async consume(nonce: string) {
    await this.ensure();
    const k = `mint:intent:${nonce}`;
    const existed = await this.redis.del(k);
    return existed === 1;
  }
}

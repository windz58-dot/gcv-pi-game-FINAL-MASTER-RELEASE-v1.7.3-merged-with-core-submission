/**
 * Prisma Idempotency Store (v1.7.2)
 * Durable idempotency at DB level (optional; Redis faster).
 */
import crypto from "node:crypto";

export class PrismaIdempotencyStore {
  constructor(private prisma: any) {}

  scopeHash(wallet: string, route: string, idemKey: string) {
    return crypto.createHash("sha256").update(`${wallet}:${route}:${idemKey}`).digest("hex");
  }

  async getOrCreate(params: {
    wallet: string;
    route: string;
    idemKey: string;
    ttlSeconds: number;
    build: () => Promise<{ statusCode: number; body: any }>;
  }) {
    const { wallet, route, idemKey, ttlSeconds, build } = params;
    const scopeHash = this.scopeHash(wallet, route, idemKey);

    const existing = await this.prisma.idempotencyRecord.findUnique({ where: { scopeHash } });
    if (existing) return { hit: true, statusCode: existing.statusCode, body: existing.response };

    const out = await build();
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
    await this.prisma.idempotencyRecord.create({
      data: { scopeHash, wallet, route, idemKey, statusCode: out.statusCode, response: out.body, expiresAt }
    });
    return { hit: false, statusCode: out.statusCode, body: out.body };
  }

  async cleanupExpired() {
    await this.prisma.idempotencyRecord.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  }
}

/**
 * Pong Session Routes (v1.7.1)
 * - Sessions stored in Redis (no in-memory state)
 * - markFinalized() makes completion idempotent and concurrency-safe
 *
 * NOTE: attach idempotencyGuard() as preHandler on POST routes for retry-safety.
 */
import crypto from "node:crypto";
import { AttemptLedgerService } from "../services/vip/attemptLedger.service";
import { RewardRouterService } from "../services/rewards/rewardRouter.service";
import type { SessionStore } from "../services/session/sessionStore";

function sign(payload: string, secret: string) {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export async function pongRoutes(app: any, deps: {
  attempts: AttemptLedgerService;
  rewards: RewardRouterService;
  sessions: SessionStore;
  getGovernance: () => any;
}) {
  app.post("/pong/session/start", async (req: any, reply: any) => {
    const gov = deps.getGovernance();
    const seasonId = gov.season?.activeId;
    const wallet = req.identity.wallet;

    const vipEnabled = gov.vipSeasonPass?.enabled === true;
    const requireVip = gov.vipSeasonPass?.gating?.requirePassForVip === true;

    const tier = (req.vipTier === "VIP") ? "VIP" : "FREE";
    if (vipEnabled && requireVip && tier !== "VIP") {
      return reply.code(403).send({ ok:false, error:"vip_pass_required" });
    }

    const cfg = {
      window: gov.vipSeasonPass?.attempts?.window || "daily",
      maxAttempts: Number(gov.vipSeasonPass?.attempts?.vipAttemptsPerWindow || 6),
      sessionTtlSeconds: Number(gov.vipSeasonPass?.attempts?.sessionTtlSeconds || 300),
      abandonPolicy: gov.vipSeasonPass?.attempts?.abandonPolicy || "count_as_used",
    };

    const r = await deps.attempts.reserve({ wallet, game:"pong", cfg, seasonId, now:new Date() });
    if (!r.ok) return reply.code(429).send({ ok:false, error:r.error, windowKey:r.windowKey });

    const sessionId = crypto.randomUUID();
    const secret = String(process.env.SESSION_SECRET || "pilot_secret_change_me");
    const token = sign(`${sessionId}:${wallet}:${r.key}`, secret);

    const expiresAtMs = Date.now() + (cfg.sessionTtlSeconds * 1000);

    await deps.sessions.put({
      sessionId,
      wallet,
      attemptKey: r.key,
      token,
      createdAtMs: Date.now(),
      finalized: false,
      expiresAtMs,
    });

    return { ok:true, sessionId, token, attemptsWindowKey: r.windowKey };
  });

  app.post("/pong/session/complete", async (req: any, reply: any) => {
    const { sessionId, token, score } = req.body || {};
    if (!sessionId || !token) return reply.code(400).send({ ok:false, error:"missing_session" });

    const s = await deps.sessions.get(String(sessionId));
    if (!s) return reply.code(404).send({ ok:false, error:"session_not_found" });

    const secret = String(process.env.SESSION_SECRET || "pilot_secret_change_me");
    const expected = sign(`${sessionId}:${s.wallet}:${s.attemptKey}`, secret);
    if (expected !== token) return reply.code(403).send({ ok:false, error:"invalid_token" });

    const changed = await deps.sessions.markFinalized(String(sessionId));
    if (!changed) return { ok:true, note:"idempotent_complete" };

    await deps.attempts.finalize(s.attemptKey);

    const gov = deps.getGovernance();
    const tier = (req.vipTier === "VIP") ? "VIP" : "FREE";
    const baseReward = Number.isFinite(score) ? Math.max(0, Math.min(100, Math.floor(Number(score)/100))) : 0;

    const rewardCfg = {
      enabled: gov.vipSeasonPass?.rewards?.enabled === true,
      model: gov.vipSeasonPass?.rewards?.model || "vip_pool",
      vipPoolShareBps: Number(gov.vipSeasonPass?.rewards?.vipPoolShareBps || 0),
      multiplierBps: Number(gov.vipSeasonPass?.rewards?.multiplierBps || 1000),
      hardCapPerUser: gov.vipSeasonPass?.rewards?.hardCapPerUser ?? null,
    };

    const reward = deps.rewards.compute({ tier, baseReward, cfg: rewardCfg });
    return { ok:true, reward };
  });
}

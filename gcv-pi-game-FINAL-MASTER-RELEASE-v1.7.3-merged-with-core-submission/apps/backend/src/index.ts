import Fastify from "fastify";
import cors from "@fastify/cors";

import { loadGovernance } from "./governance";

import { traceMiddleware } from "./middleware/trace.middleware";
import { rateLimitMiddleware } from "./middleware/rateLimit.middleware";
import { requireIdentityHeader, requireVipPass } from "./middleware/vip.middleware";
import { idempotencyGuard } from "./middleware/idempotency.middleware";
import { metricsOnResponse } from "./middleware/metricsHook";

import { SeasonPassService } from "./services/vip/seasonPass.service";
import { AttemptLedgerService } from "./services/vip/attemptLedger.service";
import { RedisAttemptStore } from "./services/vip/redisAttemptStore";
import { RewardRouterService } from "./services/rewards/rewardRouter.service";
import { RedisSessionStore } from "./services/session/redisSessionStore";
import { MintIntentService } from "./services/vip/mintIntent.service";

import { vipRoutes } from "./routes/vip";
import { pongRoutes } from "./routes/pong";
import { metricsRoutes } from "./routes/metrics";

// Chain verifier placeholder (Pi operators plug in)
const verifier = {
  async holdsSeasonPass() {
    // Demo default: treat DEMO wallet as VIP if configured requirePassForVip=false OR in pilot Pi env replace this.
    return { hasPass: true, nftMint: "DEMO_PASS_MINT" };
  }
};

const app = Fastify({ logger: true });
await app.register(cors, { origin: true });

// Hooks
app.addHook("preHandler", traceMiddleware());
app.addHook("preHandler", rateLimitMiddleware());
app.addHook("onResponse", metricsOnResponse());

// Identity (Pi header)
app.addHook("preHandler", requireIdentityHeader(loadGovernance().security?.identityHeader || "x-pi-user-id"));

// Services
const gov = () => loadGovernance();
const seasonPass = new SeasonPassService(verifier as any);
const attempts = new AttemptLedgerService(new RedisAttemptStore());
const rewards = new RewardRouterService();
const sessions = new RedisSessionStore();
const mintIntent = new MintIntentService();

async function getVipTier(wallet: string) {
  const g = gov();
  const seasonId = g.season?.activeId;
  const st = await seasonPass.getStatus({
    wallet,
    cfg: {
      seasonId,
      enabled: g.vipSeasonPass?.enabled === true,
      collectionMint: g.vipSeasonPass?.minting?.collectionMint,
      passSeasonBound: g.vipSeasonPass?.gating?.passSeasonBound !== false,
    }
  });
  return st.hasPass ? "VIP" : null;
}

// Routes
app.get("/health", async () => ({ ok: true }));
await metricsRoutes(app);

// VIP routes
await vipRoutes(app, { seasonPass, attempts, mintIntent, getGovernance: gov });

// Pong routes (VIP gating enforced here)
app.addHook("preHandler", async (req: any, reply: any) => {
  // apply idempotency only for POST routes
  if (req.method === "POST") {
    await idempotencyGuard({ ttlSeconds: 600 })(req, reply);
  }
});

// Attach VIP tier when needed
app.addHook("preHandler", async (req: any, reply: any) => {
  // Only enforce VIP for pong routes when governance says so
  if (req.url.startsWith("/pong/")) {
    const g = gov();
    if (g.vipSeasonPass?.enabled === true && g.vipSeasonPass?.gating?.requirePassForVip === true) {
      const mw = requireVipPass(getVipTier);
      await mw(req, reply);
    } else {
      // still annotate if pass exists (nice to have)
      const t = await getVipTier(req.identity.wallet);
      req.vipTier = t || null;
    }
  }
});

await pongRoutes(app, { attempts, rewards, sessions: sessions as any, getGovernance: gov });

const port = Number(process.env.PORT || 3000);
await app.listen({ port, host: "0.0.0.0" });

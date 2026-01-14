/**
 * VIP Routes (v1.7.3)
 * - GET /vip/status
 * - POST /vip/mint (SIGNED intent + replay-proof nonce)
 */
import { SeasonPassService } from "../services/vip/seasonPass.service";
import { AttemptLedgerService } from "../services/vip/attemptLedger.service";
import { MintIntentService } from "../services/vip/mintIntent.service";

export async function vipRoutes(app: any, deps: {
  seasonPass: SeasonPassService;
  attempts: AttemptLedgerService;
  mintIntent: MintIntentService;
  getGovernance: () => any;
}) {
  app.get("/vip/status", async (req: any) => {
    const gov = deps.getGovernance();
    const seasonId = gov.season?.activeId;
    const wallet = req.identity.wallet;

    const pass = await deps.seasonPass.getStatus({
      wallet,
      cfg: {
        seasonId,
        enabled: gov.vipSeasonPass?.enabled === true,
        collectionMint: gov.vipSeasonPass?.minting?.collectionMint,
        passSeasonBound: gov.vipSeasonPass?.gating?.passSeasonBound !== false,
      }
    });

    const cfg = {
      window: gov.vipSeasonPass?.attempts?.window || "daily",
      maxAttempts: Number(gov.vipSeasonPass?.attempts?.vipAttemptsPerWindow || 6),
      sessionTtlSeconds: Number(gov.vipSeasonPass?.attempts?.sessionTtlSeconds || 300),
      abandonPolicy: gov.vipSeasonPass?.attempts?.abandonPolicy || "count_as_used",
    };

    const st = await deps.attempts.status({ wallet, game: "pong", cfg, seasonId, now: new Date() });

    return { ok: true, pass, attempts: st };
  });

  app.post("/vip/mint", async (req: any, reply: any) => {
    const gov = deps.getGovernance();
    if (gov.vipSeasonPass?.minting?.enabled !== true) {
      return { ok: false, error: "minting_disabled" };
    }
    const wallet = req.identity.wallet;
    const seasonId = gov.season?.activeId;
    const collectionMint = gov.vipSeasonPass?.minting?.collectionMint;
    const price = String(gov.vipSeasonPass?.minting?.mintPrice || "");

    if (!collectionMint || !price) {
      return reply.code(500).send({ ok:false, error:"minting_not_configured" });
    }

    // Signed intent envelope (replay-proof)
    const issued = await deps.mintIntent.issue({
      type: "MINT_SEASON_PASS",
      seasonId,
      collectionMint,
      price,
      wallet,
      ttlSeconds: 300,
    });

    return { ok: true, ...issued };
  });
}

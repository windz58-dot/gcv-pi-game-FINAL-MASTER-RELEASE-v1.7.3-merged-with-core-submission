/**
 * VIP Reward Router (v1.7)
 * Routes rewards based on tier and governance.
 * This is deterministic and auditable; payout mechanisms are injected by operators.
 */

export type RewardModel = "vip_pool" | "small_multiplier";

export type RewardConfig = {
  enabled: boolean;
  model: RewardModel;
  vipPoolShareBps: number;   // basis points
  multiplierBps: number;     // 1200 = 1.2x
  hardCapPerUser?: number | null;
};

export type Tier = "VIP" | "FREE";

export class RewardRouterService {
  compute(opts: { tier: Tier; baseReward: number; cfg: RewardConfig }) {
    const { tier, baseReward, cfg } = opts;
    if (!cfg.enabled) return { reward: 0, reason: "rewards_disabled" };

    if (tier === "FREE") return { reward: baseReward, reason: "free_base" };

    if (cfg.model === "small_multiplier") {
      const reward = Math.floor((baseReward * cfg.multiplierBps) / 1000);
      const capped = cfg.hardCapPerUser ? Math.min(reward, cfg.hardCapPerUser) : reward;
      return { reward: capped, reason: "vip_multiplier" };
    }

    // vip_pool: baseReward is still returned; pool payouts handled by tournament finalization.
    const capped = cfg.hardCapPerUser ? Math.min(baseReward, cfg.hardCapPerUser) : baseReward;
    return { reward: capped, reason: "vip_pool_eligible" };
  }
}

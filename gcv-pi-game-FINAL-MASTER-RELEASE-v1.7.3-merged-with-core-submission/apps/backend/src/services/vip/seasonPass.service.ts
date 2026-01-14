/**
 * Season Pass Service (v1.7)
 * - VIP access only via Season Pass NFT ownership (season-bound)
 * - No program IDs hardcoded; injected via governance/env
 *
 * This service is chain-agnostic: implement `ChainVerifier` using Pi-approved primitives.
 */

export type VipTier = "VIP";

export type GovernanceVipConfig = {
  seasonId: string;
  enabled: boolean;
  collectionMint?: string;
  passSeasonBound: boolean;
};

export type SeasonPassStatus = {
  ok: true;
  seasonId: string;
  tier: VipTier | null;
  hasPass: boolean;
  nftMint?: string;
};

export interface ChainVerifier {
  /** Return true if wallet holds a valid Season Pass NFT for the configured collection/season. */
  holdsSeasonPass(params: {
    wallet: string;
    collectionMint: string;
    seasonId: string;
    passSeasonBound: boolean;
  }): Promise<{ hasPass: boolean; nftMint?: string }>;
}

export class SeasonPassService {
  constructor(private verifier: ChainVerifier) {}

  async getStatus(params: {
    wallet: string;
    cfg: GovernanceVipConfig;
  }): Promise<SeasonPassStatus> {
    const { wallet, cfg } = params;
    if (!cfg.enabled || !cfg.collectionMint) {
      return { ok: true, seasonId: cfg.seasonId, tier: null, hasPass: false };
    }

    const res = await this.verifier.holdsSeasonPass({
      wallet,
      collectionMint: cfg.collectionMint,
      seasonId: cfg.seasonId,
      passSeasonBound: cfg.passSeasonBound,
    });

    return {
      ok: true,
      seasonId: cfg.seasonId,
      tier: res.hasPass ? "VIP" : null,
      hasPass: res.hasPass,
      nftMint: res.nftMint,
    };
  }
}

/**
 * VIP gating middleware (v1.7)
 * - Requires Season Pass NFT to access VIP-only actions.
 * - Identity and wallet resolution are provided by Pi operator adapter.
 */

export type Identity = { uid: string; wallet: string };

export function requireIdentityHeader(headerName: string) {
  const hn = headerName.toLowerCase();
  return async function (req: any, reply: any) {
    const uid = req.headers[hn];
    if (!uid) return reply.code(401).send({ ok: false, error: "missing_identity_header" });
    // Default mapping: wallet derived from uid; Pi can override in adapter layer.
    req.identity = { uid: String(uid), wallet: `pi:${String(uid)}` } satisfies Identity;
  };
}

export function requireVipPass(getVipTier: (wallet: string) => Promise<"VIP" | null>) {
  return async function (req: any, reply: any) {
    const wallet = req.identity?.wallet;
    if (!wallet) return reply.code(401).send({ ok: false, error: "missing_identity" });
    const tier = await getVipTier(wallet);
    if (tier !== "VIP") return reply.code(403).send({ ok: false, error: "vip_pass_required" });
    req.vipTier = tier;
  };
}

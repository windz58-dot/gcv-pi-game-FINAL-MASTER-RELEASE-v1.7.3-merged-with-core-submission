/**
 * Cleanup Job (v1.7.2)
 * - Expires attempt reservations (for abandonPolicy=release_after_ttl)
 * - Cleans idempotency records
 *
 * Run as a cron (e.g., every minute) in worker or backend process.
 */
export async function runCleanup(prisma: any) {
  const now = new Date();

  // Expire reservations
  const expired = await prisma.attemptReservation.findMany({
    where: { status: "reserved", expiresAt: { lt: now } },
    take: 1000
  });

  for (const r of expired) {
    await prisma.$transaction(async (tx: any) => {
      await tx.attemptReservation.update({ where: { id: r.id }, data: { status: "expired" } });
      const c = await tx.attemptCounter.findUnique({
        where: { wallet_game_windowKey: { wallet: r.wallet, game: r.game, windowKey: r.windowKey } }
      });
      if (c) {
        await tx.attemptCounter.update({
          where: { id: c.id },
          data: { used: Math.max(0, c.used - 1) }
        });
      }
    });
  }

  // Clean idempotency
  await prisma.idempotencyRecord.deleteMany({ where: { expiresAt: { lt: now } } });

  return { expiredReservations: expired.length };
}

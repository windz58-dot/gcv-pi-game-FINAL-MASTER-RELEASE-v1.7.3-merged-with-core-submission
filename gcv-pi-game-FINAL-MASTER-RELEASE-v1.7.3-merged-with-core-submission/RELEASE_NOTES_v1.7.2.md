# Release Notes — v1.7.2 (Hardened)

## Added
- Prisma Attempt Store (DB-backed) with reservation semantics
- Prisma Idempotency Store (durable) for retry-safe POST operations
- Cleanup cron job: expires abandoned reservations + purges idempotency

## Recommended
- Use Redis for sessions and fast idempotency; DB for audit/durability
- Run cleanup every 60 seconds

## Files
- apps/backend/prisma/schema.patch.prisma
- apps/backend/src/services/vip/prismaAttemptStore.ts
- apps/backend/src/services/idempotency/prismaIdempotencyStore.ts
- apps/backend/src/jobs/cleanup.ts
- docs/V1.7.2_BEST_PRACTICES.md

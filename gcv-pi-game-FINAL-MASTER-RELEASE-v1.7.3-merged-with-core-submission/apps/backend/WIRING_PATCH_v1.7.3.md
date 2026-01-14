# Wiring Patch (v1.7.3)

Because your backend bootstrap file may differ, apply these steps in your server init:

1) Register middlewares/hooks
- traceMiddleware() (preHandler)
- rateLimitMiddleware() (preHandler)
- requireIdentityHeader(...) (onRequest or preHandler)
- idempotencyGuard() for POST routes (preHandler)
- metricsOnResponse() as onResponse hook

2) Wire services
- RedisSessionStore -> pongRoutes deps.sessions
- RedisAttemptStore or PrismaAttemptStore -> AttemptLedgerService store
- MintIntentService -> vipRoutes deps.mintIntent
- AbuseScore -> increment on invalid_token / denied events (optional)

3) Add routes
- metricsRoutes(app)

# Release Notes — v1.7.1 (Concurrency)

## Added
- Redis-backed session store for Pong sessions
- Redis-backed attempt store (atomic INCR)
- Idempotency middleware using Idempotency-Key

## Improved
- Completion endpoint is concurrency-safe and idempotent (no double reward)
- Retry safety for clients and proxies

## Required
- Redis availability (REDIS_URL)
- SESSION_SECRET configured in secret manager

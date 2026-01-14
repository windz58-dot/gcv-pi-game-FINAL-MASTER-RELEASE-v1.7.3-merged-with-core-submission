# Release Notes — v1.7.3 (Final Form)

## Added
- Redis sliding-window rate limiting middleware
- Trace id propagation middleware (x-trace-id)
- Minimal metrics counters + /metrics endpoint
- Abuse scoring (Redis TTL) for suspicious behavior gating
- Signed mint intent envelope (HMAC) + replay-proof nonce storage

## Security impact
- Stronger protection against request floods and replay/tampering
- Safer client retries via idempotency patterns (v1.7.1/1.7.2)
- Better forensic capability via trace ids + metrics

## Required secrets
- SESSION_SECRET
- MINT_INTENT_SECRET

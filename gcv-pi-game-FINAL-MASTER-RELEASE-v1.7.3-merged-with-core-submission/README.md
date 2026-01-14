# GCV PI GAME — FINAL MASTER RELEASE (v1.7.3)

This bundle merges the **v1.6 platform** feature set with the **v1.7.3 “Final Form”** hardening layer:
- Season Pass (VIP) framework + mint intent envelope
- VIP gating end-to-end
- Attempts ledger (6 attempts per window)
- VIP reward routing (pool/multiplier)
- Redis sessions + idempotency support
- Rate limiting + trace ids + minimal metrics + abuse scoring
- Governance config (hot-load friendly)

## One-command local run (Docker)
```bash
docker compose up --build
```
Open:
- Frontend: http://localhost:5173
- Backend:  http://localhost:3000/health
- Metrics:  http://localhost:3000/metrics

## Environment
Copy `.env.example` to `.env` and adjust secrets for production.
In Docker, defaults are safe for local demo.

## Key Governance File
- `config/governance.example.yaml` (copy to `config/governance.yaml`)

## Notes
- `/vip/mint` returns a **signed mint intent** envelope. Pi operators wire this envelope into an on-chain tx builder.
- `/pong/session/start` reserves an attempt (server-side). `/complete` finalizes idempotently.


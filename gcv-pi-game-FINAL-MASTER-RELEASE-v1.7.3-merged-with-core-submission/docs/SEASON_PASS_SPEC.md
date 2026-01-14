# Season Pass (VIP) — Specification (v1.7)

## Goal
Users may optionally purchase a **Season Pass** by minting a **Season Pass NFT**.
Only Season Pass holders receive:
- VIP access (gated actions)
- 6 Pong attempts per governance-defined window
- VIP reward routing (pool eligibility or small multiplier)

## Non-Speculative Design
- Skill-based utility
- Deterministic attempt accounting
- Governance-controlled rewards, caps, and feature toggles
- No wagering, no chance-based rewards

## End-to-End Flow
1) User mints Season Pass NFT (on-chain via Pi-approved mechanism)
2) Backend verifies ownership (or uses Pi identity-to-wallet adapter)
3) `/vip/status` shows VIP + attempts
4) `/pong/session/start` reserves attempt (TTL)
5) `/pong/session/complete` finalizes attempt and computes rewards

## Anti-Abuse Requirements
- Attempt reserve at session start (transactional)
- Signed session token (short TTL)
- Idempotent completion
- Rate limiting at gateway
- Season-bound pass (optional, default enabled)

## Governance Controls
See `config/governance.example.yaml`.

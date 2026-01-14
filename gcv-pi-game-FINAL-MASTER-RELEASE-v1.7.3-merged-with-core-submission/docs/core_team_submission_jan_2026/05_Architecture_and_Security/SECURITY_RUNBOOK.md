# Security Runbook (Summary)

Security principles:
- Server-authoritative validation for any score/reward-related actions
- Read-only defaults in demo/pilot environments
- Sensitive header redaction and hashed user identifiers in pilot logs
- No private key custody in demo/pilot harnesses

Operational controls:
- Feature toggles and caps via governance.yaml
- Ability to pause/disable modules at any time

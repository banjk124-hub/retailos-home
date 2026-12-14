# RetailOS AUTH — Domain Documentation

**Baseline:** `main` at `a12511119a99ccd8c8f0eb0b0dde37e1e921fc91` (2026-12-14).  
**Environment:** Personal DEV. Production rollout is not included.  
**Current state:** PR #357 is merged; Auth Worker DEV deployment #25 and Supabase DEV migration/grants are verified. Real first-login acceptance remains open. See [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md).

## Authority

This tree is the canonical technical home for employee identity, authentication, account lifecycle and session security. Shared Context owns cross-app decisions and coordination; this tree owns AUTH-specific contracts, implementation status and history. Source, tests, live database and runtime evidence remain authoritative for implemented behavior.

AUTH owns **who the employee is**, whether the account is active, whether the session is valid, and whether the employee may administer employee accounts. AUTH does not own feature-specific business permissions or decide what every position may do in every module.

## Reading routes

| Task | Read |
|---|---|
| Whole system and trust boundaries | [SYSTEM.md](./SYSTEM.md) |
| Employee identity, roles and position | [IDENTITY_ACCESS.md](./IDENTITY_ACCESS.md) |
| JWT, sessions, password, revocation and offline boundary | [SESSION_SECURITY.md](./SESSION_SECURITY.md) |
| Provisioning, reset, suspend, activate and delete | [ACCOUNT_LIFECYCLE.md](./ACCOUNT_LIFECYCLE.md) |
| Worker routes and payloads | [API_CONTRACT.md](./API_CONTRACT.md) |
| PWA login/session integration | [CLIENT_INTEGRATION.md](./CLIENT_INTEGRATION.md) |
| Supabase schema, RLS, RPC and grants | [DATABASE_SECURITY.md](./DATABASE_SECURITY.md) |
| DEV deployment and runtime operations | [OPERATIONS.md](./OPERATIONS.md) |
| Automated tests and acceptance gates | [TESTING_ACCEPTANCE.md](./TESTING_ACCEPTANCE.md) |
| Cross-domain consumers and handoff | [INTEGRATION_MAP.md](./INTEGRATION_MAP.md) |
| Current AS-IS state | [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md) |
| Milestones and rationale | [HISTORY.md](./HISTORY.md) |

## Tree

- `SYSTEM.md` — architecture and trust boundaries.
- `IDENTITY_ACCESS.md` — identity bridge, roles and profile attributes.
- `SESSION_SECURITY.md` — JWT, live-session RPCs, password lifecycle and offline boundary.
- `ACCOUNT_LIFECYCLE.md` — Owner bootstrap and employee account operations.
- `API_CONTRACT.md` — Auth Worker endpoint contract.
- `CLIENT_INTEGRATION.md` — PWA integration and local identity persistence.
- `DATABASE_SECURITY.md` — tables, RLS, RPCs, grants and migrations.
- `OPERATIONS.md` — DEV configuration, secrets, deployment and readiness.
- `TESTING_ACCEPTANCE.md` — automated and manual verification.
- `INTEGRATION_MAP.md` — cross-domain dependencies.
- `IMPLEMENTATION_STATUS.md` — volatile current status.
- `HISTORY.md` — AUTH-specific history.

## Status vocabulary

Keep these separate: **Source Implemented → Tested → CI Verified → DEV Deployed → Database Applied → Runtime Verified → Production Ready/Deployed**. One state never implies the next.

## Protected invariants

- Keep strict `retailos_is_session_live` for operational access.
- Only `POST /auth/change-password` uses `retailos_is_password_change_session_live`.
- Local identity snapshots and client role fields are not server authorization evidence.
- Never expose Supabase secret/service credentials, HMAC secrets or bootstrap secrets to the PWA.
- Never rerun the already completed DEV Owner bootstrap.
- Keep system role, organizational position and module-level permission distinct.
- Keep DEV and departmental Production separate.
- Coordinate shared contracts through [INTEGRATION_MAP.md](./INTEGRATION_MAP.md) and [WORKSTREAM_COORDINATION.md](../ai-context/WORKSTREAM_COORDINATION.md).

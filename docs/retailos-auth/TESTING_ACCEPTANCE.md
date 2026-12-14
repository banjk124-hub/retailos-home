# AUTH Testing & Acceptance

## Automated tests

Primary Worker tests: `workers/retailos-auth/test/index.test.js`; repository command: `npm run test:auth-worker` (verify current package scripts before execution).

Regression coverage includes:
- CORS/origin rejection, health/readiness, employee code validation and HMAC identity.
- Generic login failure and suspended-account rejection.
- Owner bootstrap and one-time temporary password generation.
- Owner-only create/update/delete/reset/suspend/activate and batch APIs.
- Password policy/current-password verification/global sign-out.
- Strict `/auth/me` live-session validation.
- Forced-change accounts remain blocked from operational access.
- First-password-change endpoint uses dedicated RPC, not strict operational RPC.

## CI and deployment evidence

| Run | Commit | Result |
|---|---|---|
| PR #357 CI / RetailOS CI #3654 / run `49195741711` | `9909c13a6c8c48b0add8b66cfeaaa69dedec5abc` | PASS: builds, Auth Worker security tests, Data Worker contracts, Chromium responsive/runtime and IndexedDB recovery tests |
| Post-merge RetailOS CI #3655 / run `49198409876` | `a12511119a99ccd8c8f0eb0b0dde37e1e921fc91` | PASS |
| Auth Worker DEV deploy #25 / run `49198410033` | `a12511119a99ccd8c8f0eb0b0dde37e1e921fc91` | PASS; `/ready` passed |

## Database verification

On Supabase DEV, 2026-12-14:
- Migration `20261214080000` appears in applied migration ledger.
- Both live-session functions exist.
- Both are SECURITY DEFINER with `search_path = ''`.
- anon/authenticated cannot execute either public RPC; service_role can.
- Strict operational function still requires `must_change_password = false`.

## Required end-to-end acceptance — open

1. Use an approved disposable DEV employee with temporary password.
2. Sign in through deployed PWA/Auth Worker.
3. Confirm mandatory password-change UI appears and employee cannot enter Home or call operational routes.
4. Submit valid new password; verify scoped RPC succeeds and Worker returns reauthentication response.
5. Confirm old session is globally revoked and profile flag/credential epoch update.
6. Sign in with new password; confirm `/auth/me` succeeds and employee enters authenticated journey.
7. Confirm forced-change account remains rejected by `/auth/me` and Data Worker protected routes.
8. Confirm Owner account management, Session revoke and normal local logout remain unaffected.

Do not use real employee accounts for lifecycle testing without explicit approval. Production is untouched.

## Cross-boundary regression checks

When AUTH changes, select relevant suites and fixtures:
- `workers/retailos-auth/test/index.test.js` — Auth Worker security/API contracts.
- Data Worker contract tests — `AUTH_SERVICE` binding and `/v1/ws-check` behavior.
- `tests/browser/auth-fixtures.ts` — browser Auth session/profile fixture.
- `tests/browser/login-responsive.spec.ts` — Login, successful local session handoff and responsive states.
- `tests/browser/jrn-06d-integration-regression.spec.ts` — App-owned logout and session cleanup.
- `tests/browser/runtime-evidence.spec.ts` — runtime authenticated-session setup/evidence.
- App startup/offline restore and account-management tests where present.

Check current package scripts and CI wiring before claiming a test ran.

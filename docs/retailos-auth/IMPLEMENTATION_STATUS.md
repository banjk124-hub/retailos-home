# AUTH Implementation Status

**As of:** 2026-12-14  
**Verified `main`:** `a12511119a99ccd8c8f0eb0b0dde37e1e921fc91`  
**Environment:** Personal DEV only.

## Current state

| Capability / gate | State | Evidence |
|---|---|---|
| Employee-code identity bridge | Implemented / CI Verified / DEV Deployed | Auth Worker source and deployment #25 |
| Supabase session persistence/refresh | Implemented | `supabaseClient.ts` |
| Employee profile and Owner account lifecycle | Implemented / CI Verified / DEV Deployed | Worker routes, tests and DEV schema |
| Strict operational live-session RPC | DEV Applied / grants verified | Migration `20261204141751`; live definition/grants |
| First-password-change scoped RPC | DEV Applied / grants verified | Migration `20261214080000`; live definition/grants |
| First-password-change Worker path | Implemented / CI Verified / DEV Deployed | PR #357 merged; deployment #25 |
| Post-merge CI | PASS | RetailOS CI #3655 / run `49198409876` |
| Worker readiness | PASS | Deployment #25 `/ready` |
| Real employee first-login journey | Runtime verification pending | Not exercised after deployment |
| Module-level permission matrix | Not implemented | Separate product/security design |
| Device inventory / per-device revoke UI | Not implemented | Out of current scope |
| Production deployment/migration/acceptance | Not started | Production untouched |

## PR #357 closeout

- PR #357 merged at `a12511119a99ccd8c8f0eb0b0dde37e1e921fc91`.
- Pre-merge CI #3654 / run `49195741711`: PASS.
- Post-merge CI #3655 / run `49198409876`: PASS.
- Auth Worker DEV deployment #25 / run `49198410033`: PASS; `/ready` passed.
- Supabase DEV migration `20261214080000_employee_first_password_session_check`: applied.
- Live inspection confirmed both session RPCs are SECURITY DEFINER with empty search path; only service_role can execute them.
- Strict operational RPC still requires `must_change_password = false`; PR #357 did not relax operational access.

## Open finding

### AUTH-FINDING-001 — Password special-character policy mismatch

- State: Open; source reconciliation required.
- Worker `isValidEmployeePassword()` accepts `!@$%*_-`.
- PWA `LoginExperience.tsx` accepts `!@#$%^&*()_+=-`.
- Impact: UI may accept a password that Worker rejects.
- Next: decide canonical symbol set, align PWA, Worker, tests and Supabase DEV Auth strength configuration.
- No code fix is included in this documentation-tree work.

### AUTH-FINDING-002 — Owner directory cache retention on shared devices

- **State:** Review Required; policy decision needed, not a confirmed exploit.
- `employeeAccountDirectoryCache.ts` stores employee code, name, department, system role, position, employment type, status, forced-password flag and creation date in IndexedDB `retailos-auth-device-cache`.
- `App.handleLogout` clears the Auth session and other local session/module state but does not clear this Owner directory cache; `AccountManagementView` can reuse it for offline/stale display.
- **Trade-off:** retaining it supports offline Owner access; clearing it on logout reduces residual employee-directory data on shared devices.
- **Next:** decide the intended shared-device/offline retention policy, then implement bounded retention/clear behavior and regression tests only after owner approval.

## Remaining runtime acceptance

1. Use an approved disposable DEV employee with a temporary password.
2. Confirm first sign-in shows password-change UI and does not enter Home or access operational routes.
3. Complete password change; verify scoped RPC succeeds and old sessions are globally revoked.
4. Reauthenticate with new password; confirm `/auth/me` succeeds and the employee enters the app.
5. Confirm forced-change accounts remain rejected by `/auth/me` and Data Worker routes.
6. Confirm Owner account management and normal local logout remain unaffected.

Production remains a separate future authorization and migration plan. Detailed next steps must be updated here, not duplicated into Shared Context.

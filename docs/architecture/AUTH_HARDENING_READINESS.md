# AUTH-HARDENING — DEV readiness and completion record

**Status (2026-12-04):** Source remediation is merged and the DEV Worker is deployed. Exact-head and post-merge CI are green. Full operational acceptance remains pending direct DEV browser and account-lifecycle verification.
**Baseline:** Auth Foundation PR #278 merged at `9d9fee4f8c386242faf191e320c82539e450e787` (2026-12-03).
**Current implementation:** PR #285 (AUTH-05A/05B) and PR #286 (AUTH-05C), both merged to `main`.
**Environment:** Personal DEV only. Do not touch departmental Production.

## Current closeout status — authoritative

- PR [#285](https://github.com/banjk124-hub/retailos-home/pull/285) merged: fast boot and Owner account-directory cache.
- PR [#286](https://github.com/banjk124-hub/retailos-home/pull/286) merged: Owner-only batch account API/UI, maximum 50 rows, create/update/suspend/activate, Staff Full-time/Part-time.
- Main HEAD after AUTH-05C: `db3643f8cc670bea8b16b9a156055228cf8fc8d4`.
- Post-merge CI run [#2798](https://github.com/banjk124-hub/retailos-home/actions/runs/47275047253) completed successfully. TypeScript/build, Worker security tests, responsive/runtime Playwright and PS-07 checks passed.
- DEV Worker `retailos-auth-dev` is deployed. `/ready` was verified successfully; `LOGIN_IP_RATE_LIMIT` and `LOGIN_ACCOUNT_RATE_LIMIT` bindings were independently confirmed. Persistent secrets remain server-side; bootstrap secret is absent. Never repeat Owner bootstrap.
- Supabase DEV currently contains 2 Auth users, 2 employee profiles, 4 audit records and one `account_directory_revision` row. Migration `20261204051654_account_directory_revision` is applied and verified.
- No Production resources were changed.

### Remaining acceptance before AUTH can be closed

1. Verify the existing Owner can sign in through the stable DEV Preview, complete the required password-change flow if still pending, sign in again and receive the current profile from `/auth/me`.
2. With a disposable DEV employee identity only, verify create/update for Staff Full-time and Part-time, suspend/reactivate, session invalidation, non-Owner denial, and Auth/profile/audit consistency.
3. Verify the Home handoff, Owner-only Account Management visibility, logout/session cleanup, and the relevant module entry behavior on the deployed Preview.
4. Obtain owner visual/operational acceptance. CI does not substitute for this check.

Do not create or mutate real employee records for acceptance. Do not mark the workstream closed until the remaining checks have evidence.

## Historical baseline — initial AUTH-hardening state (superseded by current closeout status above)

### Supabase DEV
Direct SQL verification after the one-time bootstrap returned:
- `public.employee_accounts`: 1 row.
- Owner with employee code `20286233`: exactly 1 row.
- `auth.users`: 1 row.
- `public.account_audit_log`: 1 row.

The bootstrap endpoint returned `bootstrapComplete: true`. Do not run bootstrap again and do not delete/recreate the Owner. The temporary bootstrap credential was later removed from the DEV Worker; the two persistent Worker secrets remain present.

### Cloudflare DEV
- Pages project: `retailos-home`; production branch `main`.
- Stable Auth preview: `https://feat-auth-foundation.retailos-home-eah.pages.dev`.
- Preview build variables have been configured and re-read successfully:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`
  - `VITE_AUTH_API_BASE_URL`
- Pages Production's stray `AUTH_BOOTSTRAP_SECRET` variable was removed.
- Worker `retailos-auth-dev` retains `SUPABASE_SECRET_KEY` and `AUTH_IDENTITY_HMAC_SECRET`; `AUTH_BOOTSTRAP_SECRET` and the misspelled `UTH_BOOTSTRAP_SECRET` are absent.
- Worker CORS allowlist includes the stable Auth preview origin.

### Resolved deployment failure at the original baseline
The Preview Login screen displays “Dịch vụ xác thực chưa được cấu hình đầy đủ.” The PWA's gateway calls `POST /auth/login`; the Worker explicitly returns HTTP 503 when either `LOGIN_IP_RATE_LIMIT` or `LOGIN_ACCOUNT_RATE_LIMIT` is absent.

The Worker source declares these bindings in `workers/retailos-auth/wrangler.toml`:
- `LOGIN_IP_RATE_LIMIT`: 120 requests / 60 seconds per IP key.
- `LOGIN_ACCOUNT_RATE_LIMIT`: 6 requests / 60 seconds per employee-code key.

The existing DEV deployment workflow pins Wrangler `3.90.0`. Cloudflare's official Rate Limiting binding documentation requires Wrangler CLI `4.36.0` or later. This version mismatch is the confirmed deployment defect; the runtime bindings are not present in the deployed Worker despite being declared in wrangler.toml. See https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/.

The existing `GET /health` check returns healthy without validating required runtime bindings. Therefore the current workflow can pass while login is unavailable. This is a deployment-readiness defect.

## Historical remediation checklist — implementation completed in subsequent PRs

1. Upgrade the DEV Worker deployment workflow to a pinned Wrangler version >= 4.36.0 (use a current tested 4.x release; do not use floating latest).
2. Preserve the existing two rate-limit namespaces and thresholds. Deploy and inspect the Worker deployment/bindings to prove both bindings are attached.
3. Add a readiness contract distinct from liveness:
   - `/health` remains a minimal liveness signal.
   - `/ready` validates all required non-secret configuration and binding presence without returning secret values.
   - Deployment workflow must gate success on `/ready`, not merely `/health`.
4. Add automated tests for missing bindings/configuration and successful readiness; ensure missing required rate limit bindings fail closed with 503 before credential verification.
5. Add deployment verification that checks the live deployed Worker has both rate-limit bindings and required persistent secret names; never print secret values.
6. Re-run Worker unit/security tests, full repository CI, deploy only to DEV, and verify readiness and live login from the stable Preview.
7. Complete lifecycle acceptance: forced first password change, reauthentication, `/auth/me`, Owner→employee provisioning, Staff Full-time/Part-time updates, non-Owner privilege denials, reset, suspend/reactivate, session invalidation and Auth/profile/audit consistency.
8. Update this record and `AUTH_PROVISIONED_ACCOUNTS.md` after evidence is available. Do not mark acceptance complete on CI alone.

## 3. Remaining review items before full operational acceptance

- Bootstrap is one-time and already completed. Bootstrap secret must remain absent from Worker and Pages.
- Keep service-role/secret credentials server-side; Vite variables are public build-time configuration only.
- Review account lifecycle failure compensation and audit consistency, especially partial failures during reset/suspend/reactivate. Do not change semantics without tests.
- Review whether health/readiness response details disclose only safe booleans/status, never secret values or account data.
- Confirm rate-limit semantics and thresholds against the Cloudflare API's documented approximate per-location behavior; these controls are abuse throttles, not a globally strict quota.
- Confirm CORS and security headers for the exact Pages preview origin.
- Check that session restoration and refresh failures fail closed, and that offline identity never grants authorization.
- Review the current deployed version and branch-trigger behavior. The existing Worker workflow is restricted to `feat/auth-foundation`; after the follow-up merges, ensure future changes to Worker source/config/workflow on `main` can trigger DEV deployment intentionally. Keep Production isolated.

## 4. Acceptance gates

| Gate | Required evidence | Current |
|---|---|---|
| Source/contract | Worker JWT verification, account lifecycle, readiness, batch API and tests | Merged; CI green |
| DEV deployment | Worker deployed with both rate-limit bindings | Verified in DEV |
| Readiness | `GET /ready` validates required configuration/bindings | Verified in DEV |
| Database | RLS, session epoch, audit protection, account-directory revision trigger | Migrations applied and inspected |
| Automated CI | Exact-head and post-merge checks | Passed; run #2798 |
| Live Owner journey | Login, forced password change if applicable, re-login, `/auth/me`, Home | Pending direct Preview acceptance |
| Account lifecycle | Disposable Staff FT/PT create/update/suspend/reactivate and non-Owner denial | Pending safe DEV test identity |
| UI / navigation | Login → Identity → Home → module entry → logout | Source and automated browser checks passed; live acceptance pending |
| Security consistency | Auth user/profile/audit/session epoch consistency under lifecycle operations | Automated coverage exists; live lifecycle evidence pending |
| Owner acceptance | User confirms deployed behavior | Pending |

## 5. Guardrails

- DEV only. Never use the Production Cloudflare or GitHub departmental connection for this work.
- Do not merge, close, or promote without explicit user approval.
- Do not bootstrap again, rotate HMAC identity secret, expose credentials, or recreate the Owner.
- Keep the change bounded to Auth deployment/readiness/security correctness. Preserve Login presentation, Journey, Scanner, IndexedDB, offline identity, ETL and unrelated feature contracts.
- PR #278 is already closed and merged. Continue on a new follow-up branch/PR; do not rewrite its history.


## 6. Remediation implementation evidence — historical checkpoint

- Historical note: the readiness implementation from the earlier remediation branch is now present on `main`, deployed to DEV and verified. This old branch checkpoint is not the current implementation source; PRs #285 and #286 are the merged AUTH follow-ups.
- Source now provides `GET /ready`, distinct from liveness `GET /health`. Readiness checks Supabase URL, publishable key, service secret presence, HMAC key length, non-empty allowed-origin configuration, and callable `limit()` interfaces for both rate-limit bindings. It reports only missing variable/binding names, never values.
- Worker unit tests cover complete readiness and fail-closed cases for missing Rate Limit bindings/configuration.
- DEV deployment workflow pins Wrangler `4.157.0` (Cloudflare requires >= `4.36.0` for Rate Limiting bindings), deploys from `main` or the remediation branch, and requires `/ready` to return `ok=true, ready=true`.
- DEV deployment run `47174757283` completed successfully; readiness verification step passed.
- Cloudflare Worker Settings API independently confirms both `LOGIN_IP_RATE_LIMIT` and `LOGIN_ACCOUNT_RATE_LIMIT` are attached with type `ratelimit`. Persistent secrets are present; bootstrap secret is absent.
- At this historical checkpoint, exact-head CI run `47174763888` was still in progress. This is superseded by successful post-merge CI run #2798 recorded above.
- Live Owner login, forced password change, re-login, `/auth/me` and account lifecycle/RBAC acceptance remain pending owner-side browser verification.


## 7. Password form UX follow-up — completed source and CI checkpoint

Historical observation during live Owner first-login acceptance: the first-password-change submit action was disabled until the new password reached 12 characters and the confirmation field was non-empty. PR #287 changes the required minimum to 8 characters. This prevented users from invoking inline validation and made the action appear inert/grey. Both first-password-change fields and the regular Login password field also lacked visibility toggles.

Follow-up branch: `fix/auth-password-form-ux` (PR #280).
- First-password-change action remains enabled for validation; it is disabled only while submitting or after success. Existing handler remains authoritative for minimum 8 characters, maximum 128 characters, lowercase + uppercase + digit + supported symbol, matching confirmation and requiring a password different from the temporary password.
- Add independent show/hide controls to new password and confirmation fields.
- Add show/hide control to standard Login password field for consistency.
- Controls use accessible button labels and pressed state; password input autocomplete semantics are preserved.
- No Auth API, password policy, session, role or database behavior changes.
- Current source includes the validation-first submit behavior and accessible show/hide controls. The post-merge Playwright run #2798 passed. Direct DEV Owner visual acceptance remains part of the final operational gate.



## 8. Additional P1 security gate — live session validation for Worker operations

Source audit on 2026-12-04 found that `verifyCaller()` validates ES256/RS256 JWT signatures locally through JWKS and then loads the employee profile, but does not confirm that the JWT `session_id` still corresponds to a live Auth session. Supabase access JWTs can remain valid until expiry after session revocation.

Operational-data RLS separately checks the session row and credential epoch. However, Owner account-administration routes use the Worker service-role key and bypass those RLS policies. RLS alone therefore does not protect privileged Worker operations from a still-unexpired token belonging to a revoked session.

Before AUTH closeout:
1. Define a server-side live-session/revocation check for sensitive Worker routes, at minimum all Owner account mutations and any privileged endpoint.
2. Evaluate a supported Auth user/session verification call or a server-side session/credential epoch mechanism; do not directly expose or mutate `auth.sessions` from the browser.
3. Ensure the check covers password change, password reset, suspension, global sign-out and token revocation.
4. Add tests proving a revoked-but-not-yet-expired JWT cannot call privileged Worker endpoints, while a valid session can.
5. Measure extra Auth/DB request cost and avoid adding a live lookup to every harmless UI render.

Implementation update in PR #287:
- Added migration `20261204120000_retailos_live_auth_session_check.sql` with a service-role-only RPC that validates the live Auth session and employee credential epoch.
- Worker `verifyCaller()` now requires live-session validation for `/auth/me`, password change and Owner account-management endpoints. The check fails closed.
- Added Worker tests for revoked-session denial and password validation cases; test doubles explicitly model the session RPC.
- Password validation is now 8–128 characters, requiring lowercase + uppercase + digit + a symbol from `!@#$%^&*()_+-=`; Login UI and both password fields use the 8-character minimum.
- The DEV Supabase Auth Dashboard password-strength settings still need to be aligned to minimum 8 and the matching required character classes before deploying the Worker.
- The migration must be applied to DEV, then run the DB verification and full exact-head CI. Worker DEV deployment remains gated on CI and migration verification.

Status: **Source remediation implemented in PR; DEV migration/configuration and CI verification pending.**

## 9. Password and multi-device policy

- Owner-requested password target: 8–128 characters, at least one lowercase, uppercase, digit and supported special character (including `@`); must differ from current/temporary password. Implementation and Supabase DEV Auth configuration are pending.
- Keep the 20-character random temporary-password generator.
- Allow multiple independent device sessions by default. Normal logout is local-only; password change/reset, suspension and incident response are account-wide revocation events.
- Supabase Free default active sessions are unlimited; built-in timebox, inactivity timeout and single-session controls are Pro+ only. Device count does not equal MAU.
- No device registry or per-device UI is required for current multi-device login.
- See `AUTH_PROVISIONED_ACCOUNTS.md` sections 17–18 for the full product policy and cost notes.

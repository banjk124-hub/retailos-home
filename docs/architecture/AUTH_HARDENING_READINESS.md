# AUTH-HARDENING — DEV readiness and completion record

**Status:** Active remediation; not accepted for operational use.
**Baseline:** Auth Foundation PR #278 merged at `9d9fee4f8c386242faf191e320c82539e450e787` (2026-12-03).
**Follow-up branch:** `fix/auth-hardening-readiness`.
**Environment:** Personal DEV only. Do not touch departmental Production.

## 1. Current verified state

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

### Live failure
The Preview Login screen displays “Dịch vụ xác thực chưa được cấu hình đầy đủ.” The PWA's gateway calls `POST /auth/login`; the Worker explicitly returns HTTP 503 when either `LOGIN_IP_RATE_LIMIT` or `LOGIN_ACCOUNT_RATE_LIMIT` is absent.

The Worker source declares these bindings in `workers/retailos-auth/wrangler.toml`:
- `LOGIN_IP_RATE_LIMIT`: 120 requests / 60 seconds per IP key.
- `LOGIN_ACCOUNT_RATE_LIMIT`: 6 requests / 60 seconds per employee-code key.

The existing DEV deployment workflow pins Wrangler `3.90.0`. Cloudflare's official Rate Limiting binding documentation requires Wrangler CLI `4.36.0` or later. This version mismatch is the confirmed deployment defect; the runtime bindings are not present in the deployed Worker despite being declared in wrangler.toml. See https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/.

The existing `GET /health` check returns healthy without validating required runtime bindings. Therefore the current workflow can pass while login is unavailable. This is a deployment-readiness defect.

## 2. Required remediation

1. Upgrade the DEV Worker deployment workflow to a pinned Wrangler version >= 4.36.0 (use a current tested 4.x release; do not use floating latest).
2. Preserve the existing two rate-limit namespaces and thresholds. Deploy and inspect the Worker deployment/bindings to prove both bindings are attached.
3. Add a readiness contract distinct from liveness:
   - `/health` remains a minimal liveness signal.
   - `/ready` validates all required non-secret configuration and binding presence without returning secret values.
   - Deployment workflow must gate success on `/ready`, not merely `/health`.
4. Add automated tests for missing bindings/configuration and successful readiness; ensure missing required rate limit bindings fail closed with 503 before credential verification.
5. Add deployment verification that checks the live deployed Worker has both rate-limit bindings and required persistent secret names; never print secret values.
6. Re-run Worker unit/security tests, full repository CI, deploy only to DEV, and verify readiness and live login from the stable Preview.
7. Complete lifecycle acceptance: forced first password change, reauthentication, `/auth/me`, Owner→Admin, Admin→Manager/Staff, privilege denials, reset, suspend/reactivate, session invalidation and Auth/profile/audit consistency.
8. Update this record and `AUTH_PROVISIONED_ACCOUNTS.md` after evidence is available. Do not mark acceptance complete on CI alone.

## 3. Additional audit observations — verify during remediation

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
| Source/contract | Wrangler pin, readiness route, tests, deployment verification | Pending |
| Worker deployment | DEV deployment completed with both rate-limit bindings | Failed at baseline |
| Readiness | `GET /ready` returns 200 only when complete | Not implemented |
| Preview configuration | Three public Vite variables in Preview build | Configured; rebuild evidence pending |
| Live login | Owner signs in and completes forced password change | Blocked |
| Session | Re-login and `/auth/me` return active Owner profile | Pending |
| Lifecycle/RBAC | Positive and negative role/account lifecycle tests | Pending |
| Security consistency | Auth/profile/audit/session epoch consistency | Partially verified; lifecycle pending |
| Full CI | Exact-head CI green | Pending |
| Owner acceptance | User confirms live behavior | Pending |

## 5. Guardrails

- DEV only. Never use the Production Cloudflare or GitHub departmental connection for this work.
- Do not merge, close, or promote without explicit user approval.
- Do not bootstrap again, rotate HMAC identity secret, expose credentials, or recreate the Owner.
- Keep the change bounded to Auth deployment/readiness/security correctness. Preserve Login presentation, Journey, Scanner, IndexedDB, offline identity, ETL and unrelated feature contracts.
- PR #278 is already closed and merged. Continue on a new follow-up branch/PR; do not rewrite its history.


## 6. Remediation implementation checkpoint — 2026-12-04

- Follow-up PR #279: https://github.com/banjk124-hub/retailos-home/pull/279 (Draft/Open; not merged).
- Source now provides `GET /ready`, distinct from liveness `GET /health`. Readiness checks Supabase URL, publishable key, service secret presence, HMAC key length, non-empty allowed-origin configuration, and callable `limit()` interfaces for both rate-limit bindings. It reports only missing variable/binding names, never values.
- Worker unit tests cover complete readiness and fail-closed cases for missing Rate Limit bindings/configuration.
- DEV deployment workflow pins Wrangler `4.157.0` (Cloudflare requires >= `4.36.0` for Rate Limiting bindings), deploys from `main` or the remediation branch, and requires `/ready` to return `ok=true, ready=true`.
- DEV deployment run `47174757283` completed successfully; readiness verification step passed.
- Cloudflare Worker Settings API independently confirms both `LOGIN_IP_RATE_LIMIT` and `LOGIN_ACCOUNT_RATE_LIMIT` are attached with type `ratelimit`. Persistent secrets are present; bootstrap secret is absent.
- Exact-head RetailOS CI run `47174763888` is still in progress at the last check. No CI pass is claimed yet.
- Live Owner login, forced password change, re-login, `/auth/me` and account lifecycle/RBAC acceptance remain pending owner-side browser verification.


## 7. Password form UX follow-up — 2026-12-04

Observed during live Owner first-login acceptance: the first-password-change submit action was disabled until the new password reached 12 characters and the confirmation field was non-empty. This prevented users from invoking inline validation and made the action appear inert/grey. Both first-password-change fields and the regular Login password field also lacked visibility toggles.

Follow-up branch: `fix/auth-password-form-ux` (PR #280).
- First-password-change action remains enabled for validation; it is disabled only while submitting or after success. Existing handler remains authoritative for minimum 12 characters, maximum 128 characters, matching confirmation and requiring a password different from the temporary password.
- Add independent show/hide controls to new password and confirmation fields.
- Add show/hide control to standard Login password field for consistency.
- Controls use accessible button labels and pressed state; password input autocomplete semantics are preserved.
- No Auth API, password policy, session, role or database behavior changes.
- Acceptance: exact-head CI, browser test of validation errors, visibility toggles, valid submit, and mobile/desktop layout. Keep PR Draft until browser acceptance passes.

# RetailOS Authentication — System Summary & Workstream Closeout

**Status:** CLOSED — accepted for the current DEV scope on 2026-12-04. Reopen only when a new requirement, security finding, operational issue or planned expansion requires it.

**Environment:** Personal DEV only. This document describes the current implementation on `main`; it is not Production approval.

**Implementation closeout**
- AUTH Foundation: PR #278.
- Fast boot / account-directory revision: PR #285.
- Owner batch account administration and Staff employment types: PR #286.
- Password policy, live-session enforcement and AUTH documentation: PR #287.
- PR #287 merge commit: `55da217845ad0a2a0190b409bf96441e4807d6d7`.
- Exact-head PR CI #2829: PASS.
- Post-merge RetailOS CI #2830: PASS.
- Auth Worker DEV deployment #22: PASS; `/ready` check passed.
- Owner has accepted the current AUTH workstream for closure. No Production rollout is implied.

## 1. What AUTH is responsible for

RetailOS AUTH establishes the signed-in employee identity and enforces account-level authority. It is separate from module-level business permissions.

Current flow:

1. Employee enters employee code and password in the PWA.
2. PWA sends credentials to the Cloudflare Auth Worker.
3. Worker normalizes the employee code and derives the internal Supabase Auth identity using HMAC-SHA-256.
4. Worker proxies the password grant to Supabase Auth.
5. PWA stores and refreshes the returned Supabase session through the Supabase client.
6. Protected requests validate the JWT, current employee account and (where required) live session state.

There is no public employee self-registration and employees do not need an email inbox.

## 2. Identity and authority model

### Internal identity bridge

Supabase Auth password sign-in accepts email/phone rather than an arbitrary employee-code username. RetailOS therefore derives a private synthetic email:

`staff-v1-<hex-digest>@auth.retailos.invalid`

- The identifier is derived from the normalized employee code using HMAC-SHA-256.
- The HMAC secret exists only as a Cloudflare Worker secret.
- The PWA never derives, receives or displays the synthetic identifier.
- The `.invalid` domain is intentionally non-routable; it is not an employee email address.
- Keep the HMAC secret stable. Rotating it changes every derived identity and requires a planned, versioned re-key migration.

### Roles and organizational attributes

| Field | Current values | Meaning |
|---|---|---|
| System role | `owner`, `employee` | Security authority |
| Position | `sm`, `dsm`, `tl`, `hs`, `staff` | Organizational position |
| Employment type | `full_time`, `part_time` | Required classification for Staff |

- `owner` is a singleton authority created only through the one-time bootstrap path.
- All other accounts use system role `employee`.
- Only Owner may administer employee accounts.
- Position and employment type are descriptive organizational attributes; they do not independently grant system or module permissions.
- Legacy `admin` and `manager` system-role assumptions are retired. They must not be reintroduced as authorization rules.
- Staff must be classified as Full-time or Part-time when created or updated. These values are not roles.

Module-level authorization remains a separate future design task. Enforce future module permissions at the protected API/data boundary, not only by hiding UI.

## 3. Runtime responsibilities and trust boundaries

### PWA
- Uses the Supabase publishable key; it is public client configuration.
- Sends employee-code login and privileged account actions to the Worker.
- Uses Supabase client session persistence/refresh and reads the signed-in employee's own profile.
- Does not contain service-role keys, HMAC secrets or bootstrap secrets.
- Does not directly administer Auth users or access internal `auth.sessions`.

### Cloudflare Auth Worker (BFF)
- Owns employee-code to synthetic-identity derivation.
- Proxies Supabase password sign-in.
- Verifies caller JWTs and loads employee account state.
- Enforces Owner-only account administration.
- Uses server-side secrets and service-role access only inside the Worker.
- Applies rate limiting and readiness checks.
- Fails closed when required configuration, rate-limit bindings or live-session verification is unavailable.

### Supabase
- Auth owns user credentials and sessions.
- `public.employee_accounts` stores the RetailOS employee profile, system role, status, position, employment type and credential/session epoch.
- Audit records capture administrative lifecycle operations.
- Account-directory revision supports client cache freshness without exposing the private account table to ordinary client roles.

## 4. Login, password and session behavior

### Password policy

User-selected passwords must:
- Be 8–128 characters.
- Include at least one lowercase letter, uppercase letter, digit and supported symbol from `!@#$%^&*()_+-=`.
- Differ from the current or temporary password.

The PWA first-password-change flow and Worker enforce the same policy. Supabase DEV Auth password-strength settings were aligned to the policy.

Temporary passwords:
- Are generated as 20-character cryptographically random values.
- Include all four required character classes.
- Are returned once during account creation/reset and are not persisted as a reusable client-side credential.
- Require password change at first sign-in or after a reset.

### JWT verification and live-session enforcement

- Worker verifies asymmetric ES256/RS256 JWTs locally against Supabase JWKS, including issuer, audience, role and standard time/subject claims. Unknown key IDs trigger one bounded JWKS refresh.
- Legacy HS256 tokens use the Supabase Auth user endpoint; no shared JWT signing secret is stored in the Worker.
- JWT signature validity alone is not sufficient after session revocation: an access token can remain cryptographically valid until expiry.
- Migration `20261204141751_retailos_live_auth_session_check.sql` adds `public.retailos_is_session_live(p_user_id, p_session_id)` for operational access.
- The RPC is SECURITY DEFINER with an empty search path; execute permission is revoked from PUBLIC, anon and authenticated, and granted only to service_role.
- It returns true only when the session row matches the user, the employee is active, forced password change is complete and the session was created at or after `credential_updated_at`.
- The first-password-change endpoint uses the separately scoped `retailos_is_password_change_session_live` RPC. It preserves user/session matching, active-account and credential-epoch checks, but does not require `must_change_password = false`; it is used only by `/auth/change-password`.
- All other Worker protected routes continue using `retailos_is_session_live` unchanged. RPC errors fail closed.
- Operational-data RLS continues to enforce its own session/credential-epoch checks. Neither RPC relaxes operational-data authorization.

### Multi-device policy

- One employee account may have multiple independent device sessions.
- A second device is not a second Auth user and does not independently increase MAU.
- Normal logout is local-only (`scope: local`).
- Password change uses account-wide/global sign-out behavior.
- Password reset, suspension and reactivation rotate `credential_updated_at`, so earlier sessions fail protected-boundary checks.
- There is no device inventory, device registry or per-device revoke UI in the current scope.
- Do not expose access/refresh tokens or directly mutate `auth.sessions` from the browser.

Supabase Free does not impose a default single-device session policy; more devices can still increase refresh traffic, Worker invocations and egress. Built-in session timebox, inactivity timeout and single-session controls are plan-dependent and must be rechecked before any future plan decision.

## 5. Account lifecycle and administration

Owner-only capabilities:
- List employee accounts.
- Create employee accounts and issue a one-time temporary password.
- Update display name, department, position and Staff employment type.
- Suspend and reactivate employee accounts.
- Reset employee passwords.
- Delete a non-Owner employee identity (with profile cascade and retained audit identity snapshot).

Safety and consistency:
- Owner is protected from ordinary employee lifecycle operations.
- Owner creation is bootstrap-only; bootstrap was completed once in DEV and must not be rerun.
- Batch account API accepts at most 50 rows and returns per-row outcomes.
- Duplicate/target validation occurs before writes; writes are sequential and existing provisioning compensation, session epoch and audit behavior are preserved.
- Only Owner can call account-administration routes. Non-Owner requests are denied.
- Login failures use generic responses; Worker does not enumerate employee codes or reveal synthetic Auth identifiers.

## 6. Cache, bootstrap, rate limits and readiness

- Local identity snapshot is a device-local boot/display optimization only; it is not authorization evidence.
- `/auth/me` validates the current identity in the background; Owner-only controls require a verified profile.
- Account-directory cache uses a revision endpoint/table. The revision table is server-managed; ordinary client roles cannot write it.
- DEV bootstrap is complete. Do not recreate Owner, rerun bootstrap or reintroduce the bootstrap secret.
- Worker login rate limits use `LOGIN_IP_RATE_LIMIT` and `LOGIN_ACCOUNT_RATE_LIMIT`; missing required bindings fail closed.
- `/health` is liveness. `/ready` validates required runtime configuration and binding presence without returning secret values. Deployment gates on `/ready`.

## 7. Changes made, replaced and explicitly out of scope

### Added or strengthened
- Employee-code login through the private HMAC identity bridge.
- Server-side JWT verification and live-session verification for sensitive Worker routes.
- Password policy alignment across PWA, Worker and Supabase DEV Auth settings.
- One-time temporary passwords and mandatory first/reset password change.
- Owner-only employee account lifecycle and batch administration.
- Position classification and Staff Full-time/Part-time attributes.
- Account-directory revision and device-local identity snapshot for faster boot.
- Rate-limit readiness validation and DEV deployment readiness gate.
- Security tests for password composition, temporary-password generation, active/revoked sessions and protected routes.

### Removed, retired or prohibited
- Public employee self-sign-up.
- Browser-side service-role/admin access or direct browser access to internal Auth sessions.
- Legacy `admin` / `manager` system-role authorization assumptions.
- Treating cached/local identity as proof of authorization.
- Treating organizational position or Staff employment type as an automatic permission grant.
- Re-running the one-time Owner bootstrap or storing bootstrap/HMAC/service secrets in PWA source, `VITE_*` variables or repository files.
- Treating multiple devices as separate employee accounts or requiring a device registry for basic multi-device login.

### Not implemented by this closeout
- Module-level permission matrix.
- Device inventory and per-device session revoke UI.
- Production deployment, production secrets, production account migration or production acceptance.
- Automatic session/device analytics.

## 8. Routes

| Method | Route | Purpose / authority |
|---|---|---|
| POST | `/auth/login` | Employee code + password sign-in |
| GET | `/auth/me` | Verify current identity/profile and live session |
| POST | `/auth/bootstrap` | One-time Owner bootstrap only; already completed in DEV |
| POST | `/auth/change-password` | Change password and revoke prior sessions |
| GET | `/admin/accounts` | Owner-only account directory |
| POST | `/admin/accounts` | Owner-only batch create |
| PATCH | `/admin/accounts/:userId` | Owner-only profile/position update |
| DELETE | `/admin/accounts/:userId` | Owner-only non-Owner deletion |
| POST | `/admin/accounts/:userId/reset-password` | Owner-only password reset |
| POST | `/admin/accounts/:userId/suspend` | Owner-only suspension |
| POST | `/admin/accounts/:userId/activate` | Owner-only reactivation |

## 9. Verification and current state

| Verification | Result |
|---|---|
| PR #287 exact-head CI #2829 | PASS |
| Post-merge RetailOS CI #2830 | PASS |
| Auth Worker DEV deploy #22 | PASS |
| Worker `/ready` after deploy | PASS |
| DEV migration applied and RPC grants/behavior checked | PASS |
| DEV Supabase password policy configured | PASS |
| Current workstream acceptance | Accepted by owner; closed |

Automated CI proves source/build/test contracts; it is not a substitute for future live account-lifecycle checks if the system changes. No Production environment was changed as part of this closeout.

## 10. Reopen criteria

Reopen AUTH only when a concrete need appears, for example:
- New module-level permission requirements.
- Device inventory or selective per-device revocation.
- New SSO/MFA or identity-provider requirements.
- Account lifecycle or session-security findings.
- Production rollout and migration planning.
- Material changes to Supabase plan limits, Auth behavior or operational scale.

When reopened, inspect the current implementation and this document first. Do not repeat bootstrap or recreate existing identities. Keep any new work on a dedicated branch/PR with CI verification.

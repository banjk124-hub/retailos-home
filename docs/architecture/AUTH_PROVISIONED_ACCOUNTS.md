# RetailOS — Provisioned Employee Authentication

Status (2026-12-04): AUTH source implementation merged; DEV Worker deployed; automated CI passed. Direct live Owner and disposable-account lifecycle acceptance remains pending. DEV only; not Production-approved.

## Current authority model — authoritative

- System roles are only `owner` and `employee`.
- `owner` is a singleton bootstrap identity and the only system authority allowed to manage employee accounts.
- Every other person has system role `employee`. Organizational position is stored separately in `position_code`: `sm`, `dsm`, `tl`, `hs`, or `staff`.
- `employment_type` is required for Staff and is either `full_time` or `part_time`; it is not a system role or a permission by itself.
- Legacy `admin` and `manager` system-role assumptions in older sections are historical and superseded. They must not be reintroduced in UI visibility or Worker authorization.
- Current DEV evidence: 2 Auth users, 2 employee profiles, 4 audit rows; Owner bootstrap completed once. Never bootstrap again or recreate the Owner.

## 1. Product contract

- Staff sign in with an issued employee code and password. Staff do not enter or need access to an email inbox.
- There is no public sign-up. Accounts are created and managed by an authorized RetailOS administrator.
- Account lifecycle: provision, issue one-time temporary password, force password change on first sign-in, suspend/reactivate, reset password, and audit each administrative action.
- Authentication establishes identity. Authorization separately checks active account state and system authority. Module-level permissions are not yet defined in the current product model; organizational position and employment type must not be treated as permission grants. When a module requires differentiated access, define its policy explicitly and enforce it at the protected data/API boundary, not only by hiding UI.
- Preserve the current Login → Identity → Home journey and employee/department presentation. Do not persist the employee code in browser storage.

## 2. Provider constraint and identity bridge

Supabase Auth password sign-in accepts email or phone credentials, not an arbitrary username. RetailOS therefore uses a private synthetic email identifier derived from the normalized employee code using HMAC-SHA-256:

`staff-v1-<hex-digest>@auth.retailos.invalid`

The `.invalid` top-level domain is reserved for non-routable identifiers. It is not a mailbox and must never be shown as a staff contact address.

The HMAC secret is held only as a Cloudflare Worker secret. The browser sends employee code + password to the Worker; it never computes or receives the synthetic identifier. Treat this secret as an identity root key: back it up securely and do not rotate it without a versioned re-key migration for all existing Auth users. The Worker forwards the password grant to Supabase Auth and returns the resulting session. Refresh is handled by the Supabase client using the returned refresh token.

## 3. Runtime boundaries

### PWA
- Uses the Supabase publishable key only.
- Calls the Worker for employee-code password sign-in and privileged account actions.
- Uses the Supabase client to persist/refresh the Auth session, verify the signed-in user, load the caller's own employee profile and sign out.
- Does not contain service-role keys, HMAC secrets, bootstrap secrets or privileged account APIs.

### Cloudflare Worker (BFF)
- Owns employee-code → synthetic-identity derivation.
- Proxies the password grant to Supabase Auth.
- Verifies user JWTs server-side before administrative operations.
- Uses the Supabase service-role key only in Worker secret storage for Auth Admin API and private account lifecycle operations.
- Enforces request validation, generic login errors, per-IP/per-account throttling, CORS allowlists and security headers.
- Never logs passwords, tokens, temporary passwords or service credentials.
- Provides a one-time bootstrap path guarded by a separate Worker secret and disabled automatically after the first owner exists.

### Supabase
- Auth owns password hashes, identities, JWTs and refresh sessions.
- `public.employee_accounts` owns the RetailOS account profile, employee code, display name, department, role, active/suspended state and forced-password-change flag.
- `public.account_audit_log` records account lifecycle events. It is in the default API schema only for server-side PostgREST access; all privileges are revoked from `anon` and `authenticated`, with access granted only to `service_role`. The `private` schema remains unexposed for future internal mappings.
- Future operational data belongs in a separate `retail` namespace; integration credentials and internal mappings belong in private schemas or server-side secret stores. Do not put ETL snapshots or integration secrets into the Auth profile table.

## 4. Account lifecycle

1. An authorized administrator creates an account using employee code, display name, department and role.
2. Worker validates the administrator, creates a Supabase Auth user with email confirmation already satisfied, and inserts the profile. If profile creation fails, it compensates by deleting the newly created Auth user.
3. Worker returns a cryptographically random temporary password once. It is not stored or logged in plaintext.
4. First sign-in returns the employee profile with `must_change_password=true`. The app gates operational navigation until the user changes the password.
5. Worker requires the current temporary/current password, revokes all active sessions, updates the password, and clears the forced-change flag using a privileged operation. The employee signs in again with the new password. Operational RLS checks the live session ID, so revoked access tokens cannot continue accessing protected tables even before their JWT expiry.
6. Suspension changes profile state and bans the Auth user. RLS also checks active state so an already-issued JWT cannot continue accessing protected rows.
7. Reset creates a new temporary password, revokes existing refresh sessions where supported, and forces a password change.

## 5. Authorization and database rules

- RLS is enabled on every exposed table.
- A signed-in user may read only their own `employee_accounts` row.
- Browser roles receive no direct INSERT, UPDATE or DELETE grants on employee account or audit tables.
- Role and status are server-managed; never authorize from `user_metadata`.
- Privileged account mutations run only through the Worker and are audited with actor, subject, action and timestamp.
- Any future operational table must define its own least-privilege RLS policy before it is exposed to the Data API. The migration provides `private.retailos_can_access_operational_data()` to reject suspended accounts, forced-password-change sessions, revoked sessions and sessions created before the latest credential/account-state transition (`credential_updated_at`); feature policies must combine it with role/module authorization. The helper is in the unexposed `private` schema, uses a tightly scoped `SECURITY DEFINER` query filtered by `auth.uid()`, and has execute permission only for authenticated users.

## 6. Environment separation

| Environment | Repository/deployment owner | Supabase | Cloudflare |
|---|---|---|---|
| DEV | Personal development repo/account | Existing personal project `vaqljqzriyhcdudpfupk` | Development Worker/environment |
| PROD | Departmental repo/account after handoff | Separate departmental project | Separate production Worker/environment and secrets |

The PWA is published through the existing Cloudflare Pages project (`retailos-home-eah.pages.dev`), with the stable DEV branch preview at `https://feat-auth-foundation.retailos-home-eah.pages.dev`; the employee Auth BFF is deployed separately as the DEV Worker at `https://retailos-auth-dev.go-retailos.workers.dev`. Preview build variables are configured in Cloudflare Pages. The DEV Worker deployment must use Wrangler >= 4.36.0 for Rate Limiting bindings and must gate on `GET /ready`; `GET /health` is liveness-only. See [AUTH_HARDENING_READINESS.md](./AUTH_HARDENING_READINESS.md) for current evidence and acceptance gates.

Required public build variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_AUTH_API_BASE_URL`

Required Worker secrets (never Vite variables or repository files):
- `SUPABASE_SECRET_KEY`: preferably the modern `sb_secret_...` API key. The Worker sends it only as `apikey`; a legacy `service_role` JWT is also supported.
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY` (or current Supabase secret key with required Admin API permissions)
- `AUTH_IDENTITY_HMAC_SECRET`
- `AUTH_BOOTSTRAP_SECRET` (one-time bootstrap only; it was used for DEV Owner creation and is now absent from the DEV Worker)

DEV and PROD must use distinct values. The production departmental identity must not be inferred from or copied out of the personal development environment.

## 7. Free-plan and scale strategy

The current Supabase Free plan includes a 500 MB database per project, 50,000 monthly active users, 5 GB uncached egress plus 5 GB cached egress, 1 GB storage and 500,000 Edge Function invocations; Free projects may pause after one week of inactivity and the organization is limited to two active Free projects. Keep the initial Auth workload lean:
- Use Supabase Auth + Postgres only for this username/password bridge; no Supabase Storage, Realtime, scheduled jobs or Edge Functions are required for Auth.
- Use Cloudflare Worker narrowly as the BFF for employee-code identity resolution and privileged account lifecycle operations. It is not the default runtime for feature calculations, Snapshot reads or general business workflows.
- Avoid polling and broad Realtime subscriptions. Use on-demand session/profile verification at the existing authentication lifecycle boundaries; offline identity fallback remains non-authoritative and grants no role or administrative permission.
- Keep operational Snapshots, lookup data and integrations separate from Auth so the Auth database does not become the operational data warehouse. Prefer local Snapshot/cache consumption for ordinary read workflows.
- This Auth workstream does not authorize a global realtime channel, generic request queue or device-wide push system. Add those only for a separately justified business requirement.
- Treat Free as DEV/pilot capacity, not a production availability guarantee. Recheck current quotas, inactivity/pause behavior, egress, invocation limits, storage, reliability and total cost before PROD or wider store rollout.
- Follow [ADR-045](../ai-context/ARCHITECTURE.md#adr-045--frontend-first-snapshot-driven-and-cost-aware-data-architecture) for all future data/sync infrastructure decisions.

## 8. Delivery sequence — historical plan, now implemented through AUTH-05C

1. Auth foundation, hardening, position/employment-type model, session epoch and account-directory revision migrations have been applied and verified in DEV.
2. Login is integrated with the Worker/Supabase session while preserving Login → Identity → Home choreography.
3. Owner account-management UI and batch operations are implemented; PRs #285 and #286 are merged.
4. DEV Worker deployment/readiness and automated CI are verified.
5. Remaining closeout is direct Preview acceptance of Owner login/session/Home/logout and lifecycle/RBAC using a disposable DEV identity. Do not use real employee accounts for destructive tests.
6. Production resources remain a separate future handoff; never copy DEV user records or secrets blindly.

## 9. Explicit non-goals

- No public email, magic-link, OAuth or phone/SMS sign-in.
- No self-registration.
- No production deployment or production credential setup in this PR.
- No change to Scanner/camera, Journey motion, Import/Export, IndexedDB, Service Worker or ETL contracts.
- No claim of production readiness until physical-device, abuse/rate-limit, account-recovery and operational handoff checks are complete.


## 10. DEV migration status

- `employee_auth_foundation` applied to the personal DEV project.
- `employee_auth_hardening` applied: explicit deny policy on the audit table and index for the creator foreign key.
- `employee_session_epoch` applied: session/credential epoch invalidates all pre-transition sessions.
- Post-apply verification: both account tables have RLS; anon has no SELECT; authenticated can SELECT only through the own-active-profile policy and cannot INSERT/UPDATE; service_role has server-side mutation privileges; audit table has an explicit deny policy for anon/authenticated; private helper is SECURITY DEFINER owned by postgres and executable only by authenticated; security advisor reports no lints.
- Performance advisor currently reports newly-created indexes as unused. This is expected before any employee accounts exist; reassess after realistic DEV traffic rather than removing indexes prematurely.
- DEV Owner bootstrap has been completed once for Trương Dương (`20286233`, `fmcg`, `owner`). Verified counts: 1 Auth user, 1 employee profile, 1 matching Owner and 1 audit event. Never bootstrap again or recreate this account.


## 11. PWA client dependency

The PWA uses the pinned `@supabase/supabase-js@2.120.0` client for session persistence, refresh-token rotation and local sign-out. The browser receives only the Supabase publishable key; employee-code resolution and privileged operations remain behind the Worker. The SDK is not used as a replacement for server-side profile verification through `GET /auth/me`.


## 12. PWA Login integration contract

- Login submits employee code + password to the Worker; it no longer calls the removed `authenticateLocally` prototype.
- The Worker returns a Supabase session and the server-owned employee profile. The PWA installs the session through `@supabase/supabase-js` and does not derive the employee identity from a browser directory.
- On application boot, the PWA may render the last-known minimal identity snapshot from `retailos.session.v2` immediately while Supabase session restoration and `GET /auth/me` run in the background. This is presentation-only fast boot: the snapshot omits employee code and role, does not expose Owner administration, and is never accepted by the Worker as identity or authorization.
- The verified Worker profile replaces the cached presentation identity after successful validation. An explicit `401`, suspended/invalid profile, or forced-password-change state clears the local session and returns the user to Login. A transient network/Worker failure preserves the last-known shell but does not establish server verification; privileged requests remain independently verified by the Worker.
- First-use/reset accounts are routed to the password-change form. The Worker verifies the current temporary password, revokes global sessions, updates the password and credential epoch, and the user signs in again.
- The existing `retailos.session.v2` snapshot continues to omit employee code and role. Offline cold-start therefore restores only the last-known local identity. Existing employees that are present in the legacy static directory can still use its name/department mapping for offline Stocktake exports; that directory is never an authentication or authorization source. Newly provisioned employees are not yet covered by that static fallback, so an offline cold-start may not have the employee code required for Stocktake TXT export. This is an explicit compatibility gap for a later server-synced offline directory/identity contract. Do not solve it by persisting passwords or silently adding employee codes to localStorage.
- On reconnect, the PWA revalidates the Supabase session and employee profile through the Worker. Invalid or suspended sessions are cleared.


## 13. Owner-only account-management surface

- Settings exposes **Quản lý tài khoản** only when the verified in-memory employee profile returned by the Worker has system role `owner`. No `admin` system role exists in the current model. The offline identity snapshot deliberately omits role, so offline sessions do not expose administration UI.
- The PWA provides account listing, employee provisioning by organizational position, Staff Full-time/Part-time classification, one-time temporary-password display/copy, password reset, suspension and reactivation.
- The DEV Owner is **Trương Dương**, employee code **20286233**, department FMCG. The one-time bootstrap is complete; preserve the existing Auth identity and employee profile. Never bootstrap again or recreate this account.
- Owner can provision and manage ordinary `employee` accounts. There is no Admin or Manager system authority. Position codes (`sm`, `dsm`, `tl`, `hs`, `staff`) describe organizational placement only and do not grant account-management authority.
- Owner is a singleton bootstrap role: `POST /auth/bootstrap` may create the first Owner once; ordinary `POST /admin/accounts` must reject role `owner`, including when called by the existing Owner. A second Owner is not provisionable through account management.
- Authorization is enforced by the Worker against the verified JWT and server-owned employee profile. UI visibility is not an authorization boundary.
- These UI restrictions are presentation only. The Worker re-verifies the Supabase JWT and server-owned profile/role on every operation; the client cannot grant itself privileges.
- The account-management screen does not persist temporary passwords. Closing the view clears the in-memory value. Deliver the one-time password to the employee through an approved internal channel.
- The first Owner bootstrap is complete in DEV. The bootstrap secret was removed immediately afterward; the two persistent Worker secrets remain. Do not repeat bootstrap.

## 15. Owner account-directory cache (AUTH-05B)

- The Owner account list is cached per device in IndexedDB. The cache is presentation data only and never authorizes an account-management request.
- On opening Account Management, the PWA renders the cached list first, then requests the compact server-owned `account_directory_revision`. It downloads and replaces the full list only when the revision differs or no cache exists.
- A database trigger increments the revision on every `employee_accounts` INSERT, UPDATE or DELETE, so lifecycle and credential-state changes are included without relying on each Worker handler to maintain a manual counter.
- The revision endpoint remains Owner-only and is verified by the Worker. The revision table is not writable/readable by browser roles; only the Worker service role can read it.
- When offline or when revision verification fails, the last cached list is labelled stale/offline and account mutations are disabled. Reconnection or reopening the view performs the revision check.
- DEV applied migration `20261204051654_account_directory_revision.sql` (Supabase migration history: `20261204051654/account_directory_revision`). Verified the revision table has RLS enabled, browser roles have no SELECT, service_role has SELECT, and exactly one employee_accounts revision trigger exists. The existing `/admin/accounts` endpoint remains available for full list retrieval.

## 14. Owner identity and employee test fixtures

- Owner-confirmed first DEV identity: **Trương Dương**, employee code **20286233**, department `fmcg`, role `owner`.
- This identity was bootstrapped once in DEV and verified in Supabase Auth + employee_accounts. There is no authoritative employee directory in this environment, and bootstrap did not depend on a directory lookup. Database uniqueness and the one-time bootstrap guard remain the authoritative duplicate-prevention controls.
- The Owner identity is Trương Dương (`20286233`) and is a real DEV account; never use it for destructive lifecycle testing.
- Other employee codes used by automated tests are synthetic fixtures only. They do not represent provisioned DEV users.
- Browser tests using `seedAuthenticatedSession()` default to Owner. Tests for another persona must explicitly provide an employee profile with system role `employee` and the relevant `position_code` / `employment_type`.
- Worker tests must cover Owner-only account administration, denial for non-Owner callers, Owner immutability, and the one-time-only Owner bootstrap boundary.

## 16. Owner batch account operations (AUTH-05C)

- Owner can submit up to 50 account rows in one POST /admin/accounts/batch request. Supported row actions are create, update, suspend and activate; update targets are resolved by employee code, not a client-supplied user UUID.
- The PWA accepts tab-separated rows copied from a spreadsheet with the columns: action, employeeCode, displayName, departmentId, positionCode, employmentType. Staff requires full_time or part_time; non-Staff roles use -. Lifecycle rows (suspend/activate) need only action and employeeCode. Batch summary reports each operation type separately.
- Worker authorization is Owner-only for the entire batch. Every row is syntax-checked and target/duplicate-resolved before any writes begin; rows are then processed sequentially and independently, so one row's failure does not stop later rows. The response includes per-row status and an aggregate summary.
- New-account temporary passwords are returned only in the initial batch response and displayed in the Owner UI. Do not persist them in IndexedDB, browser storage or audit records; deliver them through an approved internal channel.
- Creates continue through the existing single-account provisioning/compensation/audit path. Updates retain the existing server-owned profile patch and audit semantics. Owner identity is never a valid batch target.
- Batch requests are sequentially processed to bound upstream Auth/PostgREST concurrency. The limit of 50 is a payload/workload ceiling, not a database transaction: partial success is expected and reported per row. Create retries cannot duplicate an identity because employee_code is protected by the database unique constraint; a replayed create is reported as already existing and its one-time password is not recoverable. Profile updates set the same target values, and suspend/activate are state-aware no-ops when the account is already in the requested state. After an uncertain response, reconcile the directory before retrying create rows; use the single-account password-reset action if the initial temporary password was not received.
- The account-directory revision trigger from AUTH-05B automatically invalidates the Owner device cache for each committed account profile change.



## 17. Password policy — owner decision, implementation pending

The owner has requested that the employee-defined password policy change from the current 12-character minimum to:

- Minimum length: **8 characters**; maximum: **128 characters**.
- At least one lowercase ASCII letter (a-z), one uppercase ASCII letter (A-Z), one digit (0-9) and one supported special character (including `@`).
- The new password must differ from the current/temporary password.
- Do not trim, lowercase, uppercase or otherwise normalize passwords before verification or storage.

Apply the same validation at first-login forced change, password change and future reset/temporary-password flows. Browser validation is for immediate feedback; Worker and Supabase Auth remain authoritative. Keep the existing 20-character cryptographically random temporary-password generator. Align Supabase Auth minimum length/required character classes, Worker validation and Login UI before rollout. Leaked-password protection is a separate Pro+ feature and must not be claimed active on Free.

This policy is now implemented in the Worker password-change endpoint and first-password-change UI. The allowed special-character subset is `!@#$%^&*()_+-=` (all supported by Supabase Auth). The 20-character random temporary-password generator remains unchanged and its alphabet satisfies all four classes. **DEV Supabase Auth settings still require a separate Dashboard configuration step**: open Authentication → Settings → Password Security, set minimum password length to 8, and require digits, lowercase, uppercase and symbols (the strongest character-class option). The allowed symbol subset in RetailOS is `!@#$%^&*()_+-=`. Verify by inspecting project settings before deploying the Worker; do not assume source validation changes the hosted Auth policy.

## 18. Multi-device sessions — current behavior and target policy

### Current behavior verified from source

- Each successful login creates a Supabase Auth session with its own `session_id`, access token and refresh token.
- Different devices or independent browser profiles can hold separate sessions for the same employee account. Tabs in the same browser profile normally share the same persisted session.
- `signOutCurrentDevice()` explicitly calls `signOut({ scope: 'local' })`; normal logout is intended to end only the current browser/device session.
- Worker password change calls Supabase Auth `/logout?scope=global` before changing the password, intentionally revoking refresh sessions across devices and requiring a fresh login.
- RetailOS currently has no signed-in-device list, per-device rename/revoke UI or separate device registry. Camera/Notification permission records are browser permissions, not authenticated-device inventory.

### Product policy

1. **Allow multiple devices per employee by default.** A staff member may use a phone and work computer without another employee account.
2. **Logout means this device only.** Explicitly use local session scope; do not rely on SDK defaults.
3. **Password change/reset, suspension and security incident response are account-wide security events.** Password change performs Supabase global sign-out. Reset/suspension/activation rotate `credential_updated_at`; existing Auth refresh sessions may remain stored, but the live-session RPC and operational RLS reject their older session epoch at protected boundaries. Require reauthentication. Verify both refresh-session behavior and protected Worker/RLS operations, not just UI state.
4. Do not impose an arbitrary device/session cap on Supabase Free. Supabase defaults to unlimited active sessions per user. Built-in session timebox, inactivity timeout and single-session-per-user controls are Pro+ features.
5. Device/browser labels are informational, not hardware identity. User-Agent/platform metadata can be spoofed or change. Use Auth `session_id` as the session key; never treat browser fingerprint as an authorization factor.

### Free-plan and operating-cost implications

- A second device does not create a second Auth user. MAU is based on distinct active users in the billing month, not device/session count.
- Multiple sessions do not by themselves require Pro. Free includes 50,000 MAU but does not include the Pro+ built-in session-lifetime, inactivity-timeout or single-session controls.
- More devices can increase actual network requests, refresh activity, Worker invocations and egress. Avoid polling/per-screen checks; keep token refresh in the Supabase client and verify at meaningful security boundaries.
- Free projects may pause after inactivity and are not a production availability guarantee. Re-evaluate plan limits and cost before PROD/multi-branch rollout.

### Future device-management capability — not in current scope

If requirements later call for a “Thiết bị đang đăng nhập” screen, design it as session management, not a second employee-account system:

- List sessions keyed by Supabase `session_id`, with best-effort device/browser label, first-seen/last-seen times and current-session marker.
- Provide “Đăng xuất thiết bị này” and “Đăng xuất các thiết bị khác”, plus an account-wide emergency revoke path.
- Never expose raw access/refresh tokens or synthetic Auth email identifiers.
- Define reliable per-session revocation and enforcement before shipping the UI. A client-side list or a revoked label without server enforcement is not security.
- Do not directly mutate Supabase internal `auth.sessions` from the browser. Prefer supported Auth APIs and/or a carefully designed server-owned session registry with RLS/Worker enforcement.
- Register sessions at sign-in and update last-seen at bounded intervals, not on every render. Keep the capability separate from current multi-device support.

### P1 security review gate discovered during this audit

The current Worker `verifyCaller()` verifies ES256/RS256 access tokens locally through JWKS, then loads the employee profile. It does not confirm that the JWT `session_id` still corresponds to a live Auth session. Supabase documents that a revoked session access JWT can remain cryptographically valid until expiry; revoking refresh tokens alone does not immediately invalidate that JWT.

The operational-data RLS helper checks `auth.sessions.id = JWT session_id` and the credential epoch. However, Worker account-administration endpoints use the service-role key and bypass those operational RLS policies. PR #287 now adds a service-role-only PostgREST RPC `public.retailos_is_session_live(user_id, session_id)` and makes `/auth/me`, password change and all Owner account-management routes fail closed when the session row is absent, account is inactive, forced password change is pending, or the session predates `credential_updated_at`. The migration must be applied to DEV before deploying the Worker. Automated tests cover revoked-token denial and normal active-session acceptance. This does not add a device registry.

# RetailOS — Provisioned Employee Authentication

Status: proposed implementation contract for DEV; not production-ready.

## 1. Product contract

- Staff sign in with an issued employee code and password. Staff do not enter or need access to an email inbox.
- There is no public sign-up. Accounts are created and managed by an authorized RetailOS administrator.
- Account lifecycle: provision, issue one-time temporary password, force password change on first sign-in, suspend/reactivate, reset password, and audit each administrative action.
- Authentication establishes identity. Authorization separately checks active account state, role and (later) module permissions.
- Preserve the current Login → Identity → Home journey and employee/department presentation. Do not persist the employee code in browser storage.

## 2. Provider constraint and identity bridge

Supabase Auth password sign-in accepts email or phone credentials, not an arbitrary username. RetailOS therefore uses a private synthetic email identifier derived from the normalized employee code using HMAC-SHA-256:

`staff-<hex-digest>@auth.retailos.invalid`

The `.invalid` top-level domain is reserved for non-routable identifiers. It is not a mailbox and must never be shown as a staff contact address.

The HMAC secret is held only as a Cloudflare Worker secret. The browser sends employee code + password to the Worker; it never computes or receives the synthetic identifier. The Worker forwards the password grant to Supabase Auth and returns the resulting session. Refresh is handled by the Supabase client using the returned refresh token.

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
- `private.account_audit_log` records account lifecycle events and is not exposed through the Data API.
- Future operational data belongs in a separate `retail` namespace; integration credentials and internal mappings belong in private schemas or server-side secret stores. Do not put ETL snapshots or integration secrets into the Auth profile table.

## 4. Account lifecycle

1. An authorized administrator creates an account using employee code, display name, department and role.
2. Worker validates the administrator, creates a Supabase Auth user with email confirmation already satisfied, and inserts the profile. If profile creation fails, it compensates by deleting the newly created Auth user.
3. Worker returns a cryptographically random temporary password once. It is not stored or logged in plaintext.
4. First sign-in returns the employee profile with `must_change_password=true`. The app gates operational navigation until the user changes the password.
5. Worker clears the forced-change flag using a privileged operation after the password update succeeds.
6. Suspension changes profile state and bans the Auth user. RLS also checks active state so an already-issued JWT cannot continue accessing protected rows.
7. Reset creates a new temporary password, revokes existing refresh sessions where supported, and forces a password change.

## 5. Authorization and database rules

- RLS is enabled on every exposed table.
- A signed-in user may read only their own `employee_accounts` row.
- Browser roles receive no direct INSERT, UPDATE or DELETE grants on employee account or audit tables.
- Role and status are server-managed; never authorize from `user_metadata`.
- Privileged account mutations run only through the Worker and are audited with actor, subject, action and timestamp.
- Any future operational table must define its own least-privilege RLS policy before it is exposed to the Data API.

## 6. Environment separation

| Environment | Repository/deployment owner | Supabase | Cloudflare |
|---|---|---|---|
| DEV | Personal development repo/account | Existing personal project `vaqljqzriyhcdudpfupk` | Development Worker/environment |
| PROD | Departmental repo/account after handoff | Separate departmental project | Separate production Worker/environment and secrets |

The current repository deploy workflow targets GitHub Pages. Cloudflare deployment is not configured yet. Do not describe the current build as running on Cloudflare until a Worker/Pages deployment workflow and live environment have been verified.

Required public build variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_AUTH_API_BASE_URL`

Required Worker secrets (never Vite variables or repository files):
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (or current Supabase secret key with required Admin API permissions)
- `AUTH_IDENTITY_HMAC_SECRET`
- `AUTH_BOOTSTRAP_SECRET` (temporary, remove after bootstrap)

DEV and PROD must use distinct values. The production departmental identity must not be inferred from or copied out of the personal development environment.

## 7. Free-plan and scale strategy

The current Supabase Free plan includes a 500 MB database, 50,000 monthly active users, 5 GB egress, 1 GB storage and 500,000 Edge Function invocations; free projects may pause after a week of low activity. Keep the initial Auth workload lean:
- Use Supabase Auth + Postgres only; no Supabase Storage, Realtime, scheduled jobs or Edge Functions are required for this username/password bridge.
- Use Cloudflare Worker for the small BFF and privileged lifecycle operations.
- Avoid polling; use on-demand profile/session checks and existing app lifecycle.
- Keep future operational snapshots and integrations separate so Auth does not become the data warehouse.
- Treat Free as DEV/pilot capacity, not a production availability guarantee. Reassess before PROD or wider store rollout.

## 8. Delivery sequence

1. Keep PS-07 visual acceptance in PR #276.
2. Implement this Auth workstream on a stacked branch with mocked Worker and browser tests.
3. Add versioned SQL migration and verify the DEV database, RLS and Supabase issues/advisors.
4. Integrate Login with the Worker/Supabase session without changing the Identity → Home choreography.
5. Add account-management UI only after the secure lifecycle API and Login acceptance contract are stable.
6. Configure Cloudflare DEV deployment; document secret injection and verify the live endpoint.
7. Create separate departmental PROD Supabase/Cloudflare resources during the production handoff. Never copy DEV user records or secrets blindly.

## 9. Explicit non-goals

- No public email, magic-link, OAuth or phone/SMS sign-in.
- No self-registration.
- No production deployment or production credential setup in this PR.
- No change to Scanner/camera, Journey motion, Import/Export, IndexedDB, Service Worker or ETL contracts.
- No claim of production readiness until physical-device, abuse/rate-limit, account-recovery and operational handoff checks are complete.

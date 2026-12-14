# AUTH System Architecture

**Baseline:** `main` at `a12511119a99ccd8c8f0eb0b0dde37e1e921fc91`.  
**Runtime:** RetailOS PWA + Cloudflare Auth Worker DEV + Supabase Auth/Postgres DEV.

## Responsibility

AUTH establishes and validates employee identity, account state and session validity. It owns privileged employee-account lifecycle. It does not implement the future module permission matrix. `owner` is the account-administration authority; `employee` is an ordinary employee identity. Position/employment type are profile attributes, not grants.

## Components

| Component | Source | Responsibility |
|---|---|---|
| PWA Login | `src/features/auth/`, `src/App.tsx` | Collect credentials, call Worker, install Supabase session, force first password change and hand off identity |
| Supabase client | `src/features/auth/services/supabaseClient.ts` | Persist/refresh Auth session with publishable key |
| Auth gateway | `employeeAuthGateway.ts` | Employee-code login, profile mapping and Owner account API |
| Auth Worker (BFF) | `workers/retailos-auth/src/index.js` | HMAC identity mapping, password grant proxy, JWT verification, account checks and privileged APIs |
| Supabase Auth | DEV project | Credentials, Auth users, JWTs and Auth sessions |
| Employee profile DB | `public.employee_accounts` | Employee profile, role, status, password flag and credential epoch |
| Audit/revision DB | `account_audit_log`, `account_directory_revision` | Lifecycle audit and directory freshness signal |
| Data Worker | `workers/retailos-data/` + `AUTH_SERVICE` | Calls Auth Worker `/auth/me` before protected employee data routes |

## Trust boundaries

1. Browser receives only the Supabase publishable key and employee-facing session tokens.
2. Synthetic Auth identity is derived inside Worker with HMAC-SHA-256.
3. HMAC and Supabase secret keys remain server-side Worker secrets.
4. Worker verifies caller and current employee profile before privileged operations.
5. Service-role access and direct `auth.sessions` reads remain server-side.
6. Supabase RLS and private operational-data checks are independent authorization boundaries.
7. Data Worker delegates employee verification to Auth Worker; it does not duplicate identity/JWT logic.

## Sign-in sequence

1. PWA posts employee code/password to `POST /auth/login`.
2. Worker validates code and rate limits, derives synthetic identity, and proxies Supabase password grant.
3. Worker loads active employee profile and returns session + profile.
4. PWA calls Supabase `auth.setSession()`.
5. If `must_change_password` is true, Login stays in the mandatory change flow; App does not receive an authenticated employee session.
6. Otherwise PWA maps the profile to `EmployeeSession`; App owns Login → Identity → Home.

## First-password-change boundary

- Strict `retailos_is_session_live` still requires `must_change_password = false`.
- Only `POST /auth/change-password` uses `retailos_is_password_change_session_live`, which checks matching user/session, active account and credential epoch without requiring the flag to be false.
- Worker verifies current password and new password policy, globally signs out sessions, updates password, clears the flag, rotates credential epoch and audits.
- Browser signs out locally and asks the employee to authenticate again.
- This exception does not grant `/auth/me`, Owner APIs, Data Worker access or operational-data RLS.

## Protected access and environment

- `/auth/me` and Owner routes use the strict RPC.
- Data Worker calls `/auth/me`; rejected sessions are denied at its boundary.
- Operational-data RLS uses `private.retailos_can_access_operational_data()` to check JWT session ID, active account, completed password change and credential epoch.
- Local session data supports offline presentation continuity only; it is not server authorization.
- Checked-in Worker configuration is DEV-only. Production requires separate Worker, Supabase project, secrets, origins and release review.

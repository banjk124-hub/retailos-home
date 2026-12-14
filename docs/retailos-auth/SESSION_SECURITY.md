# Session, JWT & Password Security

## JWT verification

Auth Worker supports:
- **ES256 / RS256:** local signature verification against Supabase JWKS.
- **HS256 legacy:** validation delegated to Supabase Auth user endpoint; no shared JWT signing secret is stored in Worker.

Asymmetric validation checks issuer, authenticated audience/role, subject, `iat`, `exp` and optional `nbf`. Unknown `kid` triggers one bounded JWKS refresh. JWKS cache is 10 minutes; isolate-local profile cache is 5 seconds. Owner mutation routes bypass profile cache and invalidate affected entries.

JWT signature validity alone is not sufficient after revocation; protected routes also validate the current session row.

## Live-session RPC contracts

| RPC | Purpose | Conditions | Caller |
|---|---|---|---|
| `public.retailos_is_session_live(p_user_id, p_session_id)` | Operational and Owner-protected access | Matching user/session, active account, `must_change_password = false`, session created at/after `credential_updated_at` | service_role only |
| `public.retailos_is_password_change_session_live(p_user_id, p_session_id)` | Password-change endpoint only | Matching user/session, active account and credential epoch; deliberately omits forced-change=false | service_role only |

Both are SECURITY DEFINER with `search_path = ''`; execute is revoked from `PUBLIC`, `anon`, `authenticated` and granted to `service_role`. PR #357 did not relax the strict operational RPC.

The second RPC is used only by `POST /auth/change-password`. The PWA currently invokes this endpoint from the mandatory first-change UI, but the Worker endpoint itself does not require `must_change_password = true`; it allows an active employee with a live session to change their own password after revalidating the current password. Never reuse this RPC for `/auth/me`, account management or data access.

## Credential epoch and revocation

`employee_accounts.credential_updated_at` is the account session epoch. A session is live only if `auth.sessions.created_at >= credential_updated_at`. Password change/reset, suspension and reactivation rotate the epoch. Account must also be active. Operational-data RLS independently checks JWT `session_id`, account status, forced-change state and epoch.

## Password policy and open discrepancy

Intended documented/UI policy: 8–128 characters, lowercase + uppercase + digit + special character; new password differs from current/temporary password. Temporary passwords are 20 cryptographically random characters and returned once.

**AUTH-FINDING-001 (open):** Worker `isValidEmployeePassword()` currently accepts special characters from `!@$%*_-`, while `LoginExperience.tsx` validates the broader set `!@#$%^&*()_+=-`. The PWA can therefore accept a password the Worker rejects. The canonical symbol set and Supabase DEV Auth strength setting need reconciliation across UI, Worker and tests. See [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md).

A forced-change account has `must_change_password = true`; it cannot pass operational session validation. After successful change, Worker clears the flag, rotates the epoch and globally signs out sessions; the employee signs in again.

## Sign-out and multiple devices

- Normal logout uses `signOut({ scope: 'local' })`: current device only.
- Password change uses account-wide/global sign-out.
- Reset/suspension/reactivation rotate credential epoch; suspension also applies an Auth ban, activation removes it.
- Multiple independent sessions per employee are allowed. No device registry or per-device revoke UI exists.

## Offline boundary

App may restore a minimal local presentation identity offline. It omits employee code and role and is not authorization evidence. Online startup validates the Supabase session through `/auth/me`. A temporary network/service failure is not automatically proof that a token is invalid. Protected cloud APIs still require server verification.

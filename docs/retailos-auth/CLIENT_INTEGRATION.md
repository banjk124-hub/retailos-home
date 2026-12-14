# PWA Client Integration

## Source map

| Path | Responsibility |
|---|---|
| `src/features/auth/screens/LoginExperience.tsx` | Login state, first-password-change decision and submit |
| `src/features/auth/components/FirstPasswordChange.tsx` | First-change form and local validation |
| `src/features/auth/components/LoginForm.tsx` | Employee-code/password form |
| `src/features/auth/services/employeeAuthGateway.ts` | Worker calls, Supabase `setSession`, profile mapping and Owner APIs |
| `src/features/auth/services/sessionProfileValidation.ts` | Online validation through `GET /auth/me` |
| `src/features/auth/services/supabaseClient.ts` | Supabase client, persistence/refresh and storage key |
| `src/features/auth/services/sessionStore.ts` | Minimal local presentation identity snapshot |
| `src/features/auth/services/employeeAccountDirectoryCache.ts` | IndexedDB cache for Owner directory |
| `src/features/auth/services/lastLoginStore.ts` | Most recent successful employee display name |
| `src/features/auth/services/employeeDirectory.ts` | Legacy offline export fallback only; not auth |
| `src/features/auth/services/deviceAccess.ts` | Browser camera/notification permission checks; not employee authorization |
| `src/features/home/components/AccountManagementView.tsx` | Owner account administration UI |
| `src/App.tsx` | Session restore/validation, login-to-identity-to-home, logout and authenticated runtime |

## Login and first-change handoff

- Login calls `authenticateEmployee()`.
- Gateway posts to `/auth/login`, then installs the returned session through Supabase `auth.setSession()`.
- When profile says `must_change_password`, Login renders `FirstPasswordChange`; it does not call `onAuthenticated`.
- On successful change, gateway calls `/auth/change-password`; Login signs out the local browser session, clears pending profile and asks for fresh login.
- Only a normal profile is mapped to `EmployeeSession` and passed to App for Identity → Home.

## Session restore

- Supabase JS uses `retailos.supabase.auth.v1`, `persistSession: true`, `autoRefreshToken: true`.
- Online startup validates token through `/auth/me`.
- 401 means unauthorized: App signs out locally and clears local session.
- 429/5xx/network unavailable is not automatically proof that the token is invalid.
- Offline startup may restore minimal `retailos.session.v2` presentation snapshot for local continuity.
- Local snapshot omits employee code and role; it is not server authorization evidence.

## Owner directory

Account Management checks `/admin/accounts/revision` before fetching `/admin/accounts`. It stores the directory in IndexedDB database `retailos-auth-device-cache`; current/stale/offline state is derived from revision and network checks. Mutations always call Worker with current Supabase access token.

Temporary passwords are displayed once after create/reset. The UI instructs Owner to transfer them through a safe internal channel; do not persist or log them.

## Cross-feature contract and consumers

`EmployeeSession` is Auth-owned identity semantics exposed as a shared domain contract in `src/shared/domain/employee.ts`. It is consumed by:
- `src/App.tsx` — app-level employee/session state.
- `src/platform/journey/journeyPageRegistry.tsx` — authenticated Page props.
- `src/platform/shell/AuthenticatedAppShell.tsx` — authenticated Shell props.
- `src/features/home/HomeScreen.tsx` — Home employee context.
- `src/features/stocktake/components/StocktakeModule.tsx` and `StocktakePresentation.tsx` — Stocktake context/presentation.
- `src/features/stocktake-import/components/StocktakeImportModule.tsx` — Import context.

`DepartmentId` is shared through `src/shared/domain/department.ts`; labels/configuration are resolved through `src/shared/config/departments.ts`. Stocktake and Stocktake Import also consume `LOCAL_EMPLOYEE_DIRECTORY` from the legacy `employeeDirectory.ts` as local export/operation data; this directory is not the AUTH identity source and does not authorize server access.

`EmployeeSession` is a shared identity/presentation contract, not a permission token. Keep system role, position, department and employee-code semantics stable; inspect all consumers before changing fields or persistence.

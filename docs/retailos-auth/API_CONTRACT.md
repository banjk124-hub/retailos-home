# Auth Worker API Contract

**DEV base URL:** `https://retailos-auth-dev.go-retailos.workers.dev`  
**Implementation:** `workers/retailos-auth/src/index.js`. All JSON responses use `Cache-Control: no-store`. CORS origins are controlled by `ALLOWED_ORIGINS`; unknown routes return 404.

## Routes

| Method | Route | Caller | Contract |
|---|---|---|---|
| GET | `/health` | Public, allowed origin | Liveness |
| GET | `/ready` | Public, allowed origin | Required vars and rate-limit binding check; no secret values returned |
| POST | `/auth/login` | Public, rate-limited | Employee code/password; returns Supabase session and employee profile |
| GET | `/auth/me` | Bearer session | Strict live-session check; returns profile or 401 |
| POST | `/auth/bootstrap` | One-time bootstrap secret | Creates singleton Owner only if none exists; DEV bootstrap complete |
| POST | `/auth/change-password` | Bearer session; rate-limited | Scoped password-change RPC, current-password revalidation, global sign-out, password update, epoch rotation and audit. PWA currently exposes it in the mandatory first-change flow; Worker also permits an authenticated employee to change their own password with the current password. |
| GET | `/admin/accounts/revision` | Active Owner + strict session | Monotonic directory revision |
| GET | `/admin/accounts` | Active Owner + strict session | Employee account directory |
| POST | `/admin/accounts` | Active Owner + strict session | Create employee; return temporary password once |
| POST | `/admin/accounts/batch` | Active Owner + strict session | 1–50 create/update/suspend/activate rows |
| PATCH | `/admin/accounts/:userId` | Active Owner + strict session | Update non-Owner profile |
| DELETE | `/admin/accounts/:userId` | Active Owner + strict session | Delete non-Owner identity/profile after audit snapshot |
| POST | `/admin/accounts/:userId/reset-password` | Active Owner + strict session | Reset non-Owner password; temporary password returned once |
| POST | `/admin/accounts/:userId/suspend` | Active Owner + strict session | Suspend non-Owner and rotate credential epoch |
| POST | `/admin/accounts/:userId/activate` | Active Owner + strict session | Reactivate non-Owner and rotate credential epoch |

## Request shapes

- Login: `{ "employeeCode": "digits", "password": "..." }`.
- Change password: `{ "currentPassword": "...", "password": "..." }`.
- Create: `{ "employeeCode", "displayName", "departmentId", "positionCode", "employmentType" }`. Role is fixed to `employee`; this route cannot create Owner.
- Batch: `{ "items": [{ "action": "create|update|suspend|activate", "employeeCode", ... }] }`. Create/update require profile fields; Staff requires employment type.
- Profile patch: `{ "displayName", "departmentId", "positionCode", "employmentType" }`.

## Authorization semantics

- `/auth/me` and Owner routes use strict `retailos_is_session_live`.
- Owner routes also require active profile, `role === 'owner'` and completed forced password change.
- Only `/auth/change-password` uses `retailos_is_password_change_session_live`.
- RPC/network errors fail closed.
- Data Worker calls `/auth/me`; 401/403 is treated as invalid employee session.

Exact response fields and error wording are owned by current Worker source/tests. Update this contract whenever the source API changes; do not invent a parallel client API.

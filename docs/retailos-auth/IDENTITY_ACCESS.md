# Employee Identity & Access Model

## Identity bridge

Supabase Auth password sign-in accepts email/phone. RetailOS accepts employee code and derives an internal synthetic identifier:

`staff-v1-<64-hex-HMAC-SHA256>@auth.retailos.invalid`

Derivation is performed only inside `authEmail()` in `workers/retailos-auth/src/index.js`. The HMAC secret is a server-side Cloudflare Worker secret; PWA never derives, receives or displays the synthetic identifier. The `.invalid` domain is intentionally non-routable. Keep the HMAC secret stable; rotation changes all derived identities and requires a versioned migration.

## System role versus organizational profile

| Field | Values | Meaning |
|---|---|---|
| `role` | `owner`, `employee` | System authority |
| `position_code` | `sm`, `dsm`, `tl`, `hs`, `staff` | Organizational position |
| `employment_type` | `full_time`, `part_time` | Staff employment classification |
| `department_id` | `fmcg`, `fresh`, `softline`, `homeline`, `warehouse`, `pg` | Department |
| `status` | `active`, `suspended` | Account lifecycle state |

- `owner` is a singleton authority created only by one-time bootstrap.
- All other accounts are `employee`.
- Position and employment type do not independently grant account or module permissions.
- Legacy `admin` and `manager` role assumptions are retired; migration normalizes non-Owner accounts to `employee`.
- Owner has no employee position. Staff requires employment type for new/updated profiles; DB allows legacy null values during transition.
- `pg` is the department for vendor promoters / brand representatives.

## Shared client type

Canonical type: `src/shared/domain/employee.ts`. `EmployeeSession` is a cross-feature identity/presentation contract. Its legacy `role` field is explicitly not server authorization. `systemRole` carries `owner | employee`; position and employment type are descriptive profile attributes.

`toEmployeeSession()` in `employeeAuthGateway.ts` maps server profile to the shared type. The mapping currently uses legacy presentation role `owner` or `staff`; consumers must not infer account administration or module access from this compatibility field.

## Access boundary

Owner account administration is enforced by Auth Worker on every `/admin/*` route, not by hiding UI actions. Module-level permissions are a separate future design; no complete permission matrix is implemented by this AUTH closeout. Every new protected API/data surface must enforce its own relevant authorization at the server/data boundary.

## Legacy/local identity

- `employeeDirectory.ts` is a legacy offline export fallback only; it must not authenticate, provision, authorize or disable accounts.
- `sessionStore.ts` stores minimal presentation identity fields; employee code and role are omitted.
- `lastLoginStore.ts` stores only the most recent successful employee display name.
- Local cached identity is not proof that the account remains active or the server session is live.

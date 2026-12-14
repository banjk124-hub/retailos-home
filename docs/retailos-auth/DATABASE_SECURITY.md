# Supabase AUTH Database & Security Contract

**DEV project:** `vaqljqzriyhcdudpfupk` (ap-northeast-1).  
**Live status checked:** 2026-12-14. Production was not queried or changed.

## Tables

| Table | Purpose | Browser access |
|---|---|---|
| `public.employee_accounts` | Employee profile, system role, department, status, forced-password flag, credential epoch, position and employment type | RLS enabled; authenticated users SELECT only their own active row; writes via Worker/service role |
| `public.account_audit_log` | Privileged account lifecycle audit | RLS enabled; explicit deny for anon/authenticated; Worker writes |
| `public.account_directory_revision` | Singleton monotonic directory freshness revision | RLS enabled; no anon/authenticated grants; service_role-only access |

Credentials and sessions remain in Supabase Auth (`auth.users`, `auth.sessions`), not in the RetailOS profile table.

## Key columns and constraints

- `user_id`: primary key and FK to `auth.users.id`, cascade on delete.
- `employee_code`: unique, 4–12 digits.
- `display_name`: trimmed length 1–120.
- `department_id`: `fmcg`, `fresh`, `softline`, `homeline`, `warehouse`, `pg`.
- `role`: only `owner` or `employee`; partial unique index enforces one Owner.
- `status`: `active` or `suspended`.
- `must_change_password`: boolean, default true.
- `credential_updated_at`: non-null timestamp session epoch.
- `position_code`: nullable for Owner; employee values `sm`, `dsm`, `tl`, `hs`, `staff`.
- `employment_type`: `full_time` or `part_time` for Staff; nullable during legacy transition.

## RLS and grants — live DEV verification

On 2026-12-14, read-only inspection confirmed:
- RLS enabled on all three AUTH profile/audit/revision tables.
- `employee_accounts_read_self` permits SELECT only where `auth.uid() = user_id` and account status is active.
- `account_audit_log_deny_clients` denies all commands to `anon` and `authenticated`.
- Auth Worker uses Supabase secret key server-side; no secret key is in PWA source.
- Both public live-session RPCs are SECURITY DEFINER with `search_path = ''`; anon/authenticated cannot execute; service_role can.
- `private.retailos_can_access_operational_data()` is executable by authenticated and checks JWT session ID, active status, completed forced password change and credential epoch.

This is a DEV verification result, not a Production claim.

## RPCs and trigger

| Function | Responsibility |
|---|---|
| `private.retailos_can_access_operational_data()` | Operational-data RLS predicate |
| `public.retailos_is_session_live(uuid, uuid)` | Strict operational and Owner-protected Worker session check |
| `public.retailos_is_password_change_session_live(uuid, uuid)` | Scoped password-change endpoint session check |
| `public.bump_account_directory_revision()` | Trigger increments directory revision after profile insert/update/delete |

## Migration ledger

| Version | Migration | Scope |
|---|---|---|
| `20261203141147` | `employee_auth_foundation` | Employee profile, audit table, baseline RLS and operational predicate |
| `20261203141229` | `employee_auth_hardening` | Client deny for audit log and FK index |
| `20261203141351` | `employee_session_epoch` | Credential epoch and operational RLS |
| `20261204042625` | `employee_position_and_pg` | Owner/employee roles, position and department pg |
| `20261204051654` | `account_directory_revision` | Revision table and profile mutation trigger |
| `20261204141751` | `retailos_live_auth_session_check` | Strict service-role-only live-session RPC |
| `20261214080000` | `employee_first_password_session_check` | Scoped password-change live-session RPC |

Supabase DEV `list_migrations` confirmed all seven AUTH versions are applied on 2026-12-14. The new RPC definition, SECURITY DEFINER/search_path configuration and grants were queried directly and matched the migration.

## Change rules

Any schema/function/RLS/grant change must update migration + this contract, preserve strict operational semantics unless explicitly reviewed, verify live target grants/function definitions, run relevant Supabase security advisors/tests, and record database-applied state separately from repository migration presence. Production remains separate.

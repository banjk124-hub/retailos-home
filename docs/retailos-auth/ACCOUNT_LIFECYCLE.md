# Employee Account Lifecycle

## Authority

Only the singleton `owner` system role can use account-administration endpoints. Owner is protected from ordinary lifecycle mutations. A second Owner cannot be created through the normal account API.

DEV Owner bootstrap is complete. **Never rerun bootstrap, recreate the Owner identity or restore a bootstrap secret as routine operation.**

## Provisioning

`POST /admin/accounts` and `POST /admin/accounts/batch` create ordinary `employee` accounts.

Worker `createAccount()` sequence:
1. Validate employee code, display name, department, position and employment type.
2. Reject duplicate employee code.
3. Generate a 20-character cryptographically random temporary password.
4. Create Supabase Auth user using HMAC-derived identity.
5. Create `employee_accounts` row with active status, `must_change_password = true` and current credential epoch.
6. Write `account.created` audit event.
7. Return temporary password once.

If profile creation or audit fails after Auth user creation, Worker performs compensating cleanup of profile (if created) and Auth user. Review source before changing compensation order.

Batch accepts 1–50 rows, prevalidates rows and duplicate codes, then processes writes sequentially with per-row outcomes.

## Profile update

Owner may update display name, department, position and Staff employment type. It does not change system role. Worker rejects Owner mutation through ordinary account routes and writes before/after audit details.

## Password reset

Owner reset generates a new temporary password, sets `must_change_password = true`, rotates `credential_updated_at`, updates Auth password, rolls profile state back if Auth update fails, writes `account.password_reset` and returns the password once. Employee must complete mandatory change on next sign-in.

## Suspend and activate

**Suspend:** sets profile status to suspended, rotates credential epoch, invalidates profile cache, applies a long Auth ban and audits whether the ban was applied.

**Activate:** sets profile active and rotates epoch, removes Auth ban; if unban fails, Worker rolls profile back to suspended and reports failure. Batch suspend/activate paths have per-row outcomes.

## Delete

Owner may delete a non-Owner employee but cannot delete the current Owner or any Owner profile. Worker records a pre-delete identity snapshot in audit, deletes Auth user and relies on `employee_accounts.user_id` FK cascade. Audit identity snapshot is retained after Auth user deletion.

## Audit and directory freshness

- `public.account_audit_log` stores actor, target, action, JSON details and timestamp; browser roles are denied.
- Trigger `employee_accounts_directory_revision` increments `public.account_directory_revision` after profile insert/update/delete.
- Owner UI checks revision before fetching the account list and stores a device-local IndexedDB cache.
- Revision is a freshness signal, not authorization. Mutations remain Owner-authorized by Worker.

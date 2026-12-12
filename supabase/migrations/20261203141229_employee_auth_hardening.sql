-- Explicitly deny all browser access to the server-only audit table.
-- service_role bypasses RLS and is the only role with table/sequence privileges.
drop policy if exists account_audit_log_deny_clients on public.account_audit_log;
create policy account_audit_log_deny_clients
  on public.account_audit_log
  for all
  to anon, authenticated
  using (false)
  with check (false);

-- Cover the self-referencing creator FK for account deletion/update operations.
create index if not exists employee_accounts_created_by_idx
  on public.employee_accounts (created_by);

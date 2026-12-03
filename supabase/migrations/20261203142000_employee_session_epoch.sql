-- Invalidate all sessions created before the latest account credential/state transition.
alter table public.employee_accounts
  add column if not exists credential_updated_at timestamptz not null default now();

create or replace function private.retailos_can_access_operational_data()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.employee_accounts as account
    join auth.sessions as active_session
      on active_session.user_id = account.user_id
     and active_session.id = ((select auth.jwt()) ->> 'session_id')::uuid
     and active_session.created_at >= account.credential_updated_at
    where account.user_id = (select auth.uid())
      and account.status = 'active'
      and account.must_change_password = false
  );
$function$;

revoke all on function private.retailos_can_access_operational_data() from public, anon, authenticated;
grant execute on function private.retailos_can_access_operational_data() to authenticated;

-- Allow the Auth Worker to verify that a signed JWT still maps to a live session.
-- This closes the gap where a revoked refresh session leaves an access JWT usable until exp.
create or replace function public.retailos_is_session_live(
  p_user_id uuid,
  p_session_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from auth.sessions as active_session
    join public.employee_accounts as account
      on account.user_id = active_session.user_id
    where active_session.id = p_session_id
      and active_session.user_id = p_user_id
      and account.status = 'active'
      and account.must_change_password = false
      and active_session.created_at >= account.credential_updated_at
  );
$function$;

-- The function is a server-side RPC only. Browser roles must never call it.
revoke all on function public.retailos_is_session_live(uuid, uuid) from public, anon, authenticated;
grant execute on function public.retailos_is_session_live(uuid, uuid) to service_role;

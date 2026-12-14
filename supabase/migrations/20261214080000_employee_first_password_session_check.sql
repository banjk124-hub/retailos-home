-- Keep the operational-session contract strict while allowing a newly provisioned
-- employee to prove their live Auth session during the mandatory first password change.
create or replace function public.retailos_is_password_change_session_live(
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
      and active_session.created_at >= account.credential_updated_at
  );
$function$;

-- Server-side Worker RPC only; browser roles must never call it directly.
revoke all on function public.retailos_is_password_change_session_live(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.retailos_is_password_change_session_live(uuid, uuid)
  to service_role;

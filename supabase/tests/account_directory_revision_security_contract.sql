-- Read-only security contract for the account directory revision singleton.
-- The table is intentionally inaccessible to anon/authenticated clients. RLS without
-- policies is defense-in-depth; the trusted employee-account trigger is the only app path.
do $test$
declare
  v_trigger_count integer;
  v_function_oid oid;
begin
  if to_regclass('public.account_directory_revision') is null then
    raise exception 'Missing public.account_directory_revision';
  end if;

  if not (select relrowsecurity from pg_class where oid='public.account_directory_revision'::regclass) then
    raise exception 'account_directory_revision must keep RLS enabled';
  end if;

  if has_table_privilege('anon','public.account_directory_revision','SELECT')
     or has_table_privilege('anon','public.account_directory_revision','INSERT')
     or has_table_privilege('anon','public.account_directory_revision','UPDATE')
     or has_table_privilege('anon','public.account_directory_revision','DELETE')
     or has_table_privilege('authenticated','public.account_directory_revision','SELECT')
     or has_table_privilege('authenticated','public.account_directory_revision','INSERT')
     or has_table_privilege('authenticated','public.account_directory_revision','UPDATE')
     or has_table_privilege('authenticated','public.account_directory_revision','DELETE') then
    raise exception 'Client roles must not access account_directory_revision directly';
  end if;

  if not has_table_privilege('service_role','public.account_directory_revision','SELECT')
     or not has_table_privilege('service_role','public.account_directory_revision','INSERT')
     or not has_table_privilege('service_role','public.account_directory_revision','UPDATE') then
    raise exception 'Trusted service_role access contract changed unexpectedly';
  end if;

  select count(*) into v_trigger_count
  from pg_trigger
  where tgrelid='public.employee_accounts'::regclass
    and not tgisinternal
    and tgname='employee_accounts_directory_revision';
  if v_trigger_count <> 1 then
    raise exception 'Expected exactly one employee_accounts directory revision trigger';
  end if;

  v_function_oid := 'public.bump_account_directory_revision()'::regprocedure;
  if not (select prosecdef from pg_proc where oid=v_function_oid) then
    raise exception 'Directory revision trigger function must remain SECURITY DEFINER';
  end if;
  if not exists (
    select 1 from pg_proc p, unnest(coalesce(p.proconfig, array[]::text[])) config
    where p.oid=v_function_oid and config='search_path=public'
  ) then
    raise exception 'Directory revision trigger function search_path contract changed';
  end if;

  if exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='account_directory_revision'
  ) then
    raise exception 'Do not add client RLS policies to the internal revision singleton';
  end if;
end;
$test$;

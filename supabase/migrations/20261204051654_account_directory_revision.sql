-- AUTH-05B: compact server revision for the Owner account directory.
-- The trigger covers every profile INSERT/UPDATE/DELETE, including password-state
-- transitions and future lifecycle fields, without requiring each Worker route
-- to remember to bump a counter.
create table if not exists public.account_directory_revision (
  singleton boolean primary key default true check (singleton),
  revision bigint not null default 1,
  changed_at timestamptz not null default now()
);

insert into public.account_directory_revision (singleton, revision)
values (true, 1)
on conflict (singleton) do nothing;

alter table public.account_directory_revision enable row level security;
revoke all on public.account_directory_revision from anon, authenticated;
grant select on public.account_directory_revision to service_role;

create or replace function public.bump_account_directory_revision()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.account_directory_revision (singleton, revision, changed_at)
  values (true, 2, now())
  on conflict (singleton) do update
    set revision = public.account_directory_revision.revision + 1,
        changed_at = now();
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.bump_account_directory_revision() from public, anon, authenticated;

drop trigger if exists employee_accounts_directory_revision on public.employee_accounts;
create trigger employee_accounts_directory_revision
after insert or update or delete on public.employee_accounts
for each row execute function public.bump_account_directory_revision();

comment on table public.account_directory_revision is
  'Server-owned monotonic revision for conditional Owner account-directory refresh.';

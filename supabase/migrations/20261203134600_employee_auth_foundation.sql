-- RetailOS provisioned employee accounts (DEV/PROD environment-specific).
-- Auth identities are managed by Supabase Auth; this schema stores only app-level profile and audit data.

create schema if not exists private;
create schema if not exists retail;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

revoke all on schema retail from public, anon, authenticated;
grant usage on schema retail to service_role;

create table if not exists public.employee_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  employee_code text not null unique,
  display_name text not null,
  department_id text not null,
  role text not null default 'staff'
    check (role in ('owner', 'admin', 'manager', 'staff')),
  status text not null default 'active'
    check (status in ('active', 'suspended')),
  must_change_password boolean not null default true,
  created_by uuid references public.employee_accounts (user_id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint employee_accounts_code_format check (employee_code ~ '^[0-9]{4,12}$'),
  constraint employee_accounts_name_length check (char_length(btrim(display_name)) between 1 and 120),
  constraint employee_accounts_department_length check (char_length(btrim(department_id)) between 1 and 40)
);

create index if not exists employee_accounts_status_role_idx
  on public.employee_accounts (status, role);

-- Bootstrap is intentionally single-owner; subsequent administration uses owner-issued admin roles.
create unique index if not exists employee_accounts_single_owner_idx
  on public.employee_accounts ((role))
  where role = 'owner';

create index if not exists employee_accounts_department_idx
  on public.employee_accounts (department_id);

alter table public.employee_accounts enable row level security;

revoke all on table public.employee_accounts from public, anon;
revoke insert, update, delete, truncate, references, trigger
  on table public.employee_accounts from authenticated;
grant select on table public.employee_accounts to authenticated;

drop policy if exists employee_accounts_read_self on public.employee_accounts;
create policy employee_accounts_read_self
  on public.employee_accounts
  for select
  to authenticated
  using ((select auth.uid()) = user_id and status = 'active');

create table if not exists private.account_audit_log (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users (id) on delete set null,
  target_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  details jsonb not null default '{}'::jsonb
    check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now()
);

create index if not exists account_audit_log_target_created_idx
  on private.account_audit_log (target_user_id, created_at desc);

create index if not exists account_audit_log_actor_created_idx
  on private.account_audit_log (actor_user_id, created_at desc);

alter table private.account_audit_log enable row level security;
revoke all on table private.account_audit_log from public, anon, authenticated;
grant all on table private.account_audit_log to service_role;

comment on table public.employee_accounts is
  'RetailOS account profile; Auth credentials remain in Supabase Auth.';
comment on table private.account_audit_log is
  'Private audit trail for privileged RetailOS employee account lifecycle operations.';
comment on schema retail is
  'Reserved namespace for future RetailOS operational data; not exposed through the Data API by default.';

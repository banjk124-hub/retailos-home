-- AUTH-03/04 employee model: separate system authority from organizational position.
-- Existing admin/manager accounts are deliberately demoted to ordinary employees.
-- No existing Owner identity is recreated or modified beyond the new nullable profile fields.

alter table public.employee_accounts
  add column if not exists position_code text,
  add column if not exists employment_type text;

-- Remove legacy checks before transforming existing role values.
alter table public.employee_accounts
  drop constraint if exists employee_accounts_role_check,
  drop constraint if exists employee_accounts_position_code_check,
  drop constraint if exists employee_accounts_employment_type_check,
  drop constraint if exists employee_accounts_department_length;

alter table public.employee_accounts
  alter column role set default 'employee';

update public.employee_accounts
set role = case when role = 'owner' then 'owner' else 'employee' end
where role not in ('owner', 'employee');

update public.employee_accounts
set position_code = case when role = 'owner' then null else 'staff' end
where position_code is null;

alter table public.employee_accounts
  add constraint employee_accounts_role_check
    check (role in ('owner', 'employee')),
  add constraint employee_accounts_position_code_check
    check (
      (role = 'owner' and position_code is null)
      or (role = 'employee' and position_code in ('sm', 'dsm', 'tl', 'hs', 'staff'))
    ),
  add constraint employee_accounts_employment_type_check
    check (
      (position_code = 'staff' and (employment_type is null or employment_type in ('full_time', 'part_time')))
      or (position_code is distinct from 'staff' and employment_type is null)
    ),
  add constraint employee_accounts_department_length
    check (department_id in ('fmcg', 'fresh', 'softline', 'homeline', 'warehouse', 'pg'));

create index if not exists employee_accounts_position_idx
  on public.employee_accounts (position_code, employment_type);

comment on column public.employee_accounts.role is
  'System authority only: owner or employee. Organizational hierarchy is stored in position_code.';
comment on column public.employee_accounts.position_code is
  'Organizational position: sm, dsm, tl, hs or staff. Owner has no employee position.';
comment on column public.employee_accounts.employment_type is
  'Employment type for Staff only: full_time or part_time. Nullable during legacy-data transition.';

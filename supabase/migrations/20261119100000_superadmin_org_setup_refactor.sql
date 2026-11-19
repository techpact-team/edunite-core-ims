-- Migration: Super Admin-Driven Organizational Setup Refactor
-- Removes hard-coded restrictions on staff_id, department_code, and dashboard_key.
-- Adds emis_org_roles and emis_staff_department_assignments for explicit Super Admin configuration.

-- 1. Relax emis_staff constraints
-- Drop the regex restriction on staff_id so any alphanumeric ID (e.g. STF-001, D01, etc.) can be used
alter table public.emis_staff drop constraint if exists emis_staff_staff_id_check;
alter table public.emis_staff add constraint emis_staff_staff_id_check
  check (staff_id ~ '^[A-Za-z0-9_-]{2,32}$');

-- Drop the unique constraint on dashboard_key so multiple staff members can share a dashboard
alter table public.emis_staff drop constraint if exists emis_staff_dashboard_key_key;

-- Make department_code, department_name, dashboard_key, dashboard_name nullable
-- so staff can be added to the central directory BEFORE being enrolled in a department or assigned a dashboard
alter table public.emis_staff alter column department_code drop not null;
alter table public.emis_staff alter column department_name drop not null;
alter table public.emis_staff alter column dashboard_key drop not null;
alter table public.emis_staff alter column dashboard_name drop not null;

-- Add status column on emis_staff if not exists
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'emis_staff' and column_name = 'status') then
    alter table public.emis_staff add column status text not null default 'active' check (status in ('active', 'inactive', 'archived'));
  end if;
end $$;

-- 2. Ensure emis_departments allows active, inactive, and archived status
alter table public.emis_departments drop constraint if exists emis_departments_status_check;
alter table public.emis_departments add constraint emis_departments_status_check
  check (status in ('active', 'inactive', 'archived'));

-- 3. Create emis_staff_department_assignments for enrollment history and transfers
create table if not exists public.emis_staff_department_assignments (
  id uuid primary key default gen_random_uuid(),
  staff_id text not null references public.emis_staff(staff_id) on delete cascade,
  department_code text not null references public.emis_departments(code) on delete cascade,
  effective_date date not null default current_date,
  is_primary boolean not null default true,
  assigned_by text,
  created_at timestamptz not null default now()
);

create index if not exists idx_emis_staff_dept_assign_staff on public.emis_staff_department_assignments(staff_id);
create index if not exists idx_emis_staff_dept_assign_dept on public.emis_staff_department_assignments(department_code);

-- 4. Create emis_org_roles for Super Admin-defined roles per department
create table if not exists public.emis_org_roles (
  role_id uuid primary key default gen_random_uuid(),
  role_name text not null,
  description text not null default '',
  department_code text not null references public.emis_departments(code) on delete cascade,
  permitted_apps jsonb not null default '[]'::jsonb,
  allowed_actions jsonb not null default '[]'::jsonb,
  dashboard_key text,
  dashboard_name text,
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_emis_org_roles_dept on public.emis_org_roles(department_code);
create index if not exists idx_emis_org_roles_status on public.emis_org_roles(status);

-- Add org_role_id reference column to emis_staff_role_assignments if not exists
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'emis_staff_role_assignments' and column_name = 'org_role_id') then
    alter table public.emis_staff_role_assignments add column org_role_id uuid references public.emis_org_roles(role_id) on delete set null;
  end if;
end $$;

-- 5. RLS and Grants
alter table public.emis_staff_department_assignments enable row level security;
alter table public.emis_org_roles enable row level security;

-- Read policies for authenticated users
create policy emis_staff_dept_assignments_read on public.emis_staff_department_assignments
  for select to authenticated using (true);

create policy emis_org_roles_read on public.emis_org_roles
  for select to authenticated using (true);

-- Super Admin management policies
create policy emis_staff_dept_assignments_admin on public.emis_staff_department_assignments
  for all to authenticated
  using (
    exists (
      select 1 from public.emis_staff_auth_bindings b
      join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
      where b.auth_user_id = auth.uid() and b.is_active
        and (r.role_code = 'system_admin' or r.role_code = 'super_admin')
    )
  )
  with check (
    exists (
      select 1 from public.emis_staff_auth_bindings b
      join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
      where b.auth_user_id = auth.uid() and b.is_active
        and (r.role_code = 'system_admin' or r.role_code = 'super_admin')
    )
  );

create policy emis_org_roles_admin on public.emis_org_roles
  for all to authenticated
  using (
    exists (
      select 1 from public.emis_staff_auth_bindings b
      join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
      where b.auth_user_id = auth.uid() and b.is_active
        and (r.role_code = 'system_admin' or r.role_code = 'super_admin')
    )
  )
  with check (
    exists (
      select 1 from public.emis_staff_auth_bindings b
      join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
      where b.auth_user_id = auth.uid() and b.is_active
        and (r.role_code = 'system_admin' or r.role_code = 'super_admin')
    )
  );

grant select on public.emis_staff_department_assignments, public.emis_org_roles to authenticated;
grant all on public.emis_staff_department_assignments, public.emis_org_roles to service_role;
grant insert, update, delete on public.emis_staff_department_assignments, public.emis_org_roles to authenticated;

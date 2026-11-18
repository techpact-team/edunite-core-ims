-- Relax the staff_id CHECK constraint to allow any D-prefixed numeric id (D01..D99+)
-- and remove the fixed department_code whitelist so new departments can be added.
alter table public.emis_staff drop constraint if exists emis_staff_staff_id_check;
alter table public.emis_staff add constraint emis_staff_staff_id_check
  check (staff_id ~ '^D[0-9]{2,4}$');

alter table public.emis_staff drop constraint if exists emis_staff_department_code_check;
-- department_code now validated against the departments table (FK below)

-- Relax the work_items department_code whitelist the same way
alter table public.emis_work_items drop constraint if exists emis_work_items_department_code_check;
alter table public.emis_work_items add constraint emis_work_items_department_code_check
  check (department_code <> '');

-- Programme activities department_code whitelist stays (FARM_STEW/GIVE_HOPE only) — unchanged.

-- Departments table — single source of truth for department codes/names/status
create table if not exists public.emis_departments (
  code text primary key,
  name text not null unique,
  description text not null default '',
  status text not null default 'active' check (status in ('active','archived')),
  lead_staff_id text,
  effective_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Positions table — manageable job positions, separate from permissions
create table if not exists public.emis_positions (
  position_id uuid primary key default gen_random_uuid(),
  title text not null unique,
  department_code text,
  dashboard_key text,
  status text not null default 'active' check (status in ('active','retired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Seed the eight existing departments from the current roster
insert into public.emis_departments (code, name, description, status)
values
  ('ADMIN','Admin','Executive coordination, operations overview, and leadership support.','active'),
  ('FINANCE','Finance','Financial review, payment processing, advance tracking, and reconciliation.','active'),
  ('ENTERPRISE','Edunite2serve Enterprise','Enterprise operations, demand coordination, Afripads requests, and delivery.','active'),
  ('FARM_STEW','FARM STEW','Regional programme coordination, capacity building, Tier 3, and data systems.','active'),
  ('MEAL','MEAL','Monitoring, Evaluation, Accountability and Learning across all organizational results.','active'),
  ('VLC','VLC','Virtual Learning Centre: technical analysis, learner engagement, recruitment, and translation.','active'),
  ('EDUNITE','Edunite','Recruitment leadership, ICT and marketing coordination, and design work.','active'),
  ('GIVE_HOPE','GIVE-HOPE','Programme operations, community assistance, and activity tracking.','active')
on conflict (code) do nothing;

-- Seed positions from the current roster (distinct titles)
insert into public.emis_positions (title, department_code, status)
select distinct position, department_code, 'active'
from public.emis_staff
on conflict (title) do nothing;

-- FK: staff.department_code -> departments.code (allow the relationship)
alter table public.emis_staff
  drop constraint if exists emis_staff_department_code_fkey;
alter table public.emis_staff
  add constraint emis_staff_department_code_fkey
  foreign key (department_code) references public.emis_departments(code);

-- FK: departments.lead_staff_id -> staff.staff_id
alter table public.emis_departments
  drop constraint if exists emis_departments_lead_staff_id_fkey;
alter table public.emis_departments
  add constraint emis_departments_lead_staff_id_fkey
  foreign key (lead_staff_id) references public.emis_staff(staff_id);

-- Enable RLS on the new tables
alter table public.emis_departments enable row level security;
alter table public.emis_positions enable row level security;

-- Grants
grant select on public.emis_departments to authenticated;
grant select on public.emis_positions to authenticated;
grant all on public.emis_departments to service_role;
grant all on public.emis_positions to service_role;
revoke all on public.emis_departments from anon;
revoke all on public.emis_positions from anon;

-- Policies: any authenticated staff can read departments/positions (needed for selectors);
-- writes are restricted to service_role (admin functions run server-side with the admin client).
create policy emis_departments_read on public.emis_departments for select to authenticated using (true);
create policy emis_positions_read on public.emis_positions for select to authenticated using (true);

-- Add updated_at trigger helpers for the new tables
create or replace function public.emis_touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists emis_departments_touch on public.emis_departments;
create trigger emis_departments_touch before update on public.emis_departments
  for each row execute function public.emis_touch_updated_at();

drop trigger if exists emis_positions_touch on public.emis_positions;
create trigger emis_positions_touch before update on public.emis_positions
  for each row execute function public.emis_touch_updated_at();
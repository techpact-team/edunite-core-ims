create table if not exists public.emis_departments (
  code text primary key check (code ~ '^[A-Z0-9_]+$'),
  name text not null,
  description text not null default '',
  status text not null default 'active' check (status in ('active','archived')),
  lead_staff_id text references public.emis_staff(staff_id) on delete set null,
  effective_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.emis_positions (
  position_id uuid primary key default gen_random_uuid(),
  title text not null,
  department_code text references public.emis_departments(code) on delete set null,
  dashboard_key text,
  status text not null default 'active' check (status in ('active','retired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_emis_departments_status on public.emis_departments(status);
create index if not exists idx_emis_positions_dept on public.emis_positions(department_code);

-- Seed the 8 approved departments (idempotent)
insert into public.emis_departments (code, name, description, status)
select v.code, v.name, v.description, v.status
from (values
('ADMIN','Admin','Administration and executive support','active'),
('FINANCE','Finance','Finance department','active'),
('ENTERPRISE','Edunite2serve Enterprise','Enterprise and Afripads operations','active'),
('FARM_STEW','FARM STEW','FARM STEW community programmes','active'),
('MEAL','MEAL','Monitoring, evaluation, accountability and learning','active'),
('VLC','VLC','Virtual Learning Centre','active'),
('EDUNITE','Edunite','Edunite ICT, marketing, recruitment and design','active'),
('GIVE_HOPE','Give-Hope','Give-Hope programme','active')
) as v(code, name, description, status)
where not exists (select 1 from public.emis_departments d where d.code = v.code);

-- Seed positions from the roster (idempotent)
insert into public.emis_positions (title, department_code, dashboard_key, status)
select distinct s.position, s.department_code, s.dashboard_key, 'active'
from public.emis_staff s
where not exists (
  select 1 from public.emis_positions p
  where p.title = s.position
    and (p.department_code is not distinct from s.department_code)
);

-- RLS: only authenticated users may read departments/positions; only service_role writes
alter table public.emis_departments enable row level security;
alter table public.emis_positions enable row level security;

drop policy if exists emis_departments_read on public.emis_departments;
create policy emis_departments_read on public.emis_departments for select to authenticated using (true);

drop policy if exists emis_positions_read on public.emis_positions;
create policy emis_positions_read on public.emis_positions for select to authenticated using (true);

grant select on public.emis_departments, public.emis_positions to authenticated;
grant all on public.emis_departments, public.emis_positions to service_role;
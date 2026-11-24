-- ============================================================
-- EMIS Organizational Reporting Framework
-- ============================================================

create table if not exists public.emis_reporting_relationships (
  id              uuid primary key default gen_random_uuid(),
  reporter_staff_id text not null references public.emis_staff(staff_id) on delete cascade,
  recipient_staff_id text not null references public.emis_staff(staff_id) on delete cascade,
  category        text not null check (category in ('hr','operational','executive')),
  department_code text,
  is_active       boolean not null default true,
  notes           text not null default '',
  configured_by   uuid references auth.users(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (reporter_staff_id, recipient_staff_id, category)
);

create index if not exists idx_emis_rr_reporter  on public.emis_reporting_relationships(reporter_staff_id);
create index if not exists idx_emis_rr_recipient on public.emis_reporting_relationships(recipient_staff_id);
create index if not exists idx_emis_rr_category  on public.emis_reporting_relationships(category);

alter table public.emis_reporting_relationships enable row level security;

drop policy if exists "Staff read own relationships" on public.emis_reporting_relationships;
create policy "Staff read own relationships" on public.emis_reporting_relationships
  for select to authenticated
  using (
    reporter_staff_id = public.emis_current_staff_id()
    or recipient_staff_id = public.emis_current_staff_id()
    or public.emis_has_permission('system.super_admin.access')
  );

drop policy if exists "Super Admin manages relationships" on public.emis_reporting_relationships;
create policy "Super Admin manages relationships" on public.emis_reporting_relationships
  for all to authenticated
  using  (public.emis_has_permission('system.super_admin.access'))
  with check (public.emis_has_permission('system.super_admin.access'));

grant select on public.emis_reporting_relationships to authenticated;
grant all    on public.emis_reporting_relationships to service_role;

create table if not exists public.emis_operational_reports (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique,
  author_staff_id  text not null references public.emis_staff(staff_id),
  recipient_staff_id text not null references public.emis_staff(staff_id),
  department_code  text not null,
  report_category  text not null,
  period_label     text not null,
  title            text not null check (length(trim(title)) between 2 and 200),
  summary          text not null check (length(trim(summary)) between 1 and 8000),
  achievements     text not null default '',
  challenges       text not null default '',
  next_steps       text not null default '',
  status           text not null default 'draft'
                     check (status in ('draft','submitted','changes_requested','reviewed','closed')),
  feedback         text not null default '',
  reviewed_by      text references public.emis_staff(staff_id),
  reviewed_at      timestamptz,
  parent_report_id uuid references public.emis_operational_reports(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists idx_emis_opr_author    on public.emis_operational_reports(author_staff_id);
create index if not exists idx_emis_opr_recipient on public.emis_operational_reports(recipient_staff_id);
create index if not exists idx_emis_opr_dept      on public.emis_operational_reports(department_code);
create index if not exists idx_emis_opr_status    on public.emis_operational_reports(status);

alter table public.emis_operational_reports enable row level security;

drop policy if exists "Staff see own operational reports" on public.emis_operational_reports;
create policy "Staff see own operational reports" on public.emis_operational_reports
  for select to authenticated
  using (
    author_staff_id    = public.emis_current_staff_id()
    or recipient_staff_id = public.emis_current_staff_id()
    or public.emis_has_permission('system.super_admin.access')
  );

drop policy if exists "Author can insert own draft" on public.emis_operational_reports;
create policy "Author can insert own draft" on public.emis_operational_reports
  for insert to authenticated
  with check (author_staff_id = public.emis_current_staff_id());

drop policy if exists "Author updates own draft/returned" on public.emis_operational_reports;
create policy "Author updates own draft/returned" on public.emis_operational_reports
  for update to authenticated
  using (
    author_staff_id = public.emis_current_staff_id()
    and status in ('draft','changes_requested')
  );

drop policy if exists "Recipient reviews submitted" on public.emis_operational_reports;
create policy "Recipient reviews submitted" on public.emis_operational_reports
  for update to authenticated
  using (
    recipient_staff_id = public.emis_current_staff_id()
    and status = 'submitted'
  );

grant select, insert, update on public.emis_operational_reports to authenticated;
grant all on public.emis_operational_reports to service_role;

create table if not exists public.emis_executive_reports (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique,
  author_staff_id  text not null references public.emis_staff(staff_id),
  recipient_staff_id text not null references public.emis_staff(staff_id),
  department_code  text not null,
  period_label     text not null,
  title            text not null check (length(trim(title)) between 2 and 200),
  executive_summary text not null check (length(trim(executive_summary)) between 1 and 8000),
  key_achievements text not null default '',
  challenges       text not null default '',
  resource_needs   text not null default '',
  status           text not null default 'draft'
                     check (status in ('draft','submitted','changes_requested','reviewed','closed')),
  feedback         text not null default '',
  reviewed_by      text references public.emis_staff(staff_id),
  reviewed_at      timestamptz,
  source_report_ids jsonb not null default '[]',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists idx_emis_exr_author    on public.emis_executive_reports(author_staff_id);
create index if not exists idx_emis_exr_recipient on public.emis_executive_reports(recipient_staff_id);
create index if not exists idx_emis_exr_dept      on public.emis_executive_reports(department_code);
create index if not exists idx_emis_exr_status    on public.emis_executive_reports(status);

alter table public.emis_executive_reports enable row level security;

drop policy if exists "Staff see own executive reports" on public.emis_executive_reports;
create policy "Staff see own executive reports" on public.emis_executive_reports
  for select to authenticated
  using (
    author_staff_id    = public.emis_current_staff_id()
    or recipient_staff_id = public.emis_current_staff_id()
    or public.emis_has_permission('system.super_admin.access')
  );

drop policy if exists "Author inserts own draft" on public.emis_executive_reports;
create policy "Author inserts own draft" on public.emis_executive_reports
  for insert to authenticated
  with check (author_staff_id = public.emis_current_staff_id());

drop policy if exists "Author updates own draft/returned" on public.emis_executive_reports;
create policy "Author updates own draft/returned" on public.emis_executive_reports
  for update to authenticated
  using (
    author_staff_id = public.emis_current_staff_id()
    and status in ('draft','changes_requested')
  );

drop policy if exists "Recipient reviews submitted exec report" on public.emis_executive_reports;
create policy "Recipient reviews submitted exec report" on public.emis_executive_reports
  for update to authenticated
  using (
    recipient_staff_id = public.emis_current_staff_id()
    and status = 'submitted'
  );

grant select, insert, update on public.emis_executive_reports to authenticated;
grant all on public.emis_executive_reports to service_role;

create table if not exists public.emis_executive_actions (
  id               uuid primary key default gen_random_uuid(),
  executive_report_id uuid not null references public.emis_executive_reports(id) on delete cascade,
  assigned_to_staff_id text not null references public.emis_staff(staff_id),
  assigned_by_staff_id text not null references public.emis_staff(staff_id),
  description      text not null check (length(trim(description)) between 2 and 2000),
  due_at           date,
  status           text not null default 'pending'
                     check (status in ('pending','in_progress','completed','closed')),
  resolution_note  text not null default '',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists idx_emis_ea_report   on public.emis_executive_actions(executive_report_id);
create index if not exists idx_emis_ea_assignee on public.emis_executive_actions(assigned_to_staff_id);

alter table public.emis_executive_actions enable row level security;

drop policy if exists "Staff see relevant actions" on public.emis_executive_actions;
create policy "Staff see relevant actions" on public.emis_executive_actions
  for select to authenticated
  using (
    assigned_to_staff_id = public.emis_current_staff_id()
    or assigned_by_staff_id = public.emis_current_staff_id()
    or public.emis_has_permission('system.super_admin.access')
  );

drop policy if exists "Exec Lead inserts actions" on public.emis_executive_actions;
create policy "Exec Lead inserts actions" on public.emis_executive_actions
  for insert to authenticated
  with check (assigned_by_staff_id = public.emis_current_staff_id());

drop policy if exists "Assigned staff updates status" on public.emis_executive_actions;
create policy "Assigned staff updates status" on public.emis_executive_actions
  for update to authenticated
  using (
    assigned_to_staff_id = public.emis_current_staff_id()
  );

grant select, insert, update on public.emis_executive_actions to authenticated;
grant all on public.emis_executive_actions to service_role;

create table if not exists public.emis_scope_of_work (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique,
  staff_id         text not null references public.emis_staff(staff_id),
  department_code  text,
  period_label     text not null,
  title            text not null check (length(trim(title)) between 2 and 200),
  responsibilities text not null check (length(trim(responsibilities)) between 10 and 8000),
  key_activities   text not null default '',
  deliverables     text not null default '',
  reporting_period text not null default '',
  status           text not null default 'draft'
                     check (status in ('draft','submitted','returned','accepted')),
  hr_feedback      text not null default '',
  reviewed_by      text references public.emis_staff(staff_id),
  reviewed_at      timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists idx_emis_sow_staff  on public.emis_scope_of_work(staff_id);
create index if not exists idx_emis_sow_dept   on public.emis_scope_of_work(department_code);
create index if not exists idx_emis_sow_status on public.emis_scope_of_work(status);

alter table public.emis_scope_of_work enable row level security;

drop policy if exists "Staff read own SoW" on public.emis_scope_of_work;
create policy "Staff read own SoW" on public.emis_scope_of_work
  for select to authenticated
  using (
    staff_id = public.emis_current_staff_id()
    or public.emis_has_permission('system.super_admin.access')
  );

drop policy if exists "Staff inserts own SoW" on public.emis_scope_of_work;
create policy "Staff inserts own SoW" on public.emis_scope_of_work
  for insert to authenticated
  with check (staff_id = public.emis_current_staff_id());

drop policy if exists "Staff updates own draft/returned SoW" on public.emis_scope_of_work;
create policy "Staff updates own draft/returned SoW" on public.emis_scope_of_work
  for update to authenticated
  using (
    staff_id = public.emis_current_staff_id()
  );

grant select, insert, update on public.emis_scope_of_work to authenticated;
grant all on public.emis_scope_of_work to service_role;

create sequence if not exists emis_opr_seq start 1;
create sequence if not exists emis_exr_seq start 1;
create sequence if not exists emis_sow_seq start 1;
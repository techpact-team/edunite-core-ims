-- ============================================================
-- EMIS Organizational Reporting Framework
-- Implements three distinct reporting channels:
--   1. HR Administrative Reporting  (all staff → HR Lead)
--   2. Departmental / Operational Reporting (staff → dept lead)
--   3. Executive Reporting  (dept leads → Executive Lead)
--
-- Architecture rule: a user may hold multiple reporting routes
-- simultaneously. No single supervisor_id field governs all channels.
-- ============================================================

-- ----------------------------------------------------------------
-- 1. Reporting relationships table
--    Each row is one configured reporting route.
--    category: 'hr' | 'operational' | 'executive'
--    reporter_staff_id  → submitting party
--    recipient_staff_id → receiving party
-- ----------------------------------------------------------------
create table if not exists public.emis_reporting_relationships (
  id              uuid primary key default gen_random_uuid(),
  reporter_staff_id text not null references public.emis_staff(staff_id) on delete cascade,
  recipient_staff_id text not null references public.emis_staff(staff_id) on delete cascade,
  category        text not null check (category in ('hr','operational','executive')),
  department_code text,                   -- scope hint (nullable)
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

-- All authenticated staff can read their own reporting relationships
create policy "Staff read own relationships" on public.emis_reporting_relationships
  for select to authenticated
  using (
    reporter_staff_id = public.emis_current_staff_id()
    or recipient_staff_id = public.emis_current_staff_id()
    or public.emis_has_permission('system.super_admin.access')
  );

-- Only Super Admin can insert / update / delete
create policy "Super Admin manages relationships" on public.emis_reporting_relationships
  for all to authenticated
  using  (public.emis_has_permission('system.super_admin.access'))
  with check (public.emis_has_permission('system.super_admin.access'));

grant select on public.emis_reporting_relationships to authenticated;
grant all    on public.emis_reporting_relationships to service_role;

-- ----------------------------------------------------------------
-- 2. Operational reports
--    Functional Leads → Department Lead (e.g. VLC sub-leads → VLC Lead)
-- ----------------------------------------------------------------
create table if not exists public.emis_operational_reports (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique,          -- e.g. OPR-VLC-2026-0001
  author_staff_id  text not null references public.emis_staff(staff_id),
  recipient_staff_id text not null references public.emis_staff(staff_id),
  department_code  text not null,
  report_category  text not null,                -- 'Technical','Learner Engagement','ICT & Marketing', etc.
  period_label     text not null,                -- e.g. 'Week 47 – Nov 2026'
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
  parent_report_id uuid references public.emis_operational_reports(id),  -- consolidated report ref
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists idx_emis_opr_author    on public.emis_operational_reports(author_staff_id);
create index if not exists idx_emis_opr_recipient on public.emis_operational_reports(recipient_staff_id);
create index if not exists idx_emis_opr_dept      on public.emis_operational_reports(department_code);
create index if not exists idx_emis_opr_status    on public.emis_operational_reports(status);

alter table public.emis_operational_reports enable row level security;

create policy "Staff see own operational reports" on public.emis_operational_reports
  for select to authenticated
  using (
    author_staff_id    = public.emis_current_staff_id()
    or recipient_staff_id = public.emis_current_staff_id()
    or exists (
        select 1 from public.emis_reporting_relationships r
        where r.recipient_staff_id = public.emis_current_staff_id()
          and r.category = 'operational'
          and r.reporter_staff_id = public.emis_operational_reports.author_staff_id
          and r.is_active
      )
    or public.emis_has_permission('system.super_admin.access')
  );

create policy "Author can insert own draft" on public.emis_operational_reports
  for insert to authenticated
  with check (author_staff_id = public.emis_current_staff_id());

create policy "Author updates own draft/returned" on public.emis_operational_reports
  for update to authenticated
  using (
    author_staff_id = public.emis_current_staff_id()
    and status in ('draft','changes_requested')
  );

create policy "Recipient reviews submitted" on public.emis_operational_reports
  for update to authenticated
  using (
    recipient_staff_id = public.emis_current_staff_id()
    and status = 'submitted'
  );

grant select, insert, update on public.emis_operational_reports to authenticated;
grant all on public.emis_operational_reports to service_role;

-- ----------------------------------------------------------------
-- 3. Executive reports
--    Department Leads → Executive Lead (CEO)
-- ----------------------------------------------------------------
create table if not exists public.emis_executive_reports (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique,          -- e.g. EXR-VLC-2026-0001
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
  source_report_ids jsonb not null default '[]',  -- array of operational report IDs this references
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists idx_emis_exr_author    on public.emis_executive_reports(author_staff_id);
create index if not exists idx_emis_exr_recipient on public.emis_executive_reports(recipient_staff_id);
create index if not exists idx_emis_exr_dept      on public.emis_executive_reports(department_code);
create index if not exists idx_emis_exr_status    on public.emis_executive_reports(status);

alter table public.emis_executive_reports enable row level security;

create policy "Staff see own executive reports" on public.emis_executive_reports
  for select to authenticated
  using (
    author_staff_id    = public.emis_current_staff_id()
    or recipient_staff_id = public.emis_current_staff_id()
    or public.emis_has_permission('system.super_admin.access')
  );

create policy "Author inserts own draft" on public.emis_executive_reports
  for insert to authenticated
  with check (author_staff_id = public.emis_current_staff_id());

create policy "Author updates own draft/returned" on public.emis_executive_reports
  for update to authenticated
  using (
    author_staff_id = public.emis_current_staff_id()
    and status in ('draft','changes_requested')
  );

create policy "Recipient reviews submitted exec report" on public.emis_executive_reports
  for update to authenticated
  using (
    recipient_staff_id = public.emis_current_staff_id()
    and status = 'submitted'
  );

grant select, insert, update on public.emis_executive_reports to authenticated;
grant all on public.emis_executive_reports to service_role;

-- ----------------------------------------------------------------
-- 4. Executive follow-up actions
--    Actions assigned by Executive Lead after reviewing a report
-- ----------------------------------------------------------------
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

create policy "Staff see relevant actions" on public.emis_executive_actions
  for select to authenticated
  using (
    assigned_to_staff_id = public.emis_current_staff_id()
    or assigned_by_staff_id = public.emis_current_staff_id()
    or exists (
        select 1 from public.emis_executive_reports r
        where r.id = public.emis_executive_actions.executive_report_id
          and r.author_staff_id = public.emis_current_staff_id()
      )
    or public.emis_has_permission('system.super_admin.access')
  );

create policy "Exec Lead inserts actions" on public.emis_executive_actions
  for insert to authenticated
  with check (assigned_by_staff_id = public.emis_current_staff_id());

create policy "Assigned staff updates status" on public.emis_executive_actions
  for update to authenticated
  using (
    assigned_to_staff_id = public.emis_current_staff_id()
    or assigned_by_staff_id = public.emis_current_staff_id()
  );

grant select, insert, update on public.emis_executive_actions to authenticated;
grant all on public.emis_executive_actions to service_role;

-- ----------------------------------------------------------------
-- 5. Scope-of-work (SoW) submissions
--    All staff → HR Lead (via HR reporting route)
-- ----------------------------------------------------------------
create table if not exists public.emis_scope_of_work (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique,
  staff_id         text not null references public.emis_staff(staff_id),
  department_code  text,
  period_label     text not null,                -- e.g. 'Q4 2026'
  title            text not null check (length(trim(title)) between 2 and 200),
  responsibilities text not null check (length(trim(responsibilities)) between 10 and 8000),
  key_activities   text not null default '',
  deliverables     text not null default '',
  reporting_period text not null default '',     -- e.g. 'Weekly / Monthly'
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

create policy "Staff read own SoW" on public.emis_scope_of_work
  for select to authenticated
  using (
    staff_id = public.emis_current_staff_id()
    or emis_hr.allowed('hr.manage', department_code)
    or public.emis_has_permission('system.super_admin.access')
  );

create policy "Staff inserts own SoW" on public.emis_scope_of_work
  for insert to authenticated
  with check (staff_id = public.emis_current_staff_id());

create policy "Staff updates own draft/returned SoW" on public.emis_scope_of_work
  for update to authenticated
  using (
    (staff_id = public.emis_current_staff_id() and status in ('draft','returned'))
    or (emis_hr.allowed('hr.manage', department_code) and status = 'submitted')
  );

grant select, insert, update on public.emis_scope_of_work to authenticated;
grant all on public.emis_scope_of_work to service_role;

-- ----------------------------------------------------------------
-- 6. Reference number sequence for new record types
-- ----------------------------------------------------------------
create sequence if not exists emis_opr_seq start 1;
create sequence if not exists emis_exr_seq start 1;
create sequence if not exists emis_sow_seq start 1;

-- ----------------------------------------------------------------
-- 7. RPC: emis_reporting_workspace()
--    Returns everything the calling staff member needs for their
--    operational reporting context (reporter side).
-- ----------------------------------------------------------------
create or replace function public.emis_reporting_workspace()
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare
  me text := public.emis_current_staff_id();
begin
  if me is null then raise exception 'Staff account required' using errcode='42501'; end if;
  return (
    with my_dept as (select department_code from public.emis_staff where staff_id=me),
    my_routes as (
      select r.*, s.full_name as recipient_name, s.position as recipient_position,
             s.department_name as recipient_dept_name
      from public.emis_reporting_relationships r
      join public.emis_staff s on s.staff_id=r.recipient_staff_id
      where r.reporter_staff_id=me and r.is_active
    ),
    my_opr as (
      select o.*, s.full_name as recipient_name
      from public.emis_operational_reports o
      join public.emis_staff s on s.staff_id=o.recipient_staff_id
      where o.author_staff_id=me
      order by o.created_at desc limit 50
    ),
    my_exr as (
      select e.*, s.full_name as recipient_name
      from public.emis_executive_reports e
      join public.emis_staff s on s.staff_id=e.recipient_staff_id
      where e.author_staff_id=me
      order by e.created_at desc limit 50
    ),
    my_sow as (
      select * from public.emis_scope_of_work where staff_id=me
      order by created_at desc limit 20
    ),
    my_actions as (
      select a.*, r.title as report_title
      from public.emis_executive_actions a
      join public.emis_executive_reports r on r.id=a.executive_report_id
      where a.assigned_to_staff_id=me and a.status not in ('completed','closed')
      order by a.due_at asc nulls last limit 20
    )
    select jsonb_build_object(
      'staffId', me,
      'routes', coalesce((select jsonb_agg(to_jsonb(r)) from my_routes r),'[]'),
      'operationalReports', coalesce((select jsonb_agg(to_jsonb(o)) from my_opr o),'[]'),
      'executiveReports', coalesce((select jsonb_agg(to_jsonb(e)) from my_exr e),'[]'),
      'scopeOfWork', coalesce((select jsonb_agg(to_jsonb(s)) from my_sow s),'[]'),
      'assignedActions', coalesce((select jsonb_agg(to_jsonb(a)) from my_actions a),'[]')
    )
  );
end $$;

revoke all on function public.emis_reporting_workspace() from public, anon;
grant execute on function public.emis_reporting_workspace() to authenticated;

-- ----------------------------------------------------------------
-- 8. RPC: emis_lead_inbox(p_category text)
--    Returns all reports/sow items flowing INTO the calling lead
--    for the given category: 'operational' | 'hr' | 'executive'
-- ----------------------------------------------------------------
create or replace function public.emis_lead_inbox(p_category text)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare
  me text := public.emis_current_staff_id();
begin
  if me is null then raise exception 'Staff account required' using errcode='42501'; end if;
  if p_category not in ('operational','hr','executive') then
    raise exception 'Invalid category' using errcode='22023';
  end if;
  return (
    with reporters as (
      select r.reporter_staff_id, s.full_name, s.position, s.department_code, s.department_name
      from public.emis_reporting_relationships r
      join public.emis_staff s on s.staff_id=r.reporter_staff_id
      where r.recipient_staff_id=me and r.category=p_category and r.is_active
    ),
    opr as (
      select o.*, s.full_name as author_name, s.position as author_position,
             s.department_name as author_dept_name
      from public.emis_operational_reports o
      join public.emis_staff s on s.staff_id=o.author_staff_id
      where o.recipient_staff_id=me and p_category='operational'
      order by o.created_at desc limit 100
    ),
    sow_items as (
      select w.*, s.full_name as author_name, s.position as author_position,
             s.department_name as author_dept_name
      from public.emis_scope_of_work w
      join public.emis_staff s on s.staff_id=w.staff_id
      where w.staff_id in (select reporter_staff_id from reporters) and p_category='hr'
      order by w.created_at desc limit 100
    ),
    exr as (
      select e.*, s.full_name as author_name, s.position as author_position,
             s.department_name as author_dept_name
      from public.emis_executive_reports e
      join public.emis_staff s on s.staff_id=e.author_staff_id
      where e.recipient_staff_id=me and p_category='executive'
      order by e.created_at desc limit 100
    ),
    exec_actions as (
      select a.*, r.title as report_title, s.full_name as assignee_name
      from public.emis_executive_actions a
      join public.emis_executive_reports r on r.id=a.executive_report_id
      join public.emis_staff s on s.staff_id=a.assigned_to_staff_id
      where a.assigned_by_staff_id=me and p_category='executive'
      order by a.created_at desc limit 100
    )
    select jsonb_build_object(
      'leadId', me,
      'category', p_category,
      'reporters', coalesce((select jsonb_agg(to_jsonb(r)) from reporters r),'[]'),
      'operationalReports', coalesce((select jsonb_agg(to_jsonb(o)) from opr o),'[]'),
      'scopeOfWork', coalesce((select jsonb_agg(to_jsonb(w)) from sow_items w),'[]'),
      'executiveReports', coalesce((select jsonb_agg(to_jsonb(e)) from exr e),'[]'),
      'executiveActions', coalesce((select jsonb_agg(to_jsonb(a)) from exec_actions a),'[]')
    )
  );
end $$;

revoke all on function public.emis_lead_inbox(text) from public, anon;
grant execute on function public.emis_lead_inbox(text) to authenticated;

-- ----------------------------------------------------------------
-- 9. RPC: emis_reporting_save(p_action text, p_data jsonb)
--    Unified write endpoint for all reporting framework mutations.
-- ----------------------------------------------------------------
create or replace function public.emis_reporting_save(p_action text, p_data jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
  me         text := public.emis_current_staff_id();
  rec_opr    public.emis_operational_reports;
  rec_exr    public.emis_executive_reports;
  rec_sow    public.emis_scope_of_work;
  new_ref    text;
  new_id     uuid;
begin
  if me is null then raise exception 'Staff account required' using errcode='42501'; end if;

  case p_action

  -- ---- Scope of Work ----
  when 'sow.draft','sow.submit' then
    new_ref := 'SOW-' || upper(coalesce(p_data->>'department_code','ORG')) || '-'
               || to_char(now(),'YYYY') || '-' || lpad(nextval('emis_sow_seq')::text,4,'0');
    insert into public.emis_scope_of_work
      (reference, staff_id, department_code, period_label, title, responsibilities,
       key_activities, deliverables, reporting_period, status)
    values
      (new_ref, me, p_data->>'department_code', p_data->>'period_label',
       trim(p_data->>'title'), trim(p_data->>'responsibilities'),
       coalesce(p_data->>'key_activities',''), coalesce(p_data->>'deliverables',''),
       coalesce(p_data->>'reporting_period',''),
       case when p_action='sow.submit' then 'submitted' else 'draft' end)
    returning id into new_id;
    return jsonb_build_object('id', new_id, 'reference', new_ref);

  when 'sow.resubmit' then
    update public.emis_scope_of_work
    set title=trim(p_data->>'title'),
        responsibilities=trim(p_data->>'responsibilities'),
        key_activities=coalesce(p_data->>'key_activities',''),
        deliverables=coalesce(p_data->>'deliverables',''),
        reporting_period=coalesce(p_data->>'reporting_period',''),
        status='submitted', hr_feedback='', reviewed_by=null, reviewed_at=null,
        updated_at=now()
    where id=(p_data->>'id')::uuid and staff_id=me and status='returned';
    return jsonb_build_object('ok', true);

  when 'sow.review.accept','sow.review.return' then
    select * into strict rec_sow from public.emis_scope_of_work
    where id=(p_data->>'id')::uuid and status='submitted' for update;
    -- Caller must be HR manager for that department
    if not emis_hr.allowed('hr.manage', coalesce(rec_sow.department_code,'')) then
      raise exception 'HR management authority required' using errcode='42501';
    end if;
    if p_action='sow.review.return' and coalesce(length(trim(p_data->>'feedback')),0) = 0 then
      raise exception 'Provide feedback before returning';
    end if;
    update public.emis_scope_of_work
    set status = case when p_action='sow.review.accept' then 'accepted' else 'returned' end,
        hr_feedback = coalesce(p_data->>'feedback',''),
        reviewed_by = me, reviewed_at = now(), updated_at = now()
    where id = rec_sow.id;
    insert into public.emis_notifications(recipient_staff_id, notification_type, message)
    values(rec_sow.staff_id, 'hr_sow',
      case when p_action='sow.review.accept' then 'Your Scope of Work has been accepted.'
           else 'Your Scope of Work was returned with feedback. Please revise and resubmit.' end);
    return jsonb_build_object('ok', true);

  -- ---- Operational Reports ----
  when 'opr.draft','opr.submit' then
    -- Verify reporter has an operational route to recipient
    if not exists(
      select 1 from public.emis_reporting_relationships
      where reporter_staff_id=me
        and recipient_staff_id=(p_data->>'recipient_staff_id')
        and category='operational' and is_active
    ) then
      raise exception 'No configured operational reporting route to this recipient' using errcode='42501';
    end if;
    new_ref := 'OPR-' || upper(coalesce(p_data->>'department_code','ORG')) || '-'
               || to_char(now(),'YYYY') || '-' || lpad(nextval('emis_opr_seq')::text,4,'0');
    insert into public.emis_operational_reports
      (reference, author_staff_id, recipient_staff_id, department_code, report_category,
       period_label, title, summary, achievements, challenges, next_steps, status)
    values
      (new_ref, me, p_data->>'recipient_staff_id', p_data->>'department_code',
       coalesce(p_data->>'report_category','General'),
       p_data->>'period_label', trim(p_data->>'title'), trim(p_data->>'summary'),
       coalesce(p_data->>'achievements',''), coalesce(p_data->>'challenges',''),
       coalesce(p_data->>'next_steps',''),
       case when p_action='opr.submit' then 'submitted' else 'draft' end)
    returning id into new_id;
    if p_action='opr.submit' then
      insert into public.emis_notifications(recipient_staff_id, notification_type, message)
      values(p_data->>'recipient_staff_id', 'operational_report',
             'A new operational report has been submitted for your review: ' || new_ref);
    end if;
    return jsonb_build_object('id', new_id, 'reference', new_ref);

  when 'opr.resubmit' then
    select * into strict rec_opr from public.emis_operational_reports
    where id=(p_data->>'id')::uuid and author_staff_id=me and status='changes_requested' for update;
    update public.emis_operational_reports
    set title=trim(p_data->>'title'), summary=trim(p_data->>'summary'),
        achievements=coalesce(p_data->>'achievements',''),
        challenges=coalesce(p_data->>'challenges',''),
        next_steps=coalesce(p_data->>'next_steps',''),
        status='submitted', feedback='', reviewed_by=null, reviewed_at=null, updated_at=now()
    where id=rec_opr.id;
    insert into public.emis_notifications(recipient_staff_id, notification_type, message)
    values(rec_opr.recipient_staff_id,'operational_report',
           'Report ' || rec_opr.reference || ' has been resubmitted.');
    return jsonb_build_object('ok', true);

  when 'opr.review.accept','opr.review.return' then
    select * into strict rec_opr from public.emis_operational_reports
    where id=(p_data->>'id')::uuid and recipient_staff_id=me and status='submitted' for update;
    if p_action='opr.review.return' and coalesce(length(trim(p_data->>'feedback')),0)=0 then
      raise exception 'Provide feedback before returning the report';
    end if;
    update public.emis_operational_reports
    set status = case when p_action='opr.review.accept' then 'reviewed' else 'changes_requested' end,
        feedback = coalesce(p_data->>'feedback',''),
        reviewed_by=me, reviewed_at=now(), updated_at=now()
    where id=rec_opr.id;
    insert into public.emis_notifications(recipient_staff_id, notification_type, message)
    values(rec_opr.author_staff_id,'operational_report',
      case when p_action='opr.review.accept'
           then 'Your report ' || rec_opr.reference || ' has been reviewed and accepted.'
           else 'Your report ' || rec_opr.reference || ' has been returned with feedback.' end);
    return jsonb_build_object('ok', true);

  -- ---- Executive Reports ----
  when 'exr.draft','exr.submit' then
    if not exists(
      select 1 from public.emis_reporting_relationships
      where reporter_staff_id=me
        and recipient_staff_id=(p_data->>'recipient_staff_id')
        and category='executive' and is_active
    ) then
      raise exception 'No configured executive reporting route to this recipient' using errcode='42501';
    end if;
    new_ref := 'EXR-' || upper(coalesce(p_data->>'department_code','ORG')) || '-'
               || to_char(now(),'YYYY') || '-' || lpad(nextval('emis_exr_seq')::text,4,'0');
    insert into public.emis_executive_reports
      (reference, author_staff_id, recipient_staff_id, department_code, period_label,
       title, executive_summary, key_achievements, challenges, resource_needs,
       source_report_ids, status)
    values
      (new_ref, me, p_data->>'recipient_staff_id', p_data->>'department_code',
       p_data->>'period_label', trim(p_data->>'title'), trim(p_data->>'executive_summary'),
       coalesce(p_data->>'key_achievements',''), coalesce(p_data->>'challenges',''),
       coalesce(p_data->>'resource_needs',''),
       coalesce(p_data->'source_report_ids','[]'),
       case when p_action='exr.submit' then 'submitted' else 'draft' end)
    returning id into new_id;
    if p_action='exr.submit' then
      insert into public.emis_notifications(recipient_staff_id, notification_type, message)
      values(p_data->>'recipient_staff_id','executive_report',
             'A departmental report awaits your review: ' || new_ref);
    end if;
    return jsonb_build_object('id', new_id, 'reference', new_ref);

  when 'exr.resubmit' then
    select * into strict rec_exr from public.emis_executive_reports
    where id=(p_data->>'id')::uuid and author_staff_id=me and status='changes_requested' for update;
    update public.emis_executive_reports
    set title=trim(p_data->>'title'),
        executive_summary=trim(p_data->>'executive_summary'),
        key_achievements=coalesce(p_data->>'key_achievements',''),
        challenges=coalesce(p_data->>'challenges',''),
        resource_needs=coalesce(p_data->>'resource_needs',''),
        status='submitted', feedback='', reviewed_by=null, reviewed_at=null, updated_at=now()
    where id=rec_exr.id;
    insert into public.emis_notifications(recipient_staff_id, notification_type, message)
    values(rec_exr.recipient_staff_id,'executive_report',
           'Executive report ' || rec_exr.reference || ' resubmitted.');
    return jsonb_build_object('ok', true);

  when 'exr.review.accept','exr.review.return' then
    select * into strict rec_exr from public.emis_executive_reports
    where id=(p_data->>'id')::uuid and recipient_staff_id=me and status='submitted' for update;
    if p_action='exr.review.return' and coalesce(length(trim(p_data->>'feedback')),0)=0 then
      raise exception 'Provide feedback before returning the report';
    end if;
    update public.emis_executive_reports
    set status = case when p_action='exr.review.accept' then 'reviewed' else 'changes_requested' end,
        feedback = coalesce(p_data->>'feedback',''),
        reviewed_by=me, reviewed_at=now(), updated_at=now()
    where id=rec_exr.id;
    insert into public.emis_notifications(recipient_staff_id, notification_type, message)
    values(rec_exr.author_staff_id,'executive_report',
      case when p_action='exr.review.accept'
           then 'Your report ' || rec_exr.reference || ' has been reviewed.'
           else 'Your report ' || rec_exr.reference || ' was returned. Please revise.' end);
    return jsonb_build_object('ok', true);

  -- ---- Executive Actions ----
  when 'action.assign' then
    select * into strict rec_exr from public.emis_executive_reports
    where id=(p_data->>'executive_report_id')::uuid and recipient_staff_id=me;
    insert into public.emis_executive_actions
      (executive_report_id, assigned_to_staff_id, assigned_by_staff_id, description, due_at)
    values
      (rec_exr.id, p_data->>'assigned_to_staff_id', me,
       trim(p_data->>'description'), nullif(p_data->>'due_at','')::date)
    returning id into new_id;
    insert into public.emis_notifications(recipient_staff_id, notification_type, message)
    values(p_data->>'assigned_to_staff_id','executive_action',
           'A new follow-up action has been assigned to you from report ' || rec_exr.reference);
    return jsonb_build_object('id', new_id);

  when 'action.update' then
    update public.emis_executive_actions
    set status=p_data->>'status',
        resolution_note=coalesce(p_data->>'resolution_note',''),
        updated_at=now()
    where id=(p_data->>'id')::uuid
      and assigned_to_staff_id=me
      and status not in ('completed','closed');
    return jsonb_build_object('ok', true);

  -- ---- Reporting Relationship Admin (Super Admin only) ----
  when 'relationship.add' then
    if not public.emis_has_permission('system.super_admin.access') then
      raise exception 'Super Admin access required' using errcode='42501';
    end if;
    insert into public.emis_reporting_relationships
      (reporter_staff_id, recipient_staff_id, category, department_code, notes, configured_by)
    values
      (p_data->>'reporter_staff_id', p_data->>'recipient_staff_id',
       p_data->>'category', p_data->>'department_code',
       coalesce(p_data->>'notes',''), auth.uid())
    on conflict (reporter_staff_id, recipient_staff_id, category)
    do update set is_active=true, notes=coalesce(p_data->>'notes',''),
                  department_code=p_data->>'department_code', configured_by=auth.uid(),
                  updated_at=now();
    return jsonb_build_object('ok', true);

  when 'relationship.remove' then
    if not public.emis_has_permission('system.super_admin.access') then
      raise exception 'Super Admin access required' using errcode='42501';
    end if;
    update public.emis_reporting_relationships
    set is_active=false, updated_at=now()
    where id=(p_data->>'id')::uuid;
    return jsonb_build_object('ok', true);

  else
    raise exception 'Unknown action: %', p_action using errcode='22023';
  end case;
end $$;

revoke all on function public.emis_reporting_save(text, jsonb) from public, anon;
grant execute on function public.emis_reporting_save(text, jsonb) to authenticated;

-- ----------------------------------------------------------------
-- 10. Super Admin: list all reporting relationships
-- ----------------------------------------------------------------
create or replace function public.emis_admin_reporting_relationships()
returns jsonb language plpgsql stable security definer set search_path=''
as $$
begin
  if not public.emis_has_permission('system.super_admin.access') then
    raise exception 'Super Admin access required' using errcode='42501';
  end if;
  return (
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'id', r.id, 'category', r.category, 'is_active', r.is_active,
        'department_code', r.department_code, 'notes', r.notes,
        'reporter', jsonb_build_object('staff_id',rep.staff_id,'name',rep.full_name,'position',rep.position,'dept',rep.department_name),
        'recipient', jsonb_build_object('staff_id',rec.staff_id,'name',rec.full_name,'position',rec.position,'dept',rec.department_name),
        'created_at', r.created_at
      ) order by r.category, rep.full_name
    ),'[]')
    from public.emis_reporting_relationships r
    join public.emis_staff rep on rep.staff_id=r.reporter_staff_id
    join public.emis_staff rec on rec.staff_id=r.recipient_staff_id
  );
end $$;

revoke all on function public.emis_admin_reporting_relationships() from public, anon;
grant execute on function public.emis_admin_reporting_relationships() to authenticated;

-- ----------------------------------------------------------------
-- 11. permission: reporting.admin — required to view all reporting
--     relationships in Super Admin panel
-- ----------------------------------------------------------------
insert into public.emis_access_grants (staff_id, permission, scope_type, scope_id, granted_by)
select s.staff_id, 'reporting.admin', 'organization', '', null
from public.emis_staff s
where s.staff_id in (
  select b.staff_id from public.emis_staff_auth_bindings b
  join auth.users u on u.id=b.auth_user_id
  -- Superadmin binding is set via bootstrap; this insert is idempotent
)
on conflict do nothing;

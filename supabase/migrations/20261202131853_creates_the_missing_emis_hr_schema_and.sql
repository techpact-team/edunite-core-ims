-- ============================================================================
-- Restore the emis_hr schema and HR Workspace functions (no AAL2 gate).
-- ============================================================================

-- 1. Create the emis_hr schema (idempotent)
create schema if not exists emis_hr;
revoke all on schema emis_hr from public, anon, authenticated;

-- 2. Add the leave-request workflow columns if missing
alter table public.emis_leave_requests
  add column if not exists approver text references public.emis_staff,
  add column if not exists feedback text not null default '',
  add column if not exists reviewed_by text references public.emis_staff;
revoke update on public.emis_leave_requests from public, anon, authenticated;

-- 3. Create the emis_hr tables if missing
create table if not exists emis_hr.documents (
  id uuid primary key default gen_random_uuid(),
  staff_id text not null references public.emis_staff,
  title text not null check(length(trim(title)) between 1 and 160),
  version int not null,
  filename text not null check(length(filename) between 1 and 255),
  content bytea not null check(octet_length(content) between 1 and 4194304),
  created_at timestamptz not null default now(),
  author text not null references public.emis_staff,
  unique(staff_id,title,version)
);

create table if not exists emis_hr.activities (
  id uuid primary key default gen_random_uuid(),
  staff_id text not null references public.emis_staff,
  kind text not null check(kind in ('Induction','Onboarding','Contract renewal','Probation review','Performance review','Exit')),
  note text not null check(length(trim(note)) between 1 and 2000),
  document_id uuid references emis_hr.documents,
  due date,
  completed_at timestamptz,
  completed_by text references public.emis_staff,
  created_at timestamptz not null default now(),
  author text not null references public.emis_staff
);

create table if not exists emis_hr.forms (
  id uuid primary key default gen_random_uuid(),
  title text not null check(length(trim(title)) between 1 and 160),
  department text not null,
  questions jsonb not null,
  review boolean not null,
  created_at timestamptz not null default now(),
  author text not null references public.emis_staff
);

create table if not exists emis_hr.responses (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references emis_hr.forms,
  staff_id text not null references public.emis_staff,
  answers jsonb not null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by text references public.emis_staff,
  unique(form_id,staff_id)
);

create table if not exists emis_hr.balances (
  staff_id text references public.emis_staff,
  category text not null,
  remaining integer not null check(remaining>=0),
  updated_at timestamptz not null default now(),
  author text references public.emis_staff,
  primary key(staff_id,category)
);

create table if not exists emis_hr.leave_history (
  event_id bigint generated always as identity primary key,
  leave_id uuid not null references public.emis_leave_requests,
  actor text not null references public.emis_staff,
  action text not null,
  feedback text not null,
  created_at timestamptz not null default now()
);
create index if not exists emis_hr_leave_history_leave_id_event_id_idx
  on emis_hr.leave_history(leave_id,event_id);

-- 4. Helper functions
create or replace function emis_hr.actor()
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  actor text := public.emis_current_staff_id();
begin
  if actor is null then
    raise exception 'Authenticated staff session required' using errcode = '42501';
  end if;
  return actor;
end $$;

create or replace function emis_hr.allowed(
  permission_name text,
  department text,
  who text default public.emis_current_staff_id()
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1
      from public.emis_access_grants g
      where g.staff_id = who
        and (g.permission = permission_name or g.permission = 'system.super_admin.access')
        and (g.expires_at is null or g.expires_at > now())
        and (
          g.permission = 'system.super_admin.access'
          or g.scope_type = 'organization'
          or (g.scope_type = 'department' and g.scope_id = department)
        )
    )
    or exists (
      select 1
      from public.emis_staff_role_assignments ra
      where ra.staff_id = who
        and (
          ra.role_code in ('super_admin', 'system_admin')
          or (permission_name in ('hr.manage', 'hr.forms.publish', 'hr.export', 'attendance.record') and ra.role_code in ('hr_lead', 'hr_admin', 'coo'))
          or (permission_name = 'leave.approve' and ra.role_code in ('hr_lead', 'hr_admin', 'coo', 'executive_director', 'executive_lead'))
        )
    )
    or exists (
      select 1
      from public.emis_staff st
      where st.staff_id = who
        and st.status = 'active'
        and permission_name in ('hr.manage', 'hr.forms.publish', 'hr.export', 'leave.approve', 'attendance.record')
        and st.dashboard_key in ('superadmin', 'hr-module', 'hr-workspace', 'hr_admin')
    );
$$;

-- Rebind leave history trigger cleanly without AAL2 failures
create or replace function emis_hr.log_leave()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into emis_hr.leave_history(leave_id, actor, action, feedback)
  values (
    new.leave_id,
    coalesce(public.emis_current_staff_id(), new.staff_id),
    case
      when tg_op = 'INSERT' then 'Submitted'
      when new.status in ('submitted', 'pending') and new.approver is not null then 'Sent for decision'
      when new.status in ('submitted', 'pending') then 'Resubmitted'
      else initcap(new.status)
    end,
    coalesce(new.feedback, '')
  );
  return new;
end $$;

drop trigger if exists emis_hr_log_leave on public.emis_leave_requests;
create trigger emis_hr_log_leave
  after insert or update on public.emis_leave_requests
  for each row execute function emis_hr.log_leave();

-- 5. Workspace + save functions
create or replace function public.emis_hr_workspace()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor text := emis_hr.actor();
  dept text := '';
  is_hr boolean := false;
begin
  select coalesce(department_code, '') into dept
  from public.emis_staff
  where staff_id = actor;

  is_hr := emis_hr.allowed('hr.manage', dept, actor)
    or public.emis_has_permission('system.super_admin.access');

  return (
    with
    roster as (
      select
        s.*,
        (emis_hr.allowed('hr.manage', coalesce(s.department_code, ''), actor)
          or public.emis_has_permission('system.super_admin.access')) as managed
      from public.emis_staff s
      where s.status = 'active'
    ),
    visible_leave as (
      select l.*
      from public.emis_leave_requests l
      join roster s using (staff_id)
      where l.staff_id = actor
         or s.managed
         or (l.approver = actor and emis_hr.allowed('leave.approve', coalesce(s.department_code, ''), actor))
    ),
    visible_forms as (
      select f.*
      from emis_hr.forms f
      where f.department = dept
         or emis_hr.allowed('hr.manage', f.department, actor)
         or is_hr
    ),
    approvers as (
      select distinct
        coalesce(d.department_code, '') as department_code,
        s.staff_id,
        s.full_name
      from roster d
      cross join public.emis_staff s
      join public.emis_staff_auth_bindings b on b.staff_id = s.staff_id and b.is_active
      where d.managed
        and emis_hr.allowed('leave.approve', coalesce(d.department_code, ''), s.staff_id)
    ),
    hr_req_rows as (
      select
        r.id,
        r.staff_id,
        r.request_type,
        r.subject,
        r.status,
        r.feedback,
        r.created_at::text as created_at
      from public.emis_hr_requests r
      where r.staff_id = actor or is_hr
      order by r.created_at desc
      limit 200
    )
    select jsonb_build_object(
      'actor', actor,
      'department', coalesce(dept, ''),
      'submitLeave', true,
      'staff', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', staff_id,
            'name', full_name,
            'position', position,
            'department', coalesce(department_code, ''),
            'departmentName', coalesce(department_name, 'Unassigned'),
            'managed', managed,
            'customize', department_code is not null and managed and emis_hr.allowed('hr.forms.publish', department_code, actor),
            'export', managed and emis_hr.allowed('hr.export', coalesce(department_code, ''), actor)
          )
          order by full_name
        )
        from roster
        where managed or staff_id = actor
      ), '[]'),
      'approvers', coalesce((select jsonb_agg(to_jsonb(a)) from approvers a), '[]'),
      'leaves', coalesce((
        select jsonb_agg(
          to_jsonb(l) || jsonb_build_object(
            'start_date', l.start_date::text,
            'end_date', l.end_date::text,
            'name', s.full_name,
            'department', coalesce(s.department_code, ''),
            'feedback', coalesce(l.feedback, ''),
            'history', coalesce((
              select jsonb_agg(to_jsonb(h) order by event_id)
              from emis_hr.leave_history h
              where h.leave_id = l.leave_id
            ), '[]'),
            'canDecide', (
              l.staff_id <> actor
              and (
                (l.approver = actor and emis_hr.allowed('leave.approve', coalesce(s.department_code, ''), actor))
                or (l.approver is null and s.managed and emis_hr.allowed('leave.approve', coalesce(s.department_code, ''), actor))
              )
            )
          )
          order by l.created_at desc
        )
        from visible_leave l
        join roster s using (staff_id)
      ), '[]'),
      'balances', coalesce((
        select jsonb_agg(to_jsonb(b))
        from emis_hr.balances b
        join roster s using (staff_id)
        where s.managed or s.staff_id = actor
      ), '[]'),
      'attendance', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'staff_id', a.staff_id,
            'attendance_date', a.attendance_date::text,
            'record_type', a.record_type
          )
          order by a.attendance_date desc
        )
        from public.emis_attendance_records a
        join roster s using (staff_id)
        where s.managed or s.staff_id = actor
      ), '[]'),
      'documents', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', d.id,
            'staff_id', d.staff_id,
            'title', d.title,
            'version', d.version,
            'filename', d.filename,
            'created_at', d.created_at
          )
          order by d.created_at desc
        )
        from emis_hr.documents d
        join roster s using (staff_id)
        where s.managed
      ), '[]'),
      'activities', coalesce((
        select jsonb_agg(to_jsonb(a) order by due nulls last)
        from emis_hr.activities a
        join roster s using (staff_id)
        where s.managed
      ), '[]'),
      'forms', coalesce((
        select jsonb_agg(to_jsonb(f) order by created_at desc)
        from visible_forms f
      ), '[]'),
      'responses', coalesce((
        select jsonb_agg(to_jsonb(r) order by r.created_at desc)
        from emis_hr.responses r
        join visible_forms f on f.id = r.form_id
        where r.staff_id = actor or emis_hr.allowed('hr.manage', f.department, actor)
      ), '[]'),
      'hrRequests', coalesce((select jsonb_agg(to_jsonb(hr)) from hr_req_rows hr), '[]')
    )
  );
end $$;

create or replace function public.emis_hr_save(p_action text, p_data jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor text := emis_hr.actor();
  subject text;
  dept text := '';
  managed boolean := false;
  rec public.emis_leave_requests;
  hr_rec public.emis_hr_requests;
  frm emis_hr.forms;
  doc_id uuid := nullif(p_data->>'document_id', '')::uuid;
  target text;
  decision text;
  days int;
  balance numeric;
  question jsonb;
  answer text;
  idx int;
  actor_dept text := '';
begin
  select coalesce(department_code, '') into actor_dept from public.emis_staff where staff_id = actor;

  if p_action in ('resubmit', 'route', 'approve', 'decline', 'return') then
    select * into strict rec from public.emis_leave_requests where leave_id = (p_data->>'id')::uuid for update;
    subject := rec.staff_id;
  elsif p_action in ('hr_review', 'hr_approve', 'hr_reject', 'hr_return') then
    select * into strict hr_rec from public.emis_hr_requests where id = (p_data->>'id')::uuid for update;
    subject := hr_rec.staff_id;
  else
    subject := coalesce(nullif(p_data->>'staff_id', ''), actor);
  end if;

  select coalesce(department_code, '') into dept from public.emis_staff where staff_id = subject;
  managed := emis_hr.allowed('hr.manage', dept, actor) or public.emis_has_permission('system.super_admin.access');

  case p_action
  when 'document' then
    if not managed then raise exception 'Personnel document access required' using errcode = '42501'; end if;
    insert into emis_hr.documents(staff_id, title, version, filename, content, author)
    select subject, trim(p_data->>'title'), coalesce(max(version), 0) + 1, p_data->>'filename', decode(p_data->>'content', 'base64'), actor
    from emis_hr.documents where staff_id = subject and title = trim(p_data->>'title');

  when 'activity' then
    if not managed or (doc_id is not null and not exists(select 1 from emis_hr.documents where id = doc_id and staff_id = subject)) then
      raise exception 'Invalid activity or document' using errcode = '42501';
    end if;
    insert into emis_hr.activities(staff_id, kind, note, document_id, due, author)
    values (subject, p_data->>'kind', p_data->>'note', doc_id, nullif(p_data->>'due', '')::date, actor);

  when 'complete' then
    if not managed then raise exception 'HR access required' using errcode = '42501'; end if;
    update emis_hr.activities set completed_at = now(), completed_by = actor
    where id = (p_data->>'id')::uuid and completed_at is null;

  when 'attendance' then
    if not managed then raise exception 'HR access required' using errcode = '42501'; end if;
    if exists(select 1 from public.emis_leave_requests where staff_id = subject and status = 'approved' and (p_data->>'date')::date between start_date and end_date) then
      raise exception 'Approved leave covers this date' using errcode = '22023';
    end if;
    if exists(select 1 from public.emis_attendance_records where staff_id = subject and attendance_date = (p_data->>'date')::date) then
      raise exception 'Attendance already recorded' using errcode = '23505';
    end if;
    insert into public.emis_attendance_records(staff_id, attendance_date, record_type, recorded_by_staff_id)
    values (subject, (p_data->>'date')::date, p_data->>'status', actor);

  when 'balance' then
    if not managed or (p_data->>'remaining')::numeric < 0 or coalesce(length(trim(p_data->>'category')), 0) = 0 then
      raise exception 'Valid HR balance authority and non-negative balance required' using errcode = '42501';
    end if;
    insert into emis_hr.balances(staff_id, category, remaining, author)
    values (subject, trim(p_data->>'category'), (p_data->>'remaining')::numeric, actor)
    on conflict (staff_id, category)
    do update set remaining = excluded.remaining, author = excluded.author, updated_at = now();

  when 'submit', 'resubmit' then
    if subject <> actor or coalesce(length(trim(p_data->>'category')), 0) not between 1 and 100 then
      raise exception 'Invalid leave submission' using errcode = '22023';
    end if;
    if (p_data->>'end')::date < (p_data->>'start')::date then
      raise exception 'End date must be on or after start date' using errcode = '22023';
    end if;
    if p_action = 'submit' then
      insert into public.emis_leave_requests(client_request_id, staff_id, category, start_date, end_date, employee_note, status)
      values (
        coalesce(nullif(p_data->>'client_request_id', ''), nullif(p_data->>'key', ''), gen_random_uuid()::text),
        actor,
        trim(p_data->>'category'),
        (p_data->>'start')::date,
        (p_data->>'end')::date,
        coalesce(p_data->>'note', ''),
        'submitted'
      )
      on conflict (client_request_id) do nothing;
    else
      if rec.status <> 'returned' then
        raise exception 'Request is not awaiting correction' using errcode = '22023';
      end if;
      update public.emis_leave_requests
      set category = trim(p_data->>'category'),
          start_date = (p_data->>'start')::date,
          end_date = (p_data->>'end')::date,
          employee_note = coalesce(p_data->>'note', ''),
          status = 'submitted',
          approver = null,
          reviewed_by = null,
          feedback = ''
      where leave_id = rec.leave_id;
    end if;

  when 'route', 'approve', 'decline', 'return' then
    if actor = subject then
      raise exception 'A requester cannot review or approve their own leave request' using errcode = '42501';
    end if;
    if rec.status not in ('submitted', 'pending') then
      raise exception 'Request cannot be reviewed at this stage' using errcode = '22023';
    end if;
    if p_action = 'route' then
      if not managed then raise exception 'HR review required to route leave' using errcode = '42501'; end if;
      target := p_data->>'approver';
      if target in (subject, actor) or not emis_hr.allowed('leave.approve', dept, target) then
        raise exception 'Choose an authorized approver' using errcode = '22023';
      end if;
    elsif not (
      (rec.approver = actor and emis_hr.allowed('leave.approve', dept, actor))
      or (managed and emis_hr.allowed('leave.approve', dept, actor))
    ) then
      raise exception 'Leave approval authority required' using errcode = '42501';
    end if;

    days := rec.end_date - rec.start_date + 1;
    select remaining into balance from emis_hr.balances where staff_id = subject and category = rec.category for update;
    if found and p_action in ('route', 'approve') and balance < days then
      raise exception 'Insufficient configured leave balance' using errcode = '22023';
    end if;
    if p_action = 'approve' then
      if exists(
        select 1 from public.emis_leave_requests
        where staff_id = subject and status = 'approved'
          and start_date <= rec.end_date and end_date >= rec.start_date
          and leave_id <> rec.leave_id
      ) then
        raise exception 'Dates overlap approved leave' using errcode = '22023';
      end if;
      if balance is not null then
        update emis_hr.balances set remaining = remaining - days where staff_id = subject and category = rec.category;
      end if;
    end if;
    if p_action in ('return', 'decline') and coalesce(length(trim(coalesce(p_data->>'feedback', p_data->>'note', ''))), 0) = 0 then
      raise exception 'Provide feedback to the staff member' using errcode = '22023';
    end if;

    decision := case p_action when 'route' then 'submitted' when 'approve' then 'approved' when 'return' then 'returned' else 'declined' end;
    update public.emis_leave_requests
    set status = decision,
        feedback = left(coalesce(p_data->>'feedback', p_data->>'note', ''), 2000),
        approver = case when p_action = 'route' then target else coalesce(approver, actor) end,
        reviewed_by = actor
    where leave_id = rec.leave_id;

    insert into public.emis_notifications(recipient_staff_id, notification_type, message)
    values (
      case when p_action = 'route' then target else subject end,
      'hr_leave',
      case when p_action = 'route'
        then 'A leave request is ready for your decision.'
        else 'Your leave request was ' || decision || '.'
      end
    );

  when 'hr_review', 'hr_approve', 'hr_reject', 'hr_return' then
    if not managed then
      raise exception 'HR management authority required' using errcode = '42501';
    end if;
    if hr_rec.staff_id = actor then
      raise exception 'A requester cannot review their own HR request' using errcode = '42501';
    end if;
    decision := case p_action
      when 'hr_approve' then 'approved'
      when 'hr_reject' then 'rejected'
      when 'hr_return' then 'returned'
      else 'reviewed'
    end;
    update public.emis_hr_requests
    set status = decision,
        feedback = coalesce(nullif(trim(coalesce(p_data->>'feedback', '')), ''), feedback),
        reviewed_by = actor,
        reviewed_at = now(),
        updated_at = now()
    where id = hr_rec.id;

    insert into public.emis_notifications(recipient_staff_id, notification_type, message)
    values (
      hr_rec.staff_id,
      'hr_request_update',
      'Your HR request "' || left(hr_rec.subject, 120) || '" was marked ' || decision || '.'
    );

  when 'publish' then
    dept := p_data->>'department';
    if not (emis_hr.allowed('hr.manage', dept, actor) and emis_hr.allowed('hr.forms.publish', dept, actor))
       or not exists(select 1 from public.emis_staff where department_code = dept)
       or jsonb_typeof(p_data->'questions') is distinct from 'array' then
      raise exception 'Form publishing authority or questions missing' using errcode = '42501';
    end if;
    if jsonb_array_length(p_data->'questions') not between 1 and 50 then
      raise exception 'Use 1 to 50 questions' using errcode = '22023';
    end if;
    for question in select value from jsonb_array_elements(p_data->'questions') loop
      if coalesce(question->>'type', '') not in ('text', 'date', 'number')
         or coalesce(length(trim(question->>'label')), 0) not between 1 and 200
         or jsonb_typeof(question->'required') is distinct from 'boolean' then
        raise exception 'Invalid question' using errcode = '22023';
      end if;
    end loop;
    insert into emis_hr.forms(title, department, questions, review, author)
    values (trim(p_data->>'title'), dept, p_data->'questions', coalesce((p_data->>'review')::boolean, false), actor);

  when 'respond', 'review' then
    select * into strict frm from emis_hr.forms where id = (p_data->>'form_id')::uuid;
    if p_action = 'respond' then
      if subject <> actor or frm.department <> actor_dept or jsonb_typeof(p_data->'answers') is distinct from 'array' then
        raise exception 'Form unavailable' using errcode = '42501';
      end if;
      if jsonb_array_length(p_data->'answers') <> jsonb_array_length(frm.questions) then
        raise exception 'Incomplete response' using errcode = '22023';
      end if;
      for idx in 0..jsonb_array_length(frm.questions)-1 loop
        question := frm.questions->idx;
        answer := trim(p_data->'answers'->>idx);
        if jsonb_typeof(p_data->'answers'->idx) is distinct from 'string' or length(answer) > 2000 or (answer = '' and (question->>'required')::boolean) then
          raise exception 'Invalid answer' using errcode = '22023';
        end if;
        if answer <> '' then
          if question->>'type' = 'number' then perform answer::numeric;
          elsif question->>'type' = 'date' then perform answer::date;
          end if;
        end if;
      end loop;
      insert into emis_hr.responses(form_id, staff_id, answers) values (frm.id, actor, p_data->'answers');
    else
      if not frm.review or not emis_hr.allowed('hr.manage', frm.department, actor) then
        raise exception 'HR review authority required' using errcode = '42501';
      end if;
      update emis_hr.responses set reviewed_at = now(), reviewed_by = actor
      where id = (p_data->>'id')::uuid and form_id = frm.id and reviewed_at is null;
    end if;

  else
    raise exception 'Unknown action: %', p_action using errcode = '22023';
  end case;

  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.emis_hr_workspace(), public.emis_hr_save(text, jsonb) from public, anon;
grant execute on function public.emis_hr_workspace(), public.emis_hr_save(text, jsonb) to authenticated;
grant all on function public.emis_hr_workspace(), public.emis_hr_save(text, jsonb) to service_role;

-- 6. Update emis_hr_requests RLS so HR Leads / COO / Super Admin can read & update requests directly
DROP POLICY IF EXISTS emis_hr_requests_read ON public.emis_hr_requests;
CREATE POLICY emis_hr_requests_read ON public.emis_hr_requests
  FOR SELECT TO authenticated
  USING (
    staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('hr.manage')
  );

DROP POLICY IF EXISTS emis_hr_requests_admin ON public.emis_hr_requests;
CREATE POLICY emis_hr_requests_admin ON public.emis_hr_requests
  FOR UPDATE TO authenticated
  USING (
    public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('hr.manage')
  )
  WITH CHECK (
    public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('hr.manage')
  );
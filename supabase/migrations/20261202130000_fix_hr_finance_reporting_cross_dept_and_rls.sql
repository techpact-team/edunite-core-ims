-- 1. Fix PA consolidation query (s.staff_id = me) in emis_reporting_save
-- Adds the `exr.create` action to emis_reporting_save so the Personal
-- Assistant can push a consolidated departmental briefing to the Executive
-- Lead. The recipient is resolved from the PA's configured executive
-- reporting relationship, falling back to the first active Executive Lead.
-- Additive: the function is recreated with the new branch before the final else.

create or replace function public.emis_reporting_save(p_action text, p_data jsonb)
returns jsonb language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare
  me         text := public.emis_current_staff_id();
  rec_opr    public.emis_operational_reports;
  rec_exr    public.emis_executive_reports;
  rec_sow    public.emis_scope_of_work;
  new_ref    text;
  new_id     uuid;
  v_attach   jsonb := coalesce(p_data->'attachments', '[]'::jsonb);
  v_recipient text;
  v_dept      text;
begin
  if me is null then raise exception 'Staff account required' using errcode='42501'; end if;

  case p_action

  when 'sow.draft','sow.submit' then
    new_ref := 'SOW-' || upper(coalesce(p_data->>'department_code','ORG')) || '-'
               || to_char(now(),'YYYY') || '-' || lpad(nextval('emis_sow_seq')::text,4,'0');
    insert into public.emis_scope_of_work
      (reference, staff_id, department_code, period_label, title, responsibilities,
       key_activities, deliverables, reporting_period, status, attachments)
    values
      (new_ref, me, p_data->>'department_code', p_data->>'period_label',
       trim(p_data->>'title'), trim(p_data->>'responsibilities'),
       coalesce(p_data->>'key_activities',''), coalesce(p_data->>'deliverables',''),
       coalesce(p_data->>'reporting_period',''),
       case when p_action='sow.submit' then 'submitted' else 'draft' end,
       v_attach)
    returning id into new_id;
    return jsonb_build_object('id', new_id, 'reference', new_ref);

  when 'sow.resubmit' then
    update public.emis_scope_of_work
    set title=trim(p_data->>'title'),
        responsibilities=trim(p_data->>'responsibilities'),
        key_activities=coalesce(p_data->>'key_activities',''),
        deliverables=coalesce(p_data->>'deliverables',''),
        reporting_period=coalesce(p_data->>'reporting_period',''),
        attachments=v_attach,
        status='submitted', hr_feedback='', reviewed_by=null, reviewed_at=null,
        updated_at=now()
    where id=(p_data->>'id')::uuid and staff_id=me and status in ('draft', 'returned');
    return jsonb_build_object('ok', true);

  when 'sow.review.accept','sow.review.return' then
    select * into strict rec_sow from public.emis_scope_of_work
    where id=(p_data->>'id')::uuid and status='submitted' for update;
    if not public.emis_has_permission('hr.manage', coalesce(rec_sow.department_code,'')) then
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

  when 'opr.draft','opr.submit' then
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
       period_label, title, summary, achievements, challenges, next_steps, status, attachments)
    values
      (new_ref, me, p_data->>'recipient_staff_id', p_data->>'department_code',
       coalesce(p_data->>'report_category','General'),
       p_data->>'period_label', trim(p_data->>'title'), trim(p_data->>'summary'),
       coalesce(p_data->>'achievements',''), coalesce(p_data->>'challenges',''),
       coalesce(p_data->>'next_steps',''),
       case when p_action='opr.submit' then 'submitted' else 'draft' end,
       v_attach)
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
        attachments=v_attach,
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
       source_report_ids, status, attachments)
    values
      (new_ref, me, p_data->>'recipient_staff_id', p_data->>'department_code',
       p_data->>'period_label', trim(p_data->>'title'), trim(p_data->>'executive_summary'),
       coalesce(p_data->>'key_achievements',''), coalesce(p_data->>'challenges',''),
       coalesce(p_data->>'resource_needs',''),
       coalesce(p_data->'source_report_ids','[]'),
       case when p_action='exr.submit' then 'submitted' else 'draft' end,
       v_attach)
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
        attachments=v_attach,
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

  -- PA consolidated briefing to Executive Lead
  when 'exr.create' then
    select recipient_staff_id into v_recipient
    from public.emis_reporting_relationships
    where reporter_staff_id=me and category='executive' and is_active
    order by updated_at desc limit 1;

    if v_recipient is null then
      select ra.staff_id into v_recipient
      from public.emis_staff_role_assignments ra
      where ra.role_code = 'executive_lead'
        and ra.scope_type = 'organization'
      order by ra.assigned_at desc
      limit 1;
    end if;

    if v_recipient is null then
      raise exception 'No Executive Lead reporting route configured' using errcode='42501';
    end if;

    select coalesce(s.department_code,'ORG') into v_dept
    from public.emis_staff s where s.staff_id = me;

    new_ref := 'EXR-' || upper(coalesce(v_dept,'ORG')) || '-'
               || to_char(now(),'YYYY') || '-' || lpad(nextval('emis_exr_seq')::text,4,'0');
    insert into public.emis_executive_reports
      (reference, author_staff_id, recipient_staff_id, department_code, period_label,
       title, executive_summary, key_achievements, challenges, resource_needs,
       source_report_ids, status, attachments)
    values
      (new_ref, me, v_recipient, v_dept,
       coalesce(p_data->>'period_label','Consolidated update'),
       trim(p_data->>'title'), trim(p_data->>'executive_summary'),
       coalesce(p_data->>'key_achievements',''), coalesce(p_data->>'challenges',''),
       coalesce(p_data->>'resource_needs',''),
       coalesce(p_data->'source_report_ids','[]'),
       'submitted', v_attach)
    returning id into new_id;
    insert into public.emis_notifications(recipient_staff_id, notification_type, message)
    values(v_recipient,'executive_report',
           'A consolidated briefing awaits your review: ' || new_ref);
    return jsonb_build_object('id', new_id, 'reference', new_ref);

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
grant all on function public.emis_reporting_save(text, jsonb) to service_role;


-- ============================================================================
-- 2. Enhance emis_has_permission to honor both explicit grants and active
--    role assignments / dashboard roles (without granting arbitrary elevation).
-- ============================================================================
create or replace function public.emis_has_permission(
  p_permission text,
  p_department text default null,
  p_region text default null,
  p_category text default null
) returns boolean
language sql stable security definer
set search_path = public, auth, pg_temp
as $$
  select
    exists (
      select 1
      from public.emis_access_grants g
      where g.staff_id = public.emis_current_staff_id()
        and (
          g.permission = p_permission
          or g.permission = 'system.super_admin.access'
        )
        and (g.expires_at is null or g.expires_at > now())
        and (
          g.permission = 'system.super_admin.access'
          or (g.scope_type = 'self' and g.scope_id = public.emis_current_staff_id() and p_department is null and p_region is null and p_category is null)
          or (g.scope_type = 'department' and (p_department is null or g.scope_id = p_department))
          or (g.scope_type = 'region' and (p_region is null or g.scope_id = p_region))
          or (g.scope_type = 'category' and (p_category is null or g.scope_id = p_category))
          or g.scope_type = 'organization'
        )
    )
    or exists (
      select 1
      from public.emis_staff_role_assignments r
      where r.staff_id = public.emis_current_staff_id()
        and (
          r.role_code in ('super_admin', 'system_admin')
          or (r.role_code in ('executive_director', 'executive_lead') and p_permission in ('finance.read', 'financial.approve', 'work.read', 'work.assign', 'work.review'))
          or (r.role_code in ('hr_lead', 'hr_admin', 'coo') and p_permission in ('hr.manage', 'hr.forms.publish', 'hr.export', 'leave.approve', 'attendance.read', 'attendance.record', 'staff.directory.read'))
          or (r.role_code in ('staff_finance') and p_permission in ('finance.read', 'financial.process'))
          or (r.role_code in ('management_finance') and p_permission in ('finance.read', 'financial.review'))
          or (r.role_code in ('finance_admin', 'finance_lead') and p_permission in ('finance.read', 'financial.process', 'financial.review', 'financial.payment.record'))
          or (r.role_code in ('meal_lead') and p_permission in ('meal.read', 'meal.check', 'meal.review', 'programme.read'))
        )
    )
    or (
      public.emis_current_staff_id() is not null
      and p_permission in ('finance.request.submit', 'leave.submit', 'work.read', 'work.create')
    )
$$;

-- ============================================================================
-- 3. Restore HR Workspace helper functions, emis_hr_workspace() & emis_hr_save()
--    (No AAL2 gate; enforces HR permissions, SoD creator != approver,
--    optional balances, hr_requests review/approve/reject/return & notifications).
-- ============================================================================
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

-- Update emis_hr_requests RLS so HR Leads / COO / Super Admin can read & update requests directly too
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

-- ============================================================================
-- 4. Fix emis_cross_dept_requests RLS (use emis_current_staff_id, not auth.uid)
-- ============================================================================
DROP POLICY IF EXISTS "Staff read own cross-dept requests" ON public.emis_cross_dept_requests;
CREATE POLICY "Staff read own cross-dept requests"
  ON public.emis_cross_dept_requests
  FOR SELECT TO authenticated
  USING (
    public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('work.read')
    OR created_by_staff_id = public.emis_current_staff_id()
    OR originating_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = public.emis_current_staff_id()
    )
    OR receiving_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = public.emis_current_staff_id()
    )
  );

DROP POLICY IF EXISTS "Staff create cross-dept requests" ON public.emis_cross_dept_requests;
CREATE POLICY "Staff create cross-dept requests"
  ON public.emis_cross_dept_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    public.emis_has_permission('system.super_admin.access')
    OR originating_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = public.emis_current_staff_id()
    )
  );

DROP POLICY IF EXISTS "Staff update own cross-dept requests" ON public.emis_cross_dept_requests;
CREATE POLICY "Staff update own cross-dept requests"
  ON public.emis_cross_dept_requests
  FOR UPDATE TO authenticated
  USING (
    public.emis_has_permission('system.super_admin.access')
    OR originating_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = public.emis_current_staff_id()
    )
    OR receiving_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = public.emis_current_staff_id()
    )
  )
  WITH CHECK (
    public.emis_has_permission('system.super_admin.access')
    OR originating_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = public.emis_current_staff_id()
    )
    OR receiving_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = public.emis_current_staff_id()
    )
  );

-- ============================================================================
-- 5. Tighten emis_staff_tasks RLS (remove OR user_id IS NULL bypass)
-- ============================================================================
DROP POLICY IF EXISTS "Users can insert own tasks" ON public.emis_staff_tasks;
CREATE POLICY "Users can insert own tasks" ON public.emis_staff_tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    OR (
      staff_id IS NOT NULL
      AND staff_id = public.emis_current_staff_id()
    )
  );

DROP POLICY IF EXISTS "Department leads insert department tasks" ON public.emis_staff_tasks;
CREATE POLICY "Department leads insert department tasks" ON public.emis_staff_tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    OR (
      department_code IS NOT NULL
      AND department_code = (
        SELECT s.department_code FROM public.emis_staff s
        WHERE s.staff_id = public.emis_current_staff_id()
        LIMIT 1
      )
      AND (
        public.emis_has_permission('work.assign', department_code, null, null)
        OR EXISTS (
          SELECT 1 FROM public.emis_staff_role_assignments ra
          WHERE ra.staff_id = public.emis_current_staff_id()
            AND ra.role_code IN ('vlc_lead', 'meal_lead', 'finance_lead', 'hr_lead', 'coo', 'executive_director', 'executive_lead', 'super_admin', 'system_admin')
        )
      )
    )
  );

DROP POLICY IF EXISTS "Users can read own tasks" ON public.emis_staff_tasks;
CREATE POLICY "Users can read own tasks" ON public.emis_staff_tasks
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR (staff_id IS NOT NULL AND staff_id = public.emis_current_staff_id())
    OR (assigned_to_staff_id IS NOT NULL AND assigned_to_staff_id = public.emis_current_staff_id())
  );

-- ============================================================================
-- 6. Policies & Acknowledgements RLS alignment with emis_staff_role_assignments
-- ============================================================================
DROP POLICY IF EXISTS "admins manage policies" ON public.policies;
CREATE POLICY "admins manage policies" ON public.policies
  FOR ALL TO authenticated
  USING (
    public.has_role(auth.uid(), 'system_admin')
    OR public.has_role(auth.uid(), 'hr_admin')
    OR public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('hr.manage')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'system_admin')
    OR public.has_role(auth.uid(), 'hr_admin')
    OR public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('hr.manage')
  );

-- ============================================================================
-- 7. Remove residual AAL2 gates inside workflow triggers/RPCs & storage
--    (Strict authenticated staff identity, permission checks, & SoD remain).
-- ============================================================================
create or replace function public.emis_mark_notification_read(p_notification_id uuid)
returns boolean language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare changed integer;
begin
  if public.emis_current_staff_id() is null then
    raise exception 'Authenticated staff session required' using errcode='42501';
  end if;
  update public.emis_notifications set read_at=coalesce(read_at,now())
    where notification_id=p_notification_id and recipient_staff_id=public.emis_current_staff_id();
  get diagnostics changed=row_count;
  return changed=1;
end $$;

create or replace function public.emis_guard_financial_request()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
begin
  if public.emis_current_staff_id() is null then
    raise exception 'Authenticated staff session required' using errcode='42501';
  end if;
  if tg_op = 'INSERT' then
    if new.requester_staff_id <> public.emis_current_staff_id() then
      raise exception 'Authenticated requester required' using errcode='42501';
    end if;
    if new.linked_work_id is not null and not public.emis_can_read_work_id(new.linked_work_id) then
      raise exception 'Linked work item is outside your access scope' using errcode='42501';
    end if;
    new.status := 'submitted';
    new.payment_status := 'not_paid';
    new.version := 1;
    new.updated_at := now();
    return new;
  end if;
  if current_setting('emis.financial_rpc',true) = 'true'
     and new.request_id = old.request_id
     and new.requester_staff_id = old.requester_staff_id
     and new.amount = old.amount
     and new.currency = old.currency
     and new.purpose = old.purpose
     and new.linked_work_id is not distinct from old.linked_work_id
     and new.version = old.version + 1 then
    new.updated_at := now();
    return new;
  end if;
  raise exception 'Financial request changes require the configured review workflow' using errcode='42501';
end $$;

create or replace function public.emis_record_financial_action(
  p_request_id uuid, p_action text, p_reason text, p_idempotency_key uuid,
  p_expected_version integer, p_external_evidence_ref text default null
) returns jsonb language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare
  actor text := public.emis_current_staff_id();
  request_row public.emis_financial_requests;
  prior public.emis_financial_reviews;
  required_permission text;
  new_status text;
  new_payment_status text;
begin
  if actor is null then
    raise exception 'Authenticated staff session required' using errcode='42501';
  end if;
  select * into prior from public.emis_financial_reviews where idempotency_key = p_idempotency_key;
  if found then
    if prior.request_id <> p_request_id or prior.reviewer_staff_id <> actor then
      raise exception 'Idempotency key belongs to another action' using errcode='23505';
    end if;
    return jsonb_build_object('review', prior, 'created', false);
  end if;
  select * into request_row from public.emis_financial_requests where request_id = p_request_id for update;
  if not found then
    raise exception 'Financial request not found' using errcode='P0002';
  end if;
  if request_row.requester_staff_id = actor then
    raise exception 'A requester cannot review or approve their own financial request' using errcode='42501';
  end if;
  if request_row.version <> p_expected_version then
    raise exception 'Financial request changed since it was opened' using errcode='40001';
  end if;
  if length(trim(coalesce(p_reason,''))) < 3 then
    raise exception 'Record a review reason' using errcode='22023';
  end if;
  required_permission := case p_action
    when 'checked' then 'financial.process'
    when 'returned' then 'financial.review'
    when 'endorsed' then 'financial.review'
    when 'approved' then 'financial.approve'
    when 'payment_recorded' then 'financial.payment.record'
    else null end;
  if required_permission is null or not public.emis_has_permission(required_permission,'FINANCE',null,null) then
    raise exception 'The requested financial authority is not configured' using errcode='42501';
  end if;
  new_status := request_row.status;
  new_payment_status := request_row.payment_status;
  if p_action = 'checked' then
    if request_row.status not in ('submitted','returned') then
      raise exception 'Request is not awaiting completeness processing' using errcode='22023';
    end if;
    new_status := 'reviewed';
  elsif p_action = 'returned' then
    if request_row.status not in ('submitted','reviewed') then
      raise exception 'Request cannot be returned from its current status' using errcode='22023';
    end if;
    new_status := 'returned';
  elsif p_action = 'endorsed' then
    if request_row.status <> 'reviewed' or not exists(
      select 1 from public.emis_financial_reviews r
      where r.request_id = p_request_id and r.action = 'checked' and r.reviewer_staff_id <> actor
    ) then
      raise exception 'An independent completeness check is required before endorsement' using errcode='42501';
    end if;
    new_status := 'reviewed';
  elsif p_action = 'approved' then
    if request_row.status <> 'reviewed' or not exists(
      select 1 from public.emis_financial_reviews r
      where r.request_id = p_request_id and r.action = 'endorsed' and r.reviewer_staff_id <> actor
    ) then
      raise exception 'Independent finance endorsement is required before approval' using errcode='42501';
    end if;
    new_status := 'approved';
  elsif p_action = 'payment_recorded' then
    if request_row.status <> 'approved' then
      raise exception 'Only an approved request can record an external payment' using errcode='22023';
    end if;
    if length(trim(coalesce(p_external_evidence_ref,''))) < 3 then
      raise exception 'External payment evidence reference is required' using errcode='22023';
    end if;
    new_status := 'payment_recorded';
    new_payment_status := 'externally_paid';
  end if;
  insert into public.emis_financial_reviews(idempotency_key,request_id,reviewer_staff_id,action,reason,external_evidence_ref)
  values(p_idempotency_key,p_request_id,actor,p_action,trim(p_reason),nullif(trim(p_external_evidence_ref),''))
  returning * into prior;
  perform set_config('emis.financial_rpc','true',true);
  update public.emis_financial_requests
     set status = new_status, payment_status = new_payment_status,
         version = version + 1, updated_at = now()
   where request_id = p_request_id;
  insert into public.emis_notifications(recipient_staff_id,notification_type,message)
  values(request_row.requester_staff_id,'financial_update',
          'Your financial request status is now ' || replace(new_status,'_',' '));
  return jsonb_build_object('review', prior, 'created', true);
end $$;

create or replace function public.emis_guard_programme_activity()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text:=public.emis_current_staff_id(); staff_region text; staff_department text;
begin
  if actor is null then raise exception 'Authenticated staff session required' using errcode='42501'; end if;
  if tg_op='UPDATE' then raise exception 'Programme source activity is immutable; record a correction or MEAL query against its source' using errcode='42501'; end if;
  if new.submitted_by_staff_id<>actor then raise exception 'Authenticated activity owner required' using errcode='42501'; end if;
  select department_code,region into staff_department,staff_region from public.emis_staff where staff_id=actor;
  if new.department_code<>staff_department or (staff_region is not null and new.region is distinct from staff_region) then raise exception 'Programme activity is outside your staff scope' using errcode='42501'; end if;
  if not public.emis_has_permission('programme.create',new.department_code,new.region,null) then raise exception 'Programme activity creation is not configured for this scope' using errcode='42501'; end if;
  new.status:='submitted'; new.updated_at:=now(); return new;
end $$;

create or replace function public.emis_guard_meal_check()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text:=public.emis_current_staff_id(); source_owner text; source_department text;
begin
  if actor is null or new.checked_by_staff_id<>actor then raise exception 'Authenticated MEAL staff identity required' using errcode='42501'; end if;
  if tg_op='UPDATE' then raise exception 'MEAL check records are append-only' using errcode='42501'; end if;
  select submitted_by_staff_id,department_code into source_owner,source_department from public.emis_programme_activities where activity_id=new.activity_id;
  if source_owner is null then raise exception 'Programme activity is unavailable' using errcode='P0002'; end if;
  if new.result='query' then
    if not public.emis_has_permission('meal.check',source_department,null,null) or length(trim(new.query_text))<3 then raise exception 'MEAL query authority or reason is missing' using errcode='42501'; end if;
  elsif new.result='corrected' then
    if actor<>source_owner or not exists(select 1 from public.emis_meal_checks c where c.activity_id=new.activity_id and c.result='query') or length(trim(new.query_text))<3 then raise exception 'Source owner correction must follow a recorded query' using errcode='42501'; end if;
  elsif new.result='reviewed' then
    if not public.emis_has_permission('meal.review',source_department,null,null) or actor=source_owner or not exists(select 1 from public.emis_meal_checks c where c.activity_id=new.activity_id and c.result='corrected' and c.checked_by_staff_id<>actor) then raise exception 'Independent MEAL review after source correction is required' using errcode='42501'; end if;
    if length(trim(new.query_text))<3 then raise exception 'Record the basis for MEAL review' using errcode='22023'; end if;
  end if;
  return new;
end $$;

create or replace function public.emis_guard_learner_case()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text:=public.emis_current_staff_id();
  internal_enrollment boolean:=current_setting('emis.enrollment_rpc',true)='true';
begin
  if actor is null then raise exception 'Authenticated staff session required' using errcode='42501'; end if;
  if tg_op='INSERT' then
    if new.created_by_staff_id<>actor or not (public.emis_has_permission('engagement.create','VLC',null,null) or internal_enrollment and public.emis_has_permission('enrollment.decide','VLC',null,null)) then raise exception 'Learner case creation permission required' using errcode='42501'; end if;
    if new.assigned_to_staff_id is not null and new.assigned_to_staff_id<>actor and not (public.emis_has_permission('engagement.assign','VLC',null,null) or internal_enrollment and public.emis_has_permission('enrollment.decide','VLC',null,null)) then raise exception 'Learner assignment authority is not configured' using errcode='42501'; end if;
    new.status:='open'; new.version:=1; new.updated_at:=now(); return new;
  end if;
  if new.case_id<>old.case_id or new.learner_id<>old.learner_id or new.created_by_staff_id<>old.created_by_staff_id or new.created_at<>old.created_at then raise exception 'Learner case identity is immutable' using errcode='42501'; end if;
  if new.version<>old.version+1 then raise exception 'Learner case changed since it was opened' using errcode='40001'; end if;
  if new.assigned_to_staff_id is distinct from old.assigned_to_staff_id and not public.emis_has_permission('engagement.assign','VLC',null,null) then raise exception 'Learner assignment authority is not configured' using errcode='42501'; end if;
  if new.status is distinct from old.status and not (old.status='open' and new.status in ('in_progress','waiting_response','referred','closed') or old.status='in_progress' and new.status in ('waiting_response','referred','closed') or old.status='waiting_response' and new.status in ('in_progress','referred','closed') or old.status='referred' and new.status in ('in_progress','closed')) then raise exception 'Invalid learner case status transition' using errcode='22023'; end if;
  if new.status='closed' and not exists(select 1 from public.emis_learner_interactions i where i.case_id=old.case_id) then raise exception 'Record a learner outcome before closing the case' using errcode='22023'; end if;
  new.updated_at:=now(); return new;
end $$;

create or replace function public.emis_guard_technical_referral()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text:=public.emis_current_staff_id();
begin
  if actor is null then raise exception 'Authenticated staff session required' using errcode='42501'; end if;
  if tg_op='INSERT' then
    if new.created_by_staff_id<>actor or not public.emis_has_permission('technical.referral.create','VLC',null,null) then raise exception 'Technical referral creation permission required' using errcode='42501'; end if;
    new.assigned_to_staff_id:=null; new.status:='open'; new.result:=null; new.version:=1; new.updated_at:=now(); return new;
  end if;
  if new.referral_id<>old.referral_id or new.case_id<>old.case_id or new.created_by_staff_id<>old.created_by_staff_id or new.title<>old.title or new.description<>old.description or new.created_at<>old.created_at then raise exception 'Technical referral identity and source are immutable' using errcode='42501'; end if;
  if new.version<>old.version+1 then raise exception 'Technical referral changed since it was opened' using errcode='40001'; end if;
  if new.assigned_to_staff_id is distinct from old.assigned_to_staff_id then
    if not public.emis_has_permission('technical.assign','VLC',null,null) then raise exception 'Technical assignment authority is not configured' using errcode='42501'; end if;
    if new.assigned_to_staff_id is not null and not exists(select 1 from public.emis_staff s where s.staff_id=new.assigned_to_staff_id and s.department_code='VLC') then raise exception 'Technical assignee must be in the configured VLC queue' using errcode='42501'; end if;
  end if;
  if new.status is distinct from old.status and not (old.status='open' and new.status in ('assigned','in_progress','blocked','returned') or old.status='assigned' and new.status in ('in_progress','blocked','returned') or old.status='in_progress' and new.status in ('blocked','resolved','returned') or old.status='blocked' and new.status in ('in_progress','returned')) then raise exception 'Invalid technical referral status transition' using errcode='22023'; end if;
  if new.status='resolved' and length(trim(coalesce(new.result,'')))<3 then raise exception 'Record the resolution for this technical referral' using errcode='22023'; end if;
  if new.status is distinct from old.status and not public.emis_has_permission('technical.update','VLC',null,null) and old.assigned_to_staff_id<>actor then raise exception 'Only assigned technical staff can update this referral' using errcode='42501'; end if;
  new.updated_at:=now(); return new;
end $$;

create or replace function public.emis_guard_enterprise_request()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text:=public.emis_current_staff_id();
begin
  if actor is null then raise exception 'Authenticated staff session required' using errcode='42501'; end if;
  if tg_op='INSERT' then
    if new.created_by_staff_id<>actor then raise exception 'Authenticated requester required' using errcode='42501'; end if;
    if not public.emis_has_permission('enterprise.request.create','ENTERPRISE',null,null) then raise exception 'Enterprise request creation is not configured for this account' using errcode='42501'; end if;
    if public.emis_current_dashboard_key()='afripads_operations' and new.request_type<>'afripads' then raise exception 'Afripads operations requests must be identified as Afripads work' using errcode='42501'; end if;
    if new.assigned_to_staff_id is not null and new.assigned_to_staff_id<>actor and not public.emis_has_permission('enterprise.assign','ENTERPRISE',null,null) then raise exception 'Enterprise assignment authority is not configured' using errcode='42501'; end if;
    new.fulfilment_status:='received'; new.financial_status:='not_requested'; new.linked_financial_request_id:=null; new.delivery_evidence_ref:=null; new.delivery_acknowledged_at:=null; new.version:=1; new.updated_at:=now(); return new;
  end if;
  if new.request_id<>old.request_id or new.created_by_staff_id<>old.created_by_staff_id or new.request_title<>old.request_title or new.request_details<>old.request_details or new.request_type<>old.request_type or new.request_source<>old.request_source or new.created_at<>old.created_at then raise exception 'Enterprise request source fields are immutable' using errcode='42501'; end if;
  if new.version<>old.version+1 then raise exception 'Enterprise request changed since it was opened' using errcode='40001'; end if;
  if new.financial_status is distinct from old.financial_status or new.linked_financial_request_id is distinct from old.linked_financial_request_id then
    if coalesce(current_setting('emis.enterprise_finance_rpc',true),'false')<>'true' and not public.emis_has_permission('enterprise.financial.status','ENTERPRISE',null,null) then raise exception 'Enterprise financial status authority is not configured' using errcode='42501'; end if;
  end if;
  if new.assigned_to_staff_id is distinct from old.assigned_to_staff_id then
    if not public.emis_has_permission('enterprise.assign','ENTERPRISE',null,null) then raise exception 'Enterprise assignment authority is not configured' using errcode='42501'; end if;
    if new.assigned_to_staff_id is not null then
      if not exists(select 1 from public.emis_staff s where s.staff_id=new.assigned_to_staff_id and s.department_code='ENTERPRISE') then raise exception 'Enterprise work must be assigned to enterprise staff' using errcode='42501'; end if;
      if exists(select 1 from public.emis_staff s where s.staff_id=new.assigned_to_staff_id and s.dashboard_key='afripads_operations') and new.request_type<>'afripads' then raise exception 'Afripads operations can only be assigned Afripads requests' using errcode='42501'; end if;
    end if;
  end if;
  if new.fulfilment_status is distinct from old.fulfilment_status then
    if new.fulfilment_status='delivered' then
      if not (public.emis_has_permission('enterprise.fulfilment.update','ENTERPRISE',null,null) or public.emis_has_permission('enterprise.delivery.acknowledge','ENTERPRISE',null,null)) then raise exception 'Delivery acknowledgement authority is not configured' using errcode='42501'; end if;
    elsif not public.emis_has_permission('enterprise.fulfilment.update','ENTERPRISE',null,null) and old.assigned_to_staff_id<>actor then
      raise exception 'Only assigned staff may update this fulfilment' using errcode='42501';
    end if;
    if not (old.fulfilment_status='received' and new.fulfilment_status in ('in_progress','returned','cancelled') or old.fulfilment_status='in_progress' and new.fulfilment_status in ('ready','returned','cancelled') or old.fulfilment_status='ready' and new.fulfilment_status in ('delivered','in_progress') or old.fulfilment_status='returned' and new.fulfilment_status in ('in_progress','cancelled')) then raise exception 'Invalid fulfilment status transition' using errcode='22023'; end if;
    if new.fulfilment_status='delivered' and (new.delivery_acknowledged_at is null or length(trim(coalesce(new.delivery_evidence_ref,'')))<3) then raise exception 'A delivery acknowledgement and evidence reference are required' using errcode='22023'; end if;
  end if;
  new.updated_at:=now(); return new;
end $$;

create or replace function public.emis_link_enterprise_financial_request(p_enterprise_request_id uuid,p_financial_request_id uuid,p_expected_version integer)
returns jsonb language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text:=public.emis_current_staff_id(); enterprise_row public.emis_enterprise_requests; finance_row public.emis_financial_requests;
begin
  if actor is null then raise exception 'Authenticated staff session required' using errcode='42501'; end if;
  select * into enterprise_row from public.emis_enterprise_requests where request_id=p_enterprise_request_id for update;
  if not found then raise exception 'Enterprise request not found' using errcode='P0002'; end if;
  select * into finance_row from public.emis_financial_requests where request_id=p_financial_request_id;
  if not found or enterprise_row.created_by_staff_id<>actor or finance_row.requester_staff_id<>actor then raise exception 'Only the same verified requester can link these records' using errcode='42501'; end if;
  if enterprise_row.linked_financial_request_id=p_financial_request_id then return jsonb_build_object('request',enterprise_row,'created',false); end if;
  if enterprise_row.linked_financial_request_id is not null then raise exception 'This enterprise request already has a linked financial request' using errcode='23505'; end if;
  if enterprise_row.version<>p_expected_version then raise exception 'Enterprise request changed since it was opened' using errcode='40001'; end if;
  if finance_row.status not in ('submitted','returned') then raise exception 'Only a pending financial request can be linked' using errcode='22023'; end if;
  perform set_config('emis.enterprise_finance_rpc','true',true);
  update public.emis_enterprise_requests set linked_financial_request_id=p_financial_request_id,financial_status='requested',version=version+1,updated_at=now()
  where request_id=p_enterprise_request_id returning * into enterprise_row;
  return jsonb_build_object('request',enterprise_row,'created',true);
end $$;

create or replace function public.emis_guard_content_item()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$ begin
  if public.emis_current_staff_id() is null or new.requested_by_staff_id<>public.emis_current_staff_id() then raise exception 'Authenticated content owner required' using errcode='42501'; end if;
  if tg_op='INSERT' then new.status:='draft'; new.source_version:=1; new.release_evidence:=null; new.updated_at:=now(); return new; end if;
  raise exception 'Content source changes require a new version record' using errcode='42501';
end $$;

create or replace function public.emis_guard_deliverable()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$ begin
  if public.emis_current_staff_id() is null or not public.emis_has_permission('content.assign') then raise exception 'Content assignment authority is not configured' using errcode='42501'; end if;
  if tg_op='INSERT' then new.status:='assigned'; new.output_version:=null; new.updated_at:=now(); return new; end if;
  raise exception 'Deliverable progress must be recorded as a new version with review history' using errcode='42501';
end $$;

create or replace function public.emis_guard_application_change()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text := public.emis_current_staff_id(); enrolled boolean := false;
begin
  if actor is null then
    raise exception 'Authenticated staff session required' using errcode='42501';
  end if;
  if tg_op='INSERT' then
    if new.created_by_staff_id <> actor or not public.emis_has_permission('recruitment.create') then
      raise exception 'Recruitment capture permission required' using errcode='42501';
    end if;
    new.status := 'received'; new.version := 1; new.review_note := null; new.updated_at := now();
    return new;
  end if;
  if new.application_id <> old.application_id or new.client_request_id <> old.client_request_id
     or new.created_by_staff_id <> old.created_by_staff_id or new.created_at <> old.created_at then
    raise exception 'Application identity and owner are immutable' using errcode='42501';
  end if;
  if new.version <> old.version + 1 then
    raise exception 'This application changed since it was opened' using errcode='40001';
  end if;
  if new.status='decision_recorded' and old.status <> 'decision_recorded' then
    select exists(select 1 from public.emis_enrollment_decisions d
                   where d.application_id = old.application_id and d.decided_by_staff_id = actor) into enrolled;
    if not enrolled then
      raise exception 'Enrollment decision must be recorded by its configured authority' using errcode='42501';
    end if;
  else
    if actor <> old.created_by_staff_id or not public.emis_has_permission('recruitment.create') then
      raise exception 'Only the application owner can update this record' using errcode='42501';
    end if;
    if not (
      (old.status='received' and new.status in ('needs_information','under_review','withdrawn'))
      or (old.status='needs_information' and new.status in ('under_review','withdrawn'))
      or (old.status='under_review' and new.status in ('needs_information','withdrawn'))
    ) then
      raise exception 'Invalid application status transition' using errcode='22023';
    end if;
    if new.status='needs_information' and length(trim(coalesce(new.review_note,''))) < 3 then
      raise exception 'Record the missing information' using errcode='22023';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

create or replace function public.emis_update_application(p_application_id uuid, p_status text, p_note text, p_expected_version integer)
returns public.emis_applications language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare result public.emis_applications; actor text := public.emis_current_staff_id();
begin
  if actor is null then
    raise exception 'Authenticated staff session required' using errcode='42501';
  end if;
  update public.emis_applications
     set status = p_status,
         review_note = nullif(trim(p_note),''),
         version = version + 1,
         updated_at = now()
   where application_id = p_application_id
     and created_by_staff_id = actor
     and version = p_expected_version
     and public.emis_has_permission('recruitment.create')
  returning * into result;
  if not found then
    raise exception 'Application unavailable or changed' using errcode='40001';
  end if;
  return result;
end $$;

create or replace function public.emis_record_enrollment_decision(p_application_id uuid, p_decision text, p_reason text, p_idempotency_key uuid)
returns table(decision_id uuid, learner_id uuid, created boolean)
language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare
  actor text := public.emis_current_staff_id();
  app_creator text;
  engagement_owner text;
  new_decision uuid;
  new_learner uuid;
  did_create boolean := false;
begin
  if actor is null or not public.emis_has_permission('enrollment.decide','VLC',null,null) then
    raise exception 'Enrollment decision authority is not configured' using errcode='42501';
  end if;
  if p_decision not in ('enrolled','not_enrolled') or length(trim(coalesce(p_reason,''))) < 3 then
    raise exception 'A decision and reason are required' using errcode='22023';
  end if;
  select created_by_staff_id into app_creator from public.emis_applications
  where application_id = p_application_id for update;
  if app_creator is null then
    raise exception 'Application not found or outside your access scope' using errcode='P0002';
  end if;
  if app_creator = actor then
    raise exception 'A requester cannot decide their own application' using errcode='42501';
  end if;
  insert into public.emis_enrollment_decisions(idempotency_key, application_id, decision, reason, decided_by_staff_id)
  values (p_idempotency_key, p_application_id, p_decision, p_reason, actor)
  on conflict (application_id) do nothing
  returning emis_enrollment_decisions.decision_id into new_decision;
  if new_decision is null then
    select d.decision_id, l.learner_id
      into new_decision, new_learner
    from public.emis_enrollment_decisions d
    left join public.emis_learners l on l.application_id = d.application_id
    where d.application_id = p_application_id;
    return query select new_decision, new_learner, false;
    return;
  end if;
  did_create := true;
  update public.emis_applications
     set status = 'decision_recorded', version = version + 1, updated_at = now()
   where application_id = p_application_id;
  insert into public.emis_notifications(recipient_staff_id, notification_type, message)
  values (app_creator, 'enrollment_decision',
          'An authorized enrollment decision was recorded for your application.');
  if p_decision = 'enrolled' then
    insert into public.emis_learners(application_id, display_name)
      select application_id, applicant_name from public.emis_applications where application_id = p_application_id
      returning emis_learners.learner_id into new_learner;
    select staff_id into engagement_owner from public.emis_staff where dashboard_key = 'learner_engagement_overview';
    insert into public.emis_learner_cases(learner_id, category, concern, created_by_staff_id, assigned_to_staff_id)
    values (new_learner, 'engagement', 'Onboarding follow-up required after recorded enrollment', actor, engagement_owner);
  end if;
  return query select new_decision, new_learner, did_create;
end $$;

drop policy if exists emis_evidence_storage_read on storage.objects;
create policy emis_evidence_storage_read on storage.objects for select to authenticated
using (
  bucket_id='emis-evidence'
  and public.emis_current_staff_id() is not null
  and (
    case when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then public.emis_can_read_work_id(split_part(name,'/',1)::uuid)
      else true
    end
  )
);

drop policy if exists emis_evidence_storage_insert on storage.objects;
create policy emis_evidence_storage_insert on storage.objects for insert to authenticated
with check (
  bucket_id='emis-evidence'
  and public.emis_current_staff_id() is not null
  and (
    case when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then public.emis_can_edit_work_id(split_part(name,'/',1)::uuid)
      else true
    end
  )
);

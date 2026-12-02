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
create or replace function public.emis_guard_learner_case()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text:=public.emis_current_staff_id();
  internal_enrollment boolean:=current_setting('emis.enrollment_rpc',true)='true';
begin
  if coalesce((select auth.jwt()->>'aal'),'aal1')<>'aal2' or actor is null then raise exception 'Two-factor authentication required' using errcode='42501'; end if;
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
drop trigger if exists emis_learner_case_guard on public.emis_learner_cases;
create trigger emis_learner_case_guard before insert or update on public.emis_learner_cases for each row execute function public.emis_guard_learner_case();

create or replace function public.emis_notify_learner_case_assignment()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
begin
  if tg_op='INSERT' and new.assigned_to_staff_id is not null and new.assigned_to_staff_id<>new.created_by_staff_id then
    insert into public.emis_notifications(recipient_staff_id,notification_type,message)
    values(new.assigned_to_staff_id,'learner_followup_assigned','A learner engagement follow-up was assigned to you.');
  elsif tg_op='UPDATE' and new.assigned_to_staff_id is distinct from old.assigned_to_staff_id and new.assigned_to_staff_id is not null then
    insert into public.emis_notifications(recipient_staff_id,notification_type,message)
    values(new.assigned_to_staff_id,'learner_followup_reassigned','A learner engagement follow-up was assigned to you.');
  end if;
  return new;
end $$;
drop trigger if exists emis_learner_case_assignment_notification on public.emis_learner_cases;
create trigger emis_learner_case_assignment_notification after insert or update on public.emis_learner_cases for each row execute function public.emis_notify_learner_case_assignment();

create or replace function public.emis_guard_technical_referral()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text:=public.emis_current_staff_id();
begin
  if coalesce((select auth.jwt()->>'aal'),'aal1')<>'aal2' or actor is null then raise exception 'Two-factor authentication required' using errcode='42501'; end if;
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
drop trigger if exists emis_technical_referral_guard on public.emis_technical_referrals;
create trigger emis_technical_referral_guard before insert or update on public.emis_technical_referrals for each row execute function public.emis_guard_technical_referral();

create or replace function public.emis_notify_technical_referral()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare technical_lead text;
begin
  if tg_op='INSERT' then
    select staff_id into technical_lead from public.emis_staff where dashboard_key='vlc_technical_analytical_overview';
    if technical_lead is not null then
      insert into public.emis_notifications(recipient_staff_id,notification_type,message)
      values(technical_lead,'technical_referral_received','A new learner technical referral is waiting for assignment.');
    end if;
  elsif new.assigned_to_staff_id is distinct from old.assigned_to_staff_id and new.assigned_to_staff_id is not null then
    insert into public.emis_notifications(recipient_staff_id,notification_type,message)
    values(new.assigned_to_staff_id,'technical_referral_assigned','A technical referral was assigned to you.');
  end if;
  return new;
end $$;
drop trigger if exists emis_technical_referral_notification on public.emis_technical_referrals;
create trigger emis_technical_referral_notification after insert or update on public.emis_technical_referrals for each row execute function public.emis_notify_technical_referral();

create or replace function public.emis_guard_enterprise_request()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text:=public.emis_current_staff_id();
begin
  if coalesce((select auth.jwt()->>'aal'),'aal1')<>'aal2' or actor is null then raise exception 'Two-factor authentication required' using errcode='42501'; end if;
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
drop trigger if exists emis_enterprise_request_guard on public.emis_enterprise_requests;
create trigger emis_enterprise_request_guard before insert or update on public.emis_enterprise_requests for each row execute function public.emis_guard_enterprise_request();

create or replace function public.emis_notify_enterprise_handoff()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
begin
  if tg_op='UPDATE' and new.assigned_to_staff_id is distinct from old.assigned_to_staff_id and new.assigned_to_staff_id is not null then
    insert into public.emis_notifications(recipient_staff_id,notification_type,message)
    values(new.assigned_to_staff_id,'enterprise_request_assigned','An enterprise request was assigned to you.');
  elsif tg_op='UPDATE' and new.fulfilment_status is distinct from old.fulfilment_status then
    insert into public.emis_notifications(recipient_staff_id,notification_type,message)
    values(new.created_by_staff_id,'enterprise_fulfilment_update','Your enterprise request fulfilment status changed to '||replace(new.fulfilment_status,'_',' ')||'.');
  end if;
  return new;
end $$;
drop trigger if exists emis_enterprise_request_notification on public.emis_enterprise_requests;
create trigger emis_enterprise_request_notification after update on public.emis_enterprise_requests for each row execute function public.emis_notify_enterprise_handoff();

create or replace function public.emis_link_enterprise_financial_request(p_enterprise_request_id uuid,p_financial_request_id uuid,p_expected_version integer)
returns jsonb language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text:=public.emis_current_staff_id(); enterprise_row public.emis_enterprise_requests; finance_row public.emis_financial_requests;
begin
  if coalesce((select auth.jwt()->>'aal'),'aal1')<>'aal2' or actor is null then raise exception 'Two-factor authenticated staff session required' using errcode='42501'; end if;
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

create or replace function public.emis_sync_enterprise_financial_status()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare mapped_status text;
begin
  if new.status is not distinct from old.status then return new; end if;
  mapped_status:=case new.status when 'reviewed' then 'reviewed' when 'approved' then 'approved' when 'payment_recorded' then 'externally_paid' else 'requested' end;
  perform set_config('emis.enterprise_finance_rpc','true',true);
  update public.emis_enterprise_requests set financial_status=mapped_status,version=version+1,updated_at=now()
  where linked_financial_request_id=new.request_id and financial_status is distinct from mapped_status;
  return new;
end $$;
drop trigger if exists emis_enterprise_financial_status_sync on public.emis_financial_requests;
create trigger emis_enterprise_financial_status_sync after update of status on public.emis_financial_requests for each row execute function public.emis_sync_enterprise_financial_status();

create or replace function public.emis_guard_programme_activity()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text:=public.emis_current_staff_id(); staff_region text; staff_department text;
begin
  if coalesce((select auth.jwt()->>'aal'),'aal1')<>'aal2' or actor is null then raise exception 'Two-factor authentication required' using errcode='42501'; end if;
  if tg_op='UPDATE' then raise exception 'Programme source activity is immutable; record a correction or MEAL query against its source' using errcode='42501'; end if;
  if new.submitted_by_staff_id<>actor then raise exception 'Authenticated activity owner required' using errcode='42501'; end if;
  select department_code,region into staff_department,staff_region from public.emis_staff where staff_id=actor;
  if new.department_code<>staff_department or (staff_region is not null and new.region is distinct from staff_region) then raise exception 'Programme activity is outside your staff scope' using errcode='42501'; end if;
  if not public.emis_has_permission('programme.create',new.department_code,new.region,null) then raise exception 'Programme activity creation is not configured for this scope' using errcode='42501'; end if;
  new.status:='submitted'; new.updated_at:=now(); return new;
end $$;
drop trigger if exists emis_programme_activity_guard on public.emis_programme_activities;
create trigger emis_programme_activity_guard before insert or update on public.emis_programme_activities for each row execute function public.emis_guard_programme_activity();

create or replace function public.emis_notify_programme_submission()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare data_owner text;
begin
  if tg_op='INSERT' and new.department_code in ('FARM_STEW','GIVE_HOPE') then
    select staff_id into data_owner from public.emis_staff where dashboard_key=case new.department_code when 'FARM_STEW' then 'farm_stew_data_reporting' else 'organizational_results_learning' end;
    if data_owner is not null and data_owner<>new.submitted_by_staff_id then
      insert into public.emis_notifications(recipient_staff_id,notification_type,message)
      values(data_owner,'programme_submission_received','A programme activity is ready for its reporting data check.');
    end if;
  end if;
  return new;
end $$;
drop trigger if exists emis_programme_submission_notification on public.emis_programme_activities;
create trigger emis_programme_submission_notification after insert on public.emis_programme_activities for each row execute function public.emis_notify_programme_submission();
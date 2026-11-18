-- Recreate the work-evidence table that was missing from the earlier batch.
create table if not exists public.emis_work_evidence (
  evidence_id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.emis_work_items(work_id),
  version integer not null check (version > 0),
  storage_path text not null unique,
  file_name text not null,
  content_type text not null,
  byte_size bigint not null check (byte_size > 0 and byte_size <= 25000000),
  uploaded_by_staff_id text not null references public.emis_staff(staff_id),
  created_at timestamptz not null default now(),
  unique (work_id,version)
);

create or replace function public.emis_guard_content_item()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$ begin
  if coalesce((select auth.jwt()->>'aal'),'aal1')<>'aal2' or new.requested_by_staff_id<>public.emis_current_staff_id() then raise exception 'Authenticated content owner required' using errcode='42501'; end if;
  if tg_op='INSERT' then new.status:='draft'; new.source_version:=1; new.release_evidence:=null; new.updated_at:=now(); return new; end if;
  raise exception 'Content source changes require a new version record' using errcode='42501';
end $$;
drop trigger if exists emis_content_item_guard on public.emis_content_items;
create trigger emis_content_item_guard before insert or update on public.emis_content_items for each row execute function public.emis_guard_content_item();

create or replace function public.emis_guard_meal_check()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text:=public.emis_current_staff_id(); source_owner text; source_department text;
begin
  if coalesce((select auth.jwt()->>'aal'),'aal1')<>'aal2' or actor is null or new.checked_by_staff_id<>actor then raise exception 'Two-factor authenticated MEAL staff identity required' using errcode='42501'; end if;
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
drop trigger if exists emis_meal_check_guard on public.emis_meal_checks;
create trigger emis_meal_check_guard before insert or update on public.emis_meal_checks for each row execute function public.emis_guard_meal_check();

create or replace function public.emis_notify_meal_check()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare source_owner text; source_department text; data_owner text;
begin
  select submitted_by_staff_id,department_code into source_owner,source_department from public.emis_programme_activities where activity_id=new.activity_id;
  if new.result='query' then
    if source_owner is not null then insert into public.emis_notifications(recipient_staff_id,notification_type,message) values(source_owner,'meal_query','A programme activity was returned with a data query.'); end if;
  elsif new.result='corrected' then
    select staff_id into data_owner from public.emis_staff where dashboard_key=case source_department when 'FARM_STEW' then 'farm_stew_data_reporting' else 'organizational_results_learning' end;
    if data_owner is not null then insert into public.emis_notifications(recipient_staff_id,notification_type,message) values(data_owner,'meal_correction_ready','A source correction is ready for MEAL review.'); end if;
  elsif new.result='reviewed' then
    if source_owner is not null then insert into public.emis_notifications(recipient_staff_id,notification_type,message) values(source_owner,'meal_reviewed','A programme activity data review was recorded.'); end if;
  end if;
  return new;
end $$;
drop trigger if exists emis_meal_check_notification on public.emis_meal_checks;
create trigger emis_meal_check_notification after insert on public.emis_meal_checks for each row execute function public.emis_notify_meal_check();

create or replace function public.emis_record_workflow_history()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$ begin
  if tg_table_name='emis_learner_cases' then insert into public.emis_learner_case_history(case_id,actor_staff_id,before_record,after_record) values(new.case_id,public.emis_current_staff_id(),case when tg_op='UPDATE' then to_jsonb(old) else null end,to_jsonb(new));
  elsif tg_table_name='emis_technical_referrals' then insert into public.emis_referral_history(referral_id,actor_staff_id,before_record,after_record) values(new.referral_id,public.emis_current_staff_id(),case when tg_op='UPDATE' then to_jsonb(old) else null end,to_jsonb(new));
  elsif tg_table_name='emis_enterprise_requests' then insert into public.emis_enterprise_history(request_id,actor_staff_id,before_record,after_record) values(new.request_id,public.emis_current_staff_id(),case when tg_op='UPDATE' then to_jsonb(old) else null end,to_jsonb(new)); end if;
  return new;
end $$;
drop trigger if exists emis_learner_case_history_record on public.emis_learner_cases;
create trigger emis_learner_case_history_record after insert or update on public.emis_learner_cases for each row execute function public.emis_record_workflow_history();
drop trigger if exists emis_referral_history_record on public.emis_technical_referrals;
create trigger emis_referral_history_record after insert or update on public.emis_technical_referrals for each row execute function public.emis_record_workflow_history();
drop trigger if exists emis_enterprise_history_record on public.emis_enterprise_requests;
create trigger emis_enterprise_history_record after insert or update on public.emis_enterprise_requests for each row execute function public.emis_record_workflow_history();

create or replace function public.emis_guard_deliverable()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$ begin
  if coalesce((select auth.jwt()->>'aal'),'aal1')<>'aal2' or not public.emis_has_permission('content.assign') then raise exception 'Content assignment authority is not configured' using errcode='42501'; end if;
  if tg_op='INSERT' then new.status:='assigned'; new.output_version:=null; new.updated_at:=now(); return new; end if;
  raise exception 'Deliverable progress must be recorded as a new version with review history' using errcode='42501';
end $$;
drop trigger if exists emis_deliverable_guard on public.emis_content_deliverables;
create trigger emis_deliverable_guard before insert or update on public.emis_content_deliverables for each row execute function public.emis_guard_deliverable();

create or replace function public.emis_guard_leave_request()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$ begin
  if coalesce((select auth.jwt()->>'aal'),'aal1')<>'aal2' or new.staff_id<>public.emis_current_staff_id() then raise exception 'Two-factor authenticated staff identity required' using errcode='42501'; end if;
  if tg_op='INSERT' then new.status:='submitted'; return new; end if;
  raise exception 'Leave decisions and amendments require configured authority' using errcode='42501';
end $$;
drop trigger if exists emis_leave_request_guard on public.emis_leave_requests;
create trigger emis_leave_request_guard before insert or update on public.emis_leave_requests for each row execute function public.emis_guard_leave_request();

create or replace function public.emis_guard_attendance_record()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$ begin
  if coalesce((select auth.jwt()->>'aal'),'aal1')<>'aal2' or new.recorded_by_staff_id<>public.emis_current_staff_id() then raise exception 'Two-factor authenticated staff identity required' using errcode='42501'; end if;
  if tg_op='INSERT' then
    if new.staff_id<>public.emis_current_staff_id() and not public.emis_has_permission('attendance.record','ADMIN',null,null) then raise exception 'Attendance recording authority is not configured' using errcode='42501'; end if;
    return new;
  end if;
  raise exception 'Attendance records are append-only' using errcode='42501';
end $$;
drop trigger if exists emis_attendance_guard on public.emis_attendance_records;
create trigger emis_attendance_guard before insert or update on public.emis_attendance_records for each row execute function public.emis_guard_attendance_record();

-- Private, versioned work evidence. No public bucket or unauthenticated link.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('emis-evidence','emis-evidence',false,25000000,null)
on conflict (id) do update set public=false, file_size_limit=25000000;

alter table public.emis_staff enable row level security;
alter table public.emis_staff_role_assignments enable row level security;
alter table public.emis_staff_auth_bindings enable row level security;
alter table public.emis_access_grants enable row level security;
alter table public.emis_work_items enable row level security;
alter table public.emis_work_history enable row level security;
alter table public.emis_work_comments enable row level security;
alter table public.emis_notifications enable row level security;
alter table public.emis_work_evidence enable row level security;
alter table public.emis_applications enable row level security;
alter table public.emis_application_shares enable row level security;
alter table public.emis_application_history enable row level security;
alter table public.emis_enrollment_decisions enable row level security;
alter table public.emis_learners enable row level security;
alter table public.emis_learner_cases enable row level security;
alter table public.emis_learner_interactions enable row level security;
alter table public.emis_technical_referrals enable row level security;
alter table public.emis_financial_requests enable row level security;
alter table public.emis_financial_reviews enable row level security;
alter table public.emis_leave_requests enable row level security;
alter table public.emis_enterprise_requests enable row level security;
alter table public.emis_programme_activities enable row level security;
alter table public.emis_meal_checks enable row level security;
alter table public.emis_learner_case_history enable row level security;
alter table public.emis_referral_history enable row level security;
alter table public.emis_enterprise_history enable row level security;
alter table public.emis_content_items enable row level security;
alter table public.emis_content_deliverables enable row level security;
alter table public.emis_attendance_records enable row level security;

drop policy if exists emis_staff_self_or_granted_read on public.emis_staff;
create policy emis_staff_self_or_granted_read on public.emis_staff for select to authenticated
using (staff_id=public.emis_current_staff_id() or public.emis_has_permission('staff.directory.read',department_code,region,null));
drop policy if exists emis_staff_roles_self_read on public.emis_staff_role_assignments;
create policy emis_staff_roles_self_read on public.emis_staff_role_assignments for select to authenticated
using (staff_id=public.emis_current_staff_id());
drop policy if exists emis_auth_binding_self_read on public.emis_staff_auth_bindings;
create policy emis_auth_binding_self_read on public.emis_staff_auth_bindings for select to authenticated
using (auth_user_id=(select auth.uid()));
drop policy if exists emis_access_grants_self_read on public.emis_access_grants;
create policy emis_access_grants_self_read on public.emis_access_grants for select to authenticated
using (staff_id=public.emis_current_staff_id());

drop policy if exists emis_work_read on public.emis_work_items;
create policy emis_work_read on public.emis_work_items for select to authenticated
using (public.emis_can_read_work(owner_staff_id,assigned_to_staff_id,created_by_staff_id,department_code,region,category));
drop policy if exists emis_work_insert on public.emis_work_items;
create policy emis_work_insert on public.emis_work_items for insert to authenticated
with check (created_by_staff_id=public.emis_current_staff_id() and public.emis_can_create_work(department_code,region,category) and related_type is distinct from 'content_item');
drop policy if exists emis_work_update on public.emis_work_items;
create policy emis_work_update on public.emis_work_items for update to authenticated
using (public.emis_can_edit_work(owner_staff_id,assigned_to_staff_id,created_by_staff_id,department_code,region,category))
with check (public.emis_can_read_work(owner_staff_id,assigned_to_staff_id,created_by_staff_id,department_code,region,category));

drop policy if exists emis_history_read on public.emis_work_history;
create policy emis_history_read on public.emis_work_history for select to authenticated
using (public.emis_can_read_work_id(work_id));
drop policy if exists emis_comments_read on public.emis_work_comments;
create policy emis_comments_read on public.emis_work_comments for select to authenticated
using (public.emis_can_read_work_id(work_id));
drop policy if exists emis_comments_insert on public.emis_work_comments;
create policy emis_comments_insert on public.emis_work_comments for insert to authenticated
with check (author_staff_id=public.emis_current_staff_id() and public.emis_can_read_work_id(work_id));
drop policy if exists emis_notifications_read on public.emis_notifications;
create policy emis_notifications_read on public.emis_notifications for select to authenticated
using (recipient_staff_id=public.emis_current_staff_id());
drop policy if exists emis_evidence_read on public.emis_work_evidence;
create policy emis_evidence_read on public.emis_work_evidence for select to authenticated
using (public.emis_can_read_work_id(work_id));
drop policy if exists emis_evidence_insert on public.emis_work_evidence;
create policy emis_evidence_insert on public.emis_work_evidence for insert to authenticated
with check (uploaded_by_staff_id=public.emis_current_staff_id() and public.emis_can_edit_work_id(work_id));

drop policy if exists emis_application_read on public.emis_applications;
create policy emis_application_read on public.emis_applications for select to authenticated
using (created_by_staff_id=public.emis_current_staff_id() or exists(select 1 from public.emis_application_shares s where s.application_id=emis_applications.application_id and s.staff_id=public.emis_current_staff_id()) or public.emis_has_permission('enrollment.decide','VLC',null,null));
drop policy if exists emis_application_create on public.emis_applications;
create policy emis_application_create on public.emis_applications for insert to authenticated
with check (created_by_staff_id=public.emis_current_staff_id() and public.emis_has_permission('recruitment.create'));
drop policy if exists emis_application_share_self on public.emis_application_shares;
create policy emis_application_share_self on public.emis_application_shares for select to authenticated
using (staff_id=public.emis_current_staff_id());
drop policy if exists emis_application_history_read on public.emis_application_history;
create policy emis_application_history_read on public.emis_application_history for select to authenticated
using (exists(select 1 from public.emis_applications a where a.application_id=emis_application_history.application_id and (a.created_by_staff_id=public.emis_current_staff_id() or exists(select 1 from public.emis_application_shares s where s.application_id=a.application_id and s.staff_id=public.emis_current_staff_id()) or public.emis_has_permission('enrollment.decide','VLC',null,null))));
drop policy if exists emis_enrollment_read on public.emis_enrollment_decisions;
create policy emis_enrollment_read on public.emis_enrollment_decisions for select to authenticated
using (public.emis_has_permission('enrollment.decide','VLC',null,null));
drop policy if exists emis_learner_read on public.emis_learners;
create policy emis_learner_read on public.emis_learners for select to authenticated
using (public.emis_has_permission('learner.read','VLC',null,null) or exists(select 1 from public.emis_learner_cases c where c.learner_id=emis_learners.learner_id and (c.created_by_staff_id=public.emis_current_staff_id() or c.assigned_to_staff_id=public.emis_current_staff_id())));
drop policy if exists emis_case_read on public.emis_learner_cases;
create policy emis_case_read on public.emis_learner_cases for select to authenticated
using (created_by_staff_id=public.emis_current_staff_id() or assigned_to_staff_id=public.emis_current_staff_id() or public.emis_has_permission('engagement.read','VLC',null,null));
drop policy if exists emis_case_create on public.emis_learner_cases;
create policy emis_case_create on public.emis_learner_cases for insert to authenticated
with check (created_by_staff_id=public.emis_current_staff_id() and public.emis_has_permission('engagement.create','VLC',null,null));
drop policy if exists emis_case_update on public.emis_learner_cases;
create policy emis_case_update on public.emis_learner_cases for update to authenticated
using (created_by_staff_id=public.emis_current_staff_id() or assigned_to_staff_id=public.emis_current_staff_id() or public.emis_has_permission('engagement.assign','VLC',null,null))
with check (public.emis_has_permission('engagement.assign','VLC',null,null) or created_by_staff_id=public.emis_current_staff_id() or assigned_to_staff_id=public.emis_current_staff_id());
drop policy if exists emis_learner_case_history_read on public.emis_learner_case_history;
create policy emis_learner_case_history_read on public.emis_learner_case_history for select to authenticated
using (exists(select 1 from public.emis_learner_cases c where c.case_id=emis_learner_case_history.case_id and (c.created_by_staff_id=public.emis_current_staff_id() or c.assigned_to_staff_id=public.emis_current_staff_id() or public.emis_has_permission('engagement.read','VLC',null,null))));
drop policy if exists emis_interaction_read on public.emis_learner_interactions;
create policy emis_interaction_read on public.emis_learner_interactions for select to authenticated
using (exists(select 1 from public.emis_learner_cases c where c.case_id=emis_learner_interactions.case_id and (c.created_by_staff_id=public.emis_current_staff_id() or c.assigned_to_staff_id=public.emis_current_staff_id() or public.emis_has_permission('engagement.read','VLC',null,null))));
drop policy if exists emis_interaction_create on public.emis_learner_interactions;
create policy emis_interaction_create on public.emis_learner_interactions for insert to authenticated
with check (recorded_by_staff_id=public.emis_current_staff_id() and exists(select 1 from public.emis_learner_cases c where c.case_id=emis_learner_interactions.case_id and (c.created_by_staff_id=public.emis_current_staff_id() or c.assigned_to_staff_id=public.emis_current_staff_id() or public.emis_has_permission('engagement.read','VLC',null,null))));
drop policy if exists emis_referral_read on public.emis_technical_referrals;
create policy emis_referral_read on public.emis_technical_referrals for select to authenticated
using (created_by_staff_id=public.emis_current_staff_id() or assigned_to_staff_id=public.emis_current_staff_id() or public.emis_has_permission('technical.read','VLC',null,null));
drop policy if exists emis_referral_create on public.emis_technical_referrals;
create policy emis_referral_create on public.emis_technical_referrals for insert to authenticated
with check (created_by_staff_id=public.emis_current_staff_id() and public.emis_has_permission('technical.referral.create','VLC',null,null));
drop policy if exists emis_referral_update on public.emis_technical_referrals;
create policy emis_referral_update on public.emis_technical_referrals for update to authenticated
using (assigned_to_staff_id=public.emis_current_staff_id() or public.emis_has_permission('technical.update','VLC',null,null))
with check (assigned_to_staff_id=public.emis_current_staff_id() or public.emis_has_permission('technical.update','VLC',null,null));
drop policy if exists emis_referral_history_read on public.emis_referral_history;
create policy emis_referral_history_read on public.emis_referral_history for select to authenticated
using (exists(select 1 from public.emis_technical_referrals r where r.referral_id=emis_referral_history.referral_id and (r.created_by_staff_id=public.emis_current_staff_id() or r.assigned_to_staff_id=public.emis_current_staff_id() or public.emis_has_permission('technical.read','VLC',null,null))));

drop policy if exists emis_financial_request_read on public.emis_financial_requests;
create policy emis_financial_request_read on public.emis_financial_requests for select to authenticated
using (requester_staff_id=public.emis_current_staff_id() or public.emis_has_permission('finance.read','FINANCE',null,null));
drop policy if exists emis_financial_request_insert on public.emis_financial_requests;
create policy emis_financial_request_insert on public.emis_financial_requests for insert to authenticated
with check (requester_staff_id=public.emis_current_staff_id() and public.emis_has_permission('finance.request.submit',null,null,null));
drop policy if exists emis_financial_review_read on public.emis_financial_reviews;
create policy emis_financial_review_read on public.emis_financial_reviews for select to authenticated
using (public.emis_has_permission('finance.read','FINANCE',null,null) or exists(select 1 from public.emis_financial_requests r where r.request_id=emis_financial_reviews.request_id and r.requester_staff_id=public.emis_current_staff_id()));
drop policy if exists emis_leave_self_read on public.emis_leave_requests;
create policy emis_leave_self_read on public.emis_leave_requests for select to authenticated
using (staff_id=public.emis_current_staff_id());
drop policy if exists emis_leave_self_insert on public.emis_leave_requests;
create policy emis_leave_self_insert on public.emis_leave_requests for insert to authenticated
with check (staff_id=public.emis_current_staff_id());
drop policy if exists emis_enterprise_read on public.emis_enterprise_requests;
create policy emis_enterprise_read on public.emis_enterprise_requests for select to authenticated
using ((created_by_staff_id=public.emis_current_staff_id() or assigned_to_staff_id=public.emis_current_staff_id()) and (public.emis_current_dashboard_key()<>'afripads_operations' or request_type='afripads') or public.emis_has_permission('enterprise.read','ENTERPRISE',null,null));
drop policy if exists emis_enterprise_insert on public.emis_enterprise_requests;
create policy emis_enterprise_insert on public.emis_enterprise_requests for insert to authenticated
with check (created_by_staff_id=public.emis_current_staff_id() and public.emis_has_permission('enterprise.request.create','ENTERPRISE',null,null));
drop policy if exists emis_enterprise_update on public.emis_enterprise_requests;
create policy emis_enterprise_update on public.emis_enterprise_requests for update to authenticated
using (created_by_staff_id=public.emis_current_staff_id() or assigned_to_staff_id=public.emis_current_staff_id() or public.emis_has_permission('enterprise.assign','ENTERPRISE',null,null) or public.emis_has_permission('enterprise.fulfilment.update','ENTERPRISE',null,null))
with check (created_by_staff_id=public.emis_current_staff_id() or assigned_to_staff_id=public.emis_current_staff_id() or public.emis_has_permission('enterprise.assign','ENTERPRISE',null,null) or public.emis_has_permission('enterprise.fulfilment.update','ENTERPRISE',null,null));
drop policy if exists emis_enterprise_history_read on public.emis_enterprise_history;
create policy emis_enterprise_history_read on public.emis_enterprise_history for select to authenticated
using (exists(select 1 from public.emis_enterprise_requests r where r.request_id=emis_enterprise_history.request_id and (r.created_by_staff_id=public.emis_current_staff_id() or r.assigned_to_staff_id=public.emis_current_staff_id() or public.emis_has_permission('enterprise.read','ENTERPRISE',null,null))));
drop policy if exists emis_programme_read on public.emis_programme_activities;
create policy emis_programme_read on public.emis_programme_activities for select to authenticated
using (submitted_by_staff_id=public.emis_current_staff_id() or public.emis_has_permission('programme.read',department_code,region,null) or public.emis_has_permission('meal.check',department_code,region,null));
drop policy if exists emis_programme_insert on public.emis_programme_activities;
create policy emis_programme_insert on public.emis_programme_activities for insert to authenticated
with check (submitted_by_staff_id=public.emis_current_staff_id() and public.emis_has_permission('programme.create',department_code,region,null));
drop policy if exists emis_meal_check_read on public.emis_meal_checks;
create policy emis_meal_check_read on public.emis_meal_checks for select to authenticated
using (checked_by_staff_id=public.emis_current_staff_id() or public.emis_has_permission('meal.read',null,null,null) or exists(select 1 from public.emis_programme_activities a where a.activity_id=emis_meal_checks.activity_id and a.submitted_by_staff_id=public.emis_current_staff_id()));
drop policy if exists emis_meal_check_insert on public.emis_meal_checks;
create policy emis_meal_check_insert on public.emis_meal_checks for insert to authenticated
with check (checked_by_staff_id=public.emis_current_staff_id() and (public.emis_has_permission('meal.check','FARM_STEW',null,null) or exists(select 1 from public.emis_programme_activities a where a.activity_id=emis_meal_checks.activity_id and a.submitted_by_staff_id=public.emis_current_staff_id())));
drop policy if exists emis_content_read on public.emis_content_items;
create policy emis_content_read on public.emis_content_items for select to authenticated
using (requested_by_staff_id=public.emis_current_staff_id() or exists(select 1 from public.emis_content_deliverables d where d.content_id=emis_content_items.content_id and d.assigned_to_staff_id=public.emis_current_staff_id()) or public.emis_has_permission('content.read',null,null,null));
drop policy if exists emis_content_insert on public.emis_content_items;
create policy emis_content_insert on public.emis_content_items for insert to authenticated
with check (requested_by_staff_id=public.emis_current_staff_id() and public.emis_has_permission('content.create',(select s.department_code from public.emis_staff s where s.staff_id=public.emis_current_staff_id()),null,null));
drop policy if exists emis_deliverable_read on public.emis_content_deliverables;
create policy emis_deliverable_read on public.emis_content_deliverables for select to authenticated
using (assigned_to_staff_id=public.emis_current_staff_id() or public.emis_has_permission('content.read',null,null,null));
drop policy if exists emis_deliverable_insert on public.emis_content_deliverables;
create policy emis_deliverable_insert on public.emis_content_deliverables for insert to authenticated
with check (public.emis_has_permission('content.assign',null,null,null));
drop policy if exists emis_attendance_self_read on public.emis_attendance_records;
create policy emis_attendance_self_read on public.emis_attendance_records for select to authenticated
using (staff_id=public.emis_current_staff_id() or public.emis_has_permission('attendance.read','ADMIN',null,null));
drop policy if exists emis_attendance_record_insert on public.emis_attendance_records;
create policy emis_attendance_record_insert on public.emis_attendance_records for insert to authenticated
with check (recorded_by_staff_id=public.emis_current_staff_id() and (staff_id=public.emis_current_staff_id() or public.emis_has_permission('attendance.record','ADMIN',null,null)));

drop policy if exists emis_evidence_storage_read on storage.objects;
create policy emis_evidence_storage_read on storage.objects for select to authenticated
using (bucket_id='emis-evidence' and (select auth.jwt()->>'aal')='aal2' and case when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then public.emis_can_read_work_id(split_part(name,'/',1)::uuid) else false end);
drop policy if exists emis_evidence_storage_insert on storage.objects;
create policy emis_evidence_storage_insert on storage.objects for insert to authenticated
with check (bucket_id='emis-evidence' and (select auth.jwt()->>'aal')='aal2' and case when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then public.emis_can_edit_work_id(split_part(name,'/',1)::uuid) else false end);

grant usage on schema public to authenticated;
grant select on public.emis_staff,public.emis_staff_role_assignments,public.emis_staff_auth_bindings,public.emis_access_grants,
  public.emis_work_items,public.emis_work_history,public.emis_work_comments,public.emis_notifications,public.emis_work_evidence,
  public.emis_applications,public.emis_application_shares,public.emis_application_history,public.emis_enrollment_decisions,public.emis_learners,
  public.emis_learner_cases,public.emis_learner_interactions,public.emis_technical_referrals,
  public.emis_financial_requests,public.emis_financial_reviews,public.emis_leave_requests,public.emis_enterprise_requests,
  public.emis_programme_activities,public.emis_meal_checks,public.emis_content_items,public.emis_content_deliverables,public.emis_attendance_records to authenticated;
grant insert,update on public.emis_work_items,public.emis_work_comments,public.emis_work_evidence,
  public.emis_applications,public.emis_learner_cases,public.emis_learner_interactions,public.emis_technical_referrals,
  public.emis_financial_requests,public.emis_leave_requests,public.emis_enterprise_requests,
  public.emis_programme_activities,public.emis_meal_checks,public.emis_content_items,public.emis_content_deliverables,public.emis_attendance_records to authenticated;
revoke insert,update on public.emis_content_deliverables from authenticated;
revoke all on public.emis_staff,public.emis_staff_role_assignments,public.emis_staff_auth_bindings,public.emis_access_grants,
  public.emis_work_history,public.emis_application_shares,public.emis_enrollment_decisions,public.emis_learners from anon,authenticated;
grant select on public.emis_staff_role_assignments,public.emis_staff_auth_bindings,public.emis_access_grants,public.emis_work_history,public.emis_application_shares,public.emis_enrollment_decisions,public.emis_learners to authenticated;
grant select on public.emis_staff,public.emis_application_history to authenticated;
grant select on public.emis_learner_case_history,public.emis_referral_history,public.emis_enterprise_history to authenticated;
grant execute on function public.emis_current_staff_id() to authenticated;
grant execute on function public.emis_current_dashboard_key() to authenticated;
grant execute on function public.emis_has_permission(text,text,text,text) to authenticated;
grant execute on function public.emis_can_create_work(text,text,text) to authenticated;
grant execute on function public.emis_can_read_work(text,text,text,text,text,text) to authenticated;
grant execute on function public.emis_can_edit_work(text,text,text,text,text,text) to authenticated;
grant execute on function public.emis_can_read_work_id(uuid) to authenticated;
grant execute on function public.emis_can_edit_work_id(uuid) to authenticated;
grant execute on function public.emis_record_enrollment_decision(uuid,text,text,uuid) to authenticated;
grant execute on function public.emis_update_application(uuid,text,text,integer) to authenticated;
grant execute on function public.emis_mark_notification_read(uuid) to authenticated;
grant execute on function public.emis_record_financial_action(uuid,text,text,uuid,integer,text) to authenticated;
grant execute on function public.emis_create_content_deliverable(uuid,uuid,text,text,text) to authenticated;
grant execute on function public.emis_link_enterprise_financial_request(uuid,uuid,integer) to authenticated;
revoke all on function public.emis_current_staff_id() from public,anon;
revoke all on function public.emis_current_dashboard_key() from public,anon;
revoke all on function public.emis_has_permission(text,text,text,text) from public,anon;
revoke all on function public.emis_can_create_work(text,text,text) from public,anon;
revoke all on function public.emis_can_read_work(text,text,text,text,text,text) from public,anon;
revoke all on function public.emis_can_edit_work(text,text,text,text,text,text) from public,anon;
revoke all on function public.emis_can_read_work_id(uuid) from public,anon;
revoke all on function public.emis_can_edit_work_id(uuid) from public,anon;
revoke all on function public.emis_record_enrollment_decision(uuid,text,text,uuid) from public,anon;
revoke all on function public.emis_update_application(uuid,text,text,integer) from public,anon;
revoke all on function public.emis_mark_notification_read(uuid) from public,anon;
revoke all on function public.emis_record_financial_action(uuid,text,text,uuid,integer,text) from public,anon;
revoke all on function public.emis_create_content_deliverable(uuid,uuid,text,text,text) from public,anon;
revoke all on function public.emis_link_enterprise_financial_request(uuid,uuid,integer) from public,anon;

do $$ declare t text; begin
  foreach t in array array['emis_staff','emis_staff_role_assignments','emis_staff_auth_bindings','emis_access_grants','emis_work_items','emis_work_history','emis_work_comments','emis_notifications','emis_work_evidence','emis_applications','emis_application_shares','emis_application_history','emis_enrollment_decisions','emis_learners','emis_learner_cases','emis_learner_interactions','emis_technical_referrals','emis_financial_requests','emis_financial_reviews','emis_leave_requests','emis_enterprise_requests','emis_programme_activities','emis_meal_checks','emis_learner_case_history','emis_referral_history','emis_enterprise_history','emis_content_items','emis_content_deliverables','emis_attendance_records'] loop
    execute format('revoke all on table public.%I from anon',t);
  end loop;
end $$;

-- MFA is enforced by RLS as well as the UI/API. An aal1 JWT cannot read even
-- the staff directory or profile binding.
do $$ declare t text; begin
  foreach t in array array['emis_staff','emis_staff_role_assignments','emis_staff_auth_bindings','emis_access_grants','emis_work_items','emis_work_history','emis_work_comments','emis_notifications','emis_work_evidence','emis_applications','emis_application_shares','emis_application_history','emis_enrollment_decisions','emis_learners','emis_learner_cases','emis_learner_interactions','emis_technical_referrals','emis_financial_requests','emis_financial_reviews','emis_leave_requests','emis_enterprise_requests','emis_programme_activities','emis_meal_checks','emis_learner_case_history','emis_referral_history','emis_enterprise_history','emis_content_items','emis_content_deliverables','emis_attendance_records'] loop
    execute format('drop policy if exists %I on public.%I', 'emis_require_aal2_'||t, t);
    execute format('create policy %I on public.%I as restrictive for all to authenticated using ((select auth.jwt()->>''aal'') = ''aal2'') with check ((select auth.jwt()->>''aal'') = ''aal2'')', 'emis_require_aal2_'||t, t);
  end loop;
end $$;
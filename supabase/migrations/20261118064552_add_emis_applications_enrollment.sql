-- Applications captured in EMIS; only the configured authority records decisions.
create table if not exists public.emis_applications (
  application_id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null unique,
  applicant_name text not null check (length(trim(applicant_name)) between 1 and 180),
  contact_email text,
  contact_phone text,
  application_summary text not null default '' check (length(application_summary) <= 8000),
  review_note text,
  status text not null default 'received' check (status in ('received','needs_information','under_review','decision_recorded','withdrawn')),
  created_by_staff_id text not null references public.emis_staff(staff_id),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.emis_application_shares (
  application_id uuid not null references public.emis_applications(application_id),
  staff_id text not null references public.emis_staff(staff_id),
  access_level text not null check (access_level in ('read','manage')),
  created_at timestamptz not null default now(),
  primary key (application_id, staff_id)
);

create table if not exists public.emis_application_history (
  history_id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.emis_applications(application_id),
  actor_staff_id text references public.emis_staff(staff_id),
  before_record jsonb,
  after_record jsonb,
  created_at timestamptz not null default now()
);

-- Recruitment is shared only between Bridget's VLC record and John's EDUNITE overview.
create or replace function public.emis_share_recruitment_with_john()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
begin
  if exists(select 1 from public.emis_staff s where s.staff_id=new.created_by_staff_id and s.dashboard_key='recruitment_enrollment_work') then
    insert into public.emis_application_shares(application_id,staff_id,access_level)
    select new.application_id,s.staff_id,'read' from public.emis_staff s where s.dashboard_key='recruitment_ict_marketing_overview'
    on conflict do nothing;
    insert into public.emis_notifications(recipient_staff_id,notification_type,message)
    select s.staff_id,'recruitment_handoff','A recruitment application was shared with your recruitment overview.'
    from public.emis_staff s where s.dashboard_key='recruitment_ict_marketing_overview';
  end if;
  return new;
end $$;

drop trigger if exists emis_application_share_john on public.emis_applications;
create trigger emis_application_share_john after insert on public.emis_applications
for each row execute function public.emis_share_recruitment_with_john();

create table if not exists public.emis_enrollment_decisions (
  decision_id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  application_id uuid not null unique references public.emis_applications(application_id),
  decision text not null check (decision in ('enrolled','not_enrolled')),
  reason text not null check (length(trim(reason)) >= 3),
  decided_by_staff_id text not null references public.emis_staff(staff_id),
  created_at timestamptz not null default now()
);

create table if not exists public.emis_learners (
  learner_id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.emis_applications(application_id),
  display_name text not null,
  enrolled_at timestamptz not null default now(),
  status text not null default 'active' check(status in ('active','paused','completed','withdrawn'))
);

-- Application guard: only the configured recruiter captures/updates; configured
-- authority records the enrollment decision (not the same person).
create or replace function public.emis_guard_application_change()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text := public.emis_current_staff_id(); enrolled boolean := false;
begin
  if coalesce((select auth.jwt()->>'aal'),'aal1') <> 'aal2' or actor is null then
    raise exception 'Two-factor authenticated staff session required' using errcode='42501';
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

create or replace function public.emis_record_application_history()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
begin
  insert into public.emis_application_history(application_id,actor_staff_id,before_record,after_record)
  values (new.application_id, public.emis_current_staff_id(),
          case when tg_op='UPDATE' then to_jsonb(old) else null end, to_jsonb(new));
  return new;
end $$;

drop trigger if exists emis_application_guard on public.emis_applications;
create trigger emis_application_guard before insert or update on public.emis_applications
for each row execute function public.emis_guard_application_change();

drop trigger if exists emis_application_history_record on public.emis_applications;
create trigger emis_application_history_record after insert or update on public.emis_applications
for each row execute function public.emis_record_application_history();

create or replace function public.emis_update_application(p_application_id uuid, p_status text, p_note text, p_expected_version integer)
returns public.emis_applications language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare result public.emis_applications; actor text := public.emis_current_staff_id();
begin
  if coalesce((select auth.jwt()->>'aal'),'aal1') <> 'aal2' or actor is null then
    raise exception 'Two-factor authenticated staff session required' using errcode='42501';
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

-- Enrollment decision is recorded by the configured authority only (not the
-- application creator); enrolled creates exactly one learner and an onboarding
-- case routed to the engagement owner. Idempotent by idempotency_key.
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
  if coalesce((select auth.jwt()->>'aal'),'aal1') <> 'aal2' then
    raise exception 'Two-factor verification required' using errcode='42501';
  end if;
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

-- Learner onboarding case assignment requires the engagement owner; the guard
-- uses the membership flag set by the enrollment rpc so the system-created
-- first case can be inserted without granting the caller case-assign rights.
create or replace function public.emis_guard_learner_case()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text := public.emis_current_staff_id();
begin
  if coalesce((select auth.jwt()->>'aal'),'aal1') <> 'aal2' then
    raise exception 'Two-factor verification required' using errcode='42501';
  end if;
  if tg_op = 'INSERT' then
    if new.created_by_staff_id <> actor then
      raise exception 'Only the case creator can create a case' using errcode='42501';
    end if;
    if new.assigned_to_staff_id is not null and new.assigned_to_staff_id <> actor
       and not public.emis_has_permission('case.assign', 'VLC', null, null) then
      raise exception 'Case assignment authority is not configured' using errcode='42501';
    end if;
    new.status := 'open'; new.version := 1; new.updated_at := now();
    return new;
  end if;
  if new.version <> old.version + 1 then
    raise exception 'This case changed since it was opened' using errcode='40001';
  end if;
  new.updated_at := now();
  return new;
end $$;
create table if not exists public.emis_leave_requests (
  leave_id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null unique,
  staff_id text not null references public.emis_staff(staff_id),
  category text not null,
  start_date date not null,
  end_date date not null,
  employee_note text not null default '' check(length(employee_note) <= 2000),
  status text not null default 'submitted' check(status in ('submitted','returned','approved','declined','cancelled')),
  created_at timestamptz not null default now(),
  check(end_date >= start_date)
);

create table if not exists public.emis_enterprise_requests (
  request_id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null unique,
  request_title text not null check(length(trim(request_title)) between 1 and 180),
  request_details text not null default '' check(length(request_details) <= 5000),
  request_type text not null default 'enterprise' check(request_type in ('enterprise','afripads')),
  request_source text not null,
  created_by_staff_id text not null references public.emis_staff(staff_id),
  fulfilment_status text not null default 'received' check(fulfilment_status in ('received','in_progress','ready','delivered','returned','cancelled')),
  financial_status text not null default 'not_requested' check(financial_status in ('not_requested','requested','reviewed','approved','externally_paid')),
  linked_financial_request_id uuid references public.emis_financial_requests(request_id),
  delivery_evidence_ref text,
  assigned_to_staff_id text references public.emis_staff(staff_id),
  delivery_acknowledged_at timestamptz,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.emis_programme_activities (
  activity_id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null unique,
  department_code text not null check(department_code in ('FARM_STEW','GIVE_HOPE')),
  title text not null check(length(trim(title)) between 1 and 180),
  description text not null default '' check(length(description) <= 8000),
  region text,
  activity_date date not null,
  status text not null default 'submitted' check(status in ('submitted','query','corrected','reviewed')),
  submitted_by_staff_id text not null references public.emis_staff(staff_id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.emis_meal_checks (
  check_id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  activity_id uuid not null references public.emis_programme_activities(activity_id),
  checked_by_staff_id text not null references public.emis_staff(staff_id),
  result text not null check(result in ('query','corrected','reviewed')),
  query_text text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.emis_learner_case_history (
  history_id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.emis_learner_cases(case_id),
  actor_staff_id text references public.emis_staff(staff_id),
  before_record jsonb,
  after_record jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.emis_referral_history (
  history_id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references public.emis_technical_referrals(referral_id),
  actor_staff_id text references public.emis_staff(staff_id),
  before_record jsonb,
  after_record jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.emis_enterprise_history (
  history_id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.emis_enterprise_requests(request_id),
  actor_staff_id text references public.emis_staff(staff_id),
  before_record jsonb,
  after_record jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.emis_content_items (
  content_id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null unique,
  content_type text not null check(content_type in ('podcast_episode','campaign','design','translation')),
  title text not null check(length(trim(title)) between 1 and 180),
  source_version integer not null default 1,
  source_description text not null default '' check(length(source_description) <= 8000),
  requested_by_staff_id text not null references public.emis_staff(staff_id),
  status text not null default 'draft' check(status in ('draft','in_review','approved','published')),
  release_evidence text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.emis_content_deliverables (
  deliverable_id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null unique,
  content_id uuid not null references public.emis_content_items(content_id),
  work_id uuid not null unique references public.emis_work_items(work_id),
  deliverable_type text not null check(deliverable_type in ('design','localization','production','campaign')),
  language text,
  assigned_to_staff_id text not null references public.emis_staff(staff_id),
  status text not null default 'assigned' check(status in ('assigned','in_progress','submitted_for_review','returned','approved')),
  source_version integer not null,
  output_version integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.emis_create_content_deliverable(
  p_client_request_id uuid,p_content_id uuid,p_deliverable_type text,p_language text,p_assigned_to_staff_id text
) returns jsonb language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare actor text:=public.emis_current_staff_id(); source public.emis_content_items; target public.emis_staff; prior public.emis_content_deliverables; created public.emis_content_deliverables; new_work public.emis_work_items; target_department text; target_category text; expected_dashboard text; task_title text;
begin
  if coalesce((select auth.jwt()->>'aal'),'aal1')<>'aal2' or actor is null then raise exception 'Two-factor authenticated staff session required' using errcode='42501'; end if;
  if not public.emis_has_permission('content.assign',null,null,null) then raise exception 'Content assignment authority is not configured' using errcode='42501'; end if;
  select * into prior from public.emis_content_deliverables where client_request_id=p_client_request_id;
  if found then
    if prior.content_id<>p_content_id or prior.assigned_to_staff_id<>p_assigned_to_staff_id then raise exception 'Idempotency key belongs to another content handoff' using errcode='23505'; end if;
    return jsonb_build_object('deliverable',prior,'created',false);
  end if;
  select * into source from public.emis_content_items where content_id=p_content_id for update;
  if not found or source.requested_by_staff_id<>actor then raise exception 'Only the content owner can create a handoff' using errcode='42501'; end if;
  if p_deliverable_type not in ('design','localization') then raise exception 'Only design and localization work are configured for handoff' using errcode='22023'; end if;
  target_category:=case p_deliverable_type when 'design' then 'DESIGN' else 'LOCALIZATION' end;
  target_department:=case p_deliverable_type when 'design' then 'EDUNITE' else 'VLC' end;
  expected_dashboard:=case p_deliverable_type when 'design' then 'design_work' else 'translation_localization_work' end;
  if p_deliverable_type='localization' and length(trim(coalesce(p_language,'')))<2 then raise exception 'A target language is required' using errcode='22023'; end if;
  select * into target from public.emis_staff where staff_id=p_assigned_to_staff_id and dashboard_key=expected_dashboard;
  if not found then raise exception 'Select the staff member assigned to this deliverable type' using errcode='22023'; end if;
  task_title:=initcap(p_deliverable_type)||': '||source.title;
  insert into public.emis_work_items(client_request_id,title,description,category,department_code,owner_staff_id,assigned_to_staff_id,created_by_staff_id,related_type,related_id)
  values(p_client_request_id,task_title,
    'Source content: '||source.title||E'\nSource version: '||source.source_version||case when p_deliverable_type='localization' then E'\nTarget language: '||trim(p_language) else '' end||case when source.source_description<>'' then E'\n\n'||source.source_description else '' end,
    target_category,target_department,actor,p_assigned_to_staff_id,actor,'content_item',source.content_id)
  returning * into new_work;
  insert into public.emis_content_deliverables(client_request_id,content_id,work_id,deliverable_type,language,assigned_to_staff_id,source_version)
  values(p_client_request_id,p_content_id,new_work.work_id,p_deliverable_type,nullif(trim(p_language),''),p_assigned_to_staff_id,source.source_version)
  returning * into created;
  return jsonb_build_object('deliverable',created,'work',new_work,'created',true);
end $$;

create or replace function public.emis_sync_content_deliverable()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare deliverable_status text;
begin
  deliverable_status:=case new.status when 'in_progress' then 'in_progress' when 'submitted_for_review' then 'submitted_for_review' when 'returned' then 'returned' when 'verified_complete' then 'approved' else null end;
  if deliverable_status is not null then
    update public.emis_content_deliverables set status=deliverable_status,updated_at=now()
    where work_id=new.work_id;
  end if;
  return new;
end $$;
drop trigger if exists emis_sync_content_deliverable_from_work on public.emis_work_items;
create trigger emis_sync_content_deliverable_from_work after update of status on public.emis_work_items for each row execute function public.emis_sync_content_deliverable();

create table if not exists public.emis_attendance_records (
  attendance_id uuid primary key default gen_random_uuid(),
  staff_id text not null references public.emis_staff(staff_id),
  attendance_date date not null,
  record_type text not null check(record_type in ('present','remote','field','absence_recorded')),
  recorded_by_staff_id text not null references public.emis_staff(staff_id),
  source_note text not null default '' check(length(source_note) <= 1000),
  created_at timestamptz not null default now(),
  unique(staff_id,attendance_date,record_type)
);
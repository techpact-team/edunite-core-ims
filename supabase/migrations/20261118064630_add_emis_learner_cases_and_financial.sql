-- Learner engagement cases, interactions and technical referrals
create table if not exists public.emis_learner_cases (
  case_id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.emis_learners(learner_id),
  category text not null check(category in ('engagement','participation','question','technical_referral','programme_referral')),
  concern text not null check(length(trim(concern)) between 1 and 5000),
  status text not null default 'open' check(status in ('open','in_progress','waiting_response','referred','closed')),
  created_by_staff_id text not null references public.emis_staff(staff_id),
  assigned_to_staff_id text references public.emis_staff(staff_id),
  follow_up_at timestamptz,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.emis_learner_interactions (
  interaction_id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.emis_learner_cases(case_id),
  recorded_by_staff_id text not null references public.emis_staff(staff_id),
  contact_summary text not null check(length(trim(contact_summary)) between 1 and 5000),
  outcome text not null default '',
  follow_up_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.emis_technical_referrals (
  referral_id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.emis_learner_cases(case_id),
  title text not null check(length(trim(title)) between 1 and 180),
  description text not null check(length(trim(description)) between 1 and 5000),
  created_by_staff_id text not null references public.emis_staff(staff_id),
  assigned_to_staff_id text references public.emis_staff(staff_id),
  status text not null default 'open' check(status in ('open','assigned','in_progress','blocked','resolved','returned')),
  result text,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Finance requests record exact requested values and review state. External
-- payment remains a separate, explicitly configured record/action.
create table if not exists public.emis_financial_requests (
  request_id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null unique,
  requester_staff_id text not null references public.emis_staff(staff_id),
  linked_work_id uuid references public.emis_work_items(work_id),
  purpose text not null check(length(trim(purpose)) between 1 and 5000),
  amount numeric(14,2) not null check(amount > 0),
  currency char(3) not null check(currency ~ '^[A-Z]{3}$'),
  status text not null default 'submitted' check(status in ('submitted','returned','reviewed','approved','payment_recorded')),
  payment_status text not null default 'not_paid' check(payment_status in ('not_paid','externally_paid','reconciled')),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.emis_financial_reviews (
  review_id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  request_id uuid not null references public.emis_financial_requests(request_id),
  reviewer_staff_id text not null references public.emis_staff(staff_id),
  action text not null check(action in ('checked','returned','endorsed','approved','payment_recorded')),
  reason text not null check(length(trim(reason)) >= 3),
  external_evidence_ref text,
  created_at timestamptz not null default now()
);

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
  if coalesce((select auth.jwt()->>'aal'),'aal1') <> 'aal2' or actor is null then
    raise exception 'Two-factor authenticated staff session required' using errcode='42501';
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

create or replace function public.emis_guard_financial_request()
returns trigger language plpgsql security definer set search_path=public,auth,pg_temp
as $$
begin
  if coalesce((select auth.jwt()->>'aal'),'aal1') <> 'aal2' then
    raise exception 'Two-factor authentication required' using errcode='42501';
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

drop trigger if exists emis_financial_request_guard on public.emis_financial_requests;
create trigger emis_financial_request_guard before insert or update on public.emis_financial_requests
for each row execute function public.emis_guard_financial_request();
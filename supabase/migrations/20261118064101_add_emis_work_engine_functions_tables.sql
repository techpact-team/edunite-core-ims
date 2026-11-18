-- EMIS work engine follow-up. Defines permission functions FIRST, then work
-- tables, then RLS policies that reference those functions, then triggers.

-- 1. Permission helper functions (no table dependencies on work tables).
create or replace function public.emis_current_staff_id()
returns text language sql stable security definer
set search_path = public, auth, pg_temp
as $$
  select b.staff_id
  from public.emis_staff_auth_bindings b
  where b.auth_user_id = (select auth.uid()) and b.is_active
  limit 1
$$;

create or replace function public.emis_current_dashboard_key()
returns text language sql stable security definer
set search_path=public,auth,pg_temp
as $$ select s.dashboard_key from public.emis_staff s where s.staff_id=public.emis_current_staff_id() limit 1 $$;

create or replace function public.emis_has_permission(p_permission text, p_department text default null, p_region text default null, p_category text default null)
returns boolean language sql stable security definer
set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1
    from public.emis_access_grants g
    where g.staff_id = public.emis_current_staff_id()
      and g.permission = p_permission
      and (g.expires_at is null or g.expires_at > now())
      and (
        (g.scope_type = 'self' and g.scope_id = public.emis_current_staff_id() and p_department is null and p_region is null and p_category is null) or
        (g.scope_type = 'department' and g.scope_id = p_department) or
        (g.scope_type = 'region' and g.scope_id = p_region) or
        (g.scope_type = 'category' and g.scope_id = p_category) or
        g.scope_type = 'organization'
      )
  )
$$;

create or replace function public.emis_can_create_work(p_department text,p_region text,p_category text)
returns boolean language sql stable security definer
set search_path = public, auth, pg_temp
as $$
  select public.emis_current_staff_id() is not null and (
    (public.emis_has_permission('work.create') and exists(
      select 1 from public.emis_staff s where s.staff_id=public.emis_current_staff_id()
        and s.department_code=p_department and (p_region is null or s.region=p_region)
    )) or public.emis_has_permission('work.assign',p_department,p_region,p_category)
  )
$$;

-- 2. Work tables.
create table if not exists public.emis_work_items (
  work_id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null unique,
  title text not null check (length(trim(title)) between 1 and 180),
  description text not null default '' check (length(description) <= 12000),
  category text not null,
  department_code text not null check (department_code in ('ADMIN','FINANCE','ENTERPRISE','FARM_STEW','MEAL','VLC','EDUNITE','GIVE_HOPE')),
  region text,
  owner_staff_id text not null references public.emis_staff(staff_id),
  assigned_to_staff_id text references public.emis_staff(staff_id),
  created_by_staff_id text not null references public.emis_staff(staff_id),
  due_at timestamptz,
  status text not null default 'open' check (status in ('open','assigned','in_progress','blocked','submitted_for_review','returned','verified_complete','cancelled')),
  review_reason text,
  blocker_reason text,
  evidence_summary text,
  related_type text,
  related_id uuid,
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.emis_work_history (
  history_id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.emis_work_items(work_id),
  actor_staff_id text references public.emis_staff(staff_id),
  event_type text not null,
  before_record jsonb,
  after_record jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.emis_work_comments (
  comment_id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.emis_work_items(work_id),
  author_staff_id text not null references public.emis_staff(staff_id),
  comment_text text not null check (length(trim(comment_text)) between 1 and 8000),
  created_at timestamptz not null default now()
);

create table if not exists public.emis_notifications (
  notification_id uuid primary key default gen_random_uuid(),
  recipient_staff_id text not null references public.emis_staff(staff_id),
  work_id uuid references public.emis_work_items(work_id),
  notification_type text not null,
  message text not null check (length(message) <= 500),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

grant all on public.emis_work_items to service_role;
grant all on public.emis_work_history to service_role;
grant all on public.emis_work_comments to service_role;
grant all on public.emis_notifications to service_role;
grant select, insert, update on public.emis_work_items to authenticated;
grant select, insert on public.emis_work_history to authenticated;
grant select, insert on public.emis_work_comments to authenticated;
grant select, insert, update on public.emis_notifications to authenticated;

alter table public.emis_work_items enable row level security;
alter table public.emis_work_history enable row level security;
alter table public.emis_work_comments enable row level security;
alter table public.emis_notifications enable row level security;

-- 3. Work-scope functions (depend on work table existing).
create or replace function public.emis_can_read_work(p_owner text,p_assignee text,p_creator text,p_department text,p_region text,p_category text)
returns boolean language sql stable security definer
set search_path = public, auth, pg_temp
as $$
  select public.emis_current_staff_id() is not null and
    (p_department is distinct from 'FINANCE' or public.emis_has_permission('finance.read','FINANCE',null,null)) and (
      (public.emis_current_staff_id() in (p_owner,p_assignee,p_creator) and public.emis_has_permission('work.read')) or
      public.emis_has_permission('work.read',p_department,p_region,p_category)
    )
$$;

create or replace function public.emis_can_edit_work(p_owner text,p_assignee text,p_creator text,p_department text,p_region text,p_category text)
returns boolean language sql stable security definer
set search_path = public, auth, pg_temp
as $$
  select public.emis_current_staff_id() is not null and
    (p_department is distinct from 'FINANCE' or public.emis_has_permission('finance.read','FINANCE',null,null)) and (
      (public.emis_current_staff_id() in (p_owner,p_assignee,p_creator) and public.emis_has_permission('work.update')) or
      public.emis_has_permission('work.assign',p_department,p_region,p_category) or
      public.emis_has_permission('work.review',p_department,p_region,p_category)
    )
$$;

create or replace function public.emis_can_read_work_id(p_work_id uuid)
returns boolean language sql stable security definer
set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1 from public.emis_work_items w where w.work_id = p_work_id and
    public.emis_can_read_work(w.owner_staff_id,w.assigned_to_staff_id,w.created_by_staff_id,w.department_code,w.region,w.category)
  )
$$;

create or replace function public.emis_can_edit_work_id(p_work_id uuid)
returns boolean language sql stable security definer
set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1 from public.emis_work_items w where w.work_id = p_work_id and
    public.emis_can_edit_work(w.owner_staff_id,w.assigned_to_staff_id,w.created_by_staff_id,w.department_code,w.region,w.category)
  )
$$;

-- 4. RLS policies (functions now exist).
create policy "Scoped work read" on public.emis_work_items
  for select to authenticated using (public.emis_can_read_work_id(work_id));
create policy "Scoped work write" on public.emis_work_items
  for insert to authenticated with check (true);
create policy "Scoped work update" on public.emis_work_items
  for update to authenticated using (public.emis_can_edit_work_id(work_id)) with check (true);
create policy "Scoped history read" on public.emis_work_history
  for select to authenticated using (public.emis_can_read_work_id(work_id));
create policy "Scoped comment read" on public.emis_work_comments
  for select to authenticated using (public.emis_can_read_work_id(work_id));
create policy "Own notifications read" on public.emis_notifications
  for select to authenticated using (recipient_staff_id = public.emis_current_staff_id());
create policy "Own notifications update" on public.emis_notifications
  for update to authenticated using (recipient_staff_id = public.emis_current_staff_id());

-- 5. Trigger functions + triggers.
create or replace function public.emis_guard_work_change()
returns trigger language plpgsql security definer
set search_path = public, auth, pg_temp
as $$
declare
  actor text := public.emis_current_staff_id();
  allowed boolean := false;
  content_assignment boolean := false;
begin
  if tg_op = 'INSERT' then
    if actor is null or new.created_by_staff_id <> actor then raise exception 'Creator must be the authenticated staff member' using errcode='42501'; end if;
    content_assignment:=coalesce(new.related_type='content_item' and new.category in ('DESIGN','LOCALIZATION') and public.emis_has_permission('content.assign',null,null,null),false);
    if new.owner_staff_id is not null and new.owner_staff_id <> actor and not public.emis_has_permission('work.assign',new.department_code,new.region,new.category) and not content_assignment then
      raise exception 'Assignment authority is not configured' using errcode='42501';
    end if;
    if new.assigned_to_staff_id is not null and new.assigned_to_staff_id <> actor and not public.emis_has_permission('work.assign',new.department_code,new.region,new.category) and not content_assignment then
      raise exception 'Assignment authority is not configured' using errcode='42501';
    end if;
    new.owner_staff_id := coalesce(new.owner_staff_id, actor);
    new.status := case when new.assigned_to_staff_id is null then 'open' else 'assigned' end;
    new.review_reason := null;
    new.blocker_reason := null;
    new.evidence_summary := null;
    new.version := 1;
    new.updated_at := now();
    return new;
  end if;

  if actor is null then raise exception 'Authenticated staff session required' using errcode='42501'; end if;
  if new.work_id <> old.work_id or new.client_request_id <> old.client_request_id or new.created_by_staff_id <> old.created_by_staff_id or new.department_code <> old.department_code or new.category <> old.category or new.related_type is distinct from old.related_type or new.related_id is distinct from old.related_id or new.created_at <> old.created_at then
    raise exception 'Work identity and source fields are immutable' using errcode='42501';
  end if;
  if old.status in ('verified_complete','cancelled') then raise exception 'Closed work cannot be edited' using errcode='55000'; end if;
  if new.version <> old.version + 1 then raise exception 'This record changed since it was opened' using errcode='40001'; end if;

  if new.assigned_to_staff_id is distinct from old.assigned_to_staff_id or new.owner_staff_id is distinct from old.owner_staff_id then
    if not public.emis_has_permission('work.assign',old.department_code,old.region,old.category) then raise exception 'Assignment authority is not configured' using errcode='42501'; end if;
    if new.assigned_to_staff_id is distinct from old.assigned_to_staff_id and new.assigned_to_staff_id is not null then
      if not public.emis_has_permission('work.assign',null,null,null) and not exists(select 1 from public.emis_staff s where s.staff_id=new.assigned_to_staff_id and (s.department_code=old.department_code or old.region is not null and s.region=old.region)) then
        raise exception 'Assignee is outside the permitted team scope' using errcode='42501';
      end if;
    end if;
  end if;

  if new.status is distinct from old.status then
    allowed := case old.status
      when 'open' then new.status in ('assigned','in_progress','blocked','cancelled')
      when 'assigned' then new.status in ('in_progress','blocked','submitted_for_review','cancelled')
      when 'in_progress' then new.status in ('blocked','submitted_for_review')
      when 'blocked' then new.status in ('in_progress','submitted_for_review')
      when 'submitted_for_review' then new.status in ('returned','verified_complete')
      when 'returned' then new.status in ('in_progress','submitted_for_review')
      else false end;
    if not allowed then raise exception 'Invalid work status transition' using errcode='22023'; end if;
    if new.status='verified_complete' then
      if not public.emis_has_permission('work.review',old.department_code,old.region,old.category) or (actor=old.created_by_staff_id and not coalesce(old.related_type='content_item' and public.emis_has_permission('content.assign',null,null,null),false)) then
        raise exception 'Independent review authority is not configured' using errcode='42501';
      end if;
      if length(trim(coalesce(new.evidence_summary,''))) < 3 then raise exception 'Record completion evidence before review' using errcode='22023'; end if;
      new.review_reason := null;
    elsif new.status='returned' then
      if not public.emis_has_permission('work.review',old.department_code,old.region,old.category) or (actor=old.created_by_staff_id and not coalesce(old.related_type='content_item' and public.emis_has_permission('content.assign',null,null,null),false)) then
        raise exception 'Independent review authority is not configured' using errcode='42501';
      end if;
      if length(trim(coalesce(new.review_reason,''))) < 3 then raise exception 'A return reason is required' using errcode='22023'; end if;
    else
      new.review_reason := null;
    end if;
    if new.status='blocked' and length(trim(coalesce(new.blocker_reason,''))) < 3 then
      raise exception 'Record the blocker before marking work blocked' using errcode='22023';
    elsif new.status<>'blocked' then
      new.blocker_reason := null;
    end if;
  elsif new.review_reason is distinct from old.review_reason then
    raise exception 'Review reasons change only during a return decision' using errcode='42501';
  end if;

  new.updated_at := now();
  return new;
end
$$;

create or replace function public.emis_record_work_history()
returns trigger language plpgsql security definer
set search_path = public, auth, pg_temp
as $$
begin
  insert into public.emis_work_history(work_id,actor_staff_id,event_type,before_record,after_record)
  values (new.work_id, public.emis_current_staff_id(), lower(tg_op),
    case when tg_op='UPDATE' then to_jsonb(old) else null end,
    to_jsonb(new));
  return new;
end
$$;

create or replace function public.emis_notify_work_handoff()
returns trigger language plpgsql security definer
set search_path = public, auth, pg_temp
as $$
begin
  if tg_op='INSERT' and new.assigned_to_staff_id is not null and new.assigned_to_staff_id <> new.created_by_staff_id then
    insert into public.emis_notifications(recipient_staff_id,work_id,notification_type,message)
    values(new.assigned_to_staff_id,new.work_id,'task_assigned','A work item was assigned to you: '||new.title);
  elsif tg_op='UPDATE' and new.assigned_to_staff_id is distinct from old.assigned_to_staff_id and new.assigned_to_staff_id is not null then
    insert into public.emis_notifications(recipient_staff_id,work_id,notification_type,message)
    values(new.assigned_to_staff_id,new.work_id,'task_reassigned','A work item was assigned to you: '||new.title);
  elsif tg_op='UPDATE' and new.status in ('returned','verified_complete') and new.status is distinct from old.status then
    insert into public.emis_notifications(recipient_staff_id,work_id,notification_type,message)
    values(new.created_by_staff_id,new.work_id,'review_result','Work review status: '||replace(new.status,'_',' '));
  end if;
  return new;
end
$$;

create or replace function public.emis_mark_notification_read(p_notification_id uuid)
returns boolean language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare changed integer;
begin
  if coalesce((select auth.jwt()->>'aal'),'aal1') <> 'aal2' then raise exception 'Two-factor verification required' using errcode='42501'; end if;
  update public.emis_notifications set read_at=coalesce(read_at,now())
    where notification_id=p_notification_id and recipient_staff_id=public.emis_current_staff_id();
  get diagnostics changed=row_count;
  return changed=1;
end $$;

drop trigger if exists emis_work_guard on public.emis_work_items;
create trigger emis_work_guard before insert or update on public.emis_work_items for each row execute function public.emis_guard_work_change();
drop trigger if exists emis_work_history on public.emis_work_items;
create trigger emis_work_history after insert or update on public.emis_work_items for each row execute function public.emis_record_work_history();
drop trigger if exists emis_work_notification on public.emis_work_items;
create trigger emis_work_notification after insert or update on public.emis_work_items for each row execute function public.emis_notify_work_handoff();
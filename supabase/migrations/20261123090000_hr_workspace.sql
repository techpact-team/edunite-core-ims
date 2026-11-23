-- Operational HR data is reachable only through the scoped workspace functions.
create schema emis_hr;
revoke all on schema emis_hr from public, anon, authenticated;

create function emis_hr.actor() returns text language plpgsql stable set search_path='' as $$
declare actor text := public.emis_current_staff_id();
begin
  if actor is null or coalesce(auth.jwt()->>'aal','') <> 'aal2' then
    raise exception 'Verify your staff account with two-factor authentication' using errcode='42501';
  end if;
  return actor;
end $$;

create function emis_hr.allowed(permission_name text, department text, who text default public.emis_current_staff_id())
returns boolean language sql stable set search_path='' as $$
  select exists(select from public.emis_access_grants g
    where g.staff_id=who and g.permission=permission_name and (g.expires_at is null or g.expires_at>now())
    and (g.scope_type='organization' or (g.scope_type='department' and g.scope_id=department)))
$$;

create table emis_hr.documents (
 id uuid primary key default gen_random_uuid(), staff_id text not null references public.emis_staff,
 title text not null check(length(trim(title)) between 1 and 160), version int not null,
 filename text not null check(length(filename) between 1 and 255), content bytea not null check(octet_length(content) between 1 and 4194304),
 created_at timestamptz not null default now(), author text not null references public.emis_staff,
 unique(staff_id,title,version)
);
create table emis_hr.activities (
 id uuid primary key default gen_random_uuid(), staff_id text not null references public.emis_staff,
 kind text not null check(kind in ('Induction','Onboarding','Contract renewal','Probation review','Performance review','Exit')),
 note text not null check(length(trim(note)) between 1 and 2000), document_id uuid references emis_hr.documents,
 due date, completed_at timestamptz, completed_by text references public.emis_staff,
 created_at timestamptz not null default now(), author text not null references public.emis_staff
);
create table emis_hr.forms (
 id uuid primary key default gen_random_uuid(), title text not null check(length(trim(title)) between 1 and 160),
 department text not null, questions jsonb not null, review boolean not null,
 created_at timestamptz not null default now(), author text not null references public.emis_staff
);
create table emis_hr.responses (
 id uuid primary key default gen_random_uuid(), form_id uuid not null references emis_hr.forms,
 staff_id text not null references public.emis_staff, answers jsonb not null,
 created_at timestamptz not null default now(), reviewed_at timestamptz, reviewed_by text references public.emis_staff,
 unique(form_id,staff_id)
);
-- A configured balance is a calendar-day allowance remaining for this staff member and category.
create table emis_hr.balances (
 staff_id text references public.emis_staff, category text not null, remaining integer not null check(remaining>=0),
 primary key(staff_id,category)
);
alter table public.emis_leave_requests add column approver text references public.emis_staff,
 add column feedback text not null default '', add column reviewed_by text references public.emis_staff;
revoke update on public.emis_leave_requests from public,anon,authenticated;
-- The only update path is the transition RPC below. Keep legacy self-submission safe.
create or replace function public.emis_guard_leave_request() returns trigger language plpgsql security definer set search_path='' as $$
declare actor text:=emis_hr.actor();
begin
 if tg_op='INSERT' then
   if new.staff_id<>actor or not public.emis_has_permission('leave.submit') then raise exception 'Leave submission is unavailable'; end if;
   new.status:='submitted'; new.approver:=null; new.reviewed_by:=null; new.feedback:='';
 end if;
 return new;
end $$;

create table emis_hr.leave_history (
 event_id bigint generated always as identity primary key, leave_id uuid not null references public.emis_leave_requests,
 actor text not null references public.emis_staff, action text not null, feedback text not null,
 created_at timestamptz not null default now()
);
create index on emis_hr.leave_history(leave_id,event_id);
create function emis_hr.log_leave() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into emis_hr.leave_history(leave_id,actor,action,feedback) values(new.leave_id,emis_hr.actor(),
 case when tg_op='INSERT' then 'Submitted' when new.status='submitted' and new.approver is not null then 'Sent for decision'
 when new.status='submitted' then 'Resubmitted' else initcap(new.status) end,new.feedback);
 return new;
end $$;
create trigger emis_hr_log_leave after insert or update on public.emis_leave_requests for each row execute function emis_hr.log_leave();

create function public.emis_hr_workspace() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor text:=emis_hr.actor(); dept text;
begin
 select department_code into strict dept from public.emis_staff where staff_id=actor;
 return (
 with roster as (select s.*, emis_hr.allowed('hr.manage',department_code) managed from public.emis_staff s),
 visible_leave as (select l.* from public.emis_leave_requests l join roster s using(staff_id)
   where l.staff_id=actor or s.managed or (l.approver=actor and emis_hr.allowed('leave.approve',s.department_code))),
 visible_forms as (select f.* from emis_hr.forms f where f.department=dept or emis_hr.allowed('hr.manage',f.department)),
 approvers as (select distinct d.department_code, s.staff_id, s.full_name from roster d cross join public.emis_staff s
   join public.emis_staff_auth_bindings b on b.staff_id=s.staff_id and b.is_active
   where d.managed and emis_hr.allowed('leave.approve',d.department_code,s.staff_id))
 select jsonb_build_object(
  'actor',actor,'department',coalesce(dept,''),'submitLeave',public.emis_has_permission('leave.submit'),
  'staff',coalesce((select jsonb_agg(jsonb_build_object('id',staff_id,'name',full_name,'position',position,'department',coalesce(department_code,''),
     'departmentName',coalesce(department_name,'Unassigned'),'managed',managed,'customize',department_code is not null and managed and emis_hr.allowed('hr.forms.publish',department_code),
     'export',managed and emis_hr.allowed('hr.export',department_code)) order by full_name) from roster where managed or staff_id=actor),'[]'),
  'approvers',coalesce((select jsonb_agg(to_jsonb(a)) from approvers a),'[]'),
  'leaves',coalesce((select jsonb_agg(to_jsonb(l)||jsonb_build_object('name',s.full_name,'department',s.department_code,
  'history',coalesce((select jsonb_agg(to_jsonb(h) order by event_id) from emis_hr.leave_history h where h.leave_id=l.leave_id),'[]'),
  'canDecide',l.approver=actor and emis_hr.allowed('leave.approve',s.department_code)) order by l.created_at desc) from visible_leave l join roster s using(staff_id)),'[]'),
  'balances',coalesce((select jsonb_agg(to_jsonb(b)) from emis_hr.balances b join roster s using(staff_id) where s.managed or s.staff_id=actor),'[]'),
  'attendance',coalesce((select jsonb_agg(to_jsonb(a) order by a.created_at desc,a.attendance_id) from public.emis_attendance_records a join roster s using(staff_id) where s.managed),'[]'),
  'documents',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'staff_id',d.staff_id,'title',d.title,'version',d.version,'filename',d.filename,'created_at',d.created_at) order by d.created_at desc)
      from emis_hr.documents d join roster s using(staff_id) where s.managed),'[]'),
  'activities',coalesce((select jsonb_agg(to_jsonb(a) order by due nulls last) from emis_hr.activities a join roster s using(staff_id) where s.managed),'[]'),
  'forms',coalesce((select jsonb_agg(to_jsonb(f) order by created_at desc) from visible_forms f),'[]'),
  'responses',coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc) from emis_hr.responses r join visible_forms f on f.id=r.form_id
      where r.staff_id=actor or emis_hr.allowed('hr.manage',f.department)),'[]')
 ));
end $$;

create function public.emis_hr_document(p_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform emis_hr.actor();
 return (select jsonb_build_object('filename',d.filename,'content',encode(d.content,'base64'))
 from emis_hr.documents d join public.emis_staff s using(staff_id) where d.id=p_id and emis_hr.allowed('hr.manage',s.department_code));
end $$;

-- Preserve historical attendance entries. The register uses the most recent record for a day.
create or replace function public.emis_guard_attendance_record() returns trigger language plpgsql security definer set search_path='' as $$
declare actor text:=emis_hr.actor();
begin
 if tg_op<>'INSERT' or new.recorded_by_staff_id<>actor or
 (new.staff_id<>actor and not (public.emis_has_permission('attendance.record','ADMIN') or
 emis_hr.allowed('hr.manage',(select department_code from public.emis_staff where staff_id=new.staff_id)))) then
 raise exception 'Attendance recording authority required'; end if;
 return new;
end $$;

create function public.emis_hr_save(p_action text,p_data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
 actor text:=emis_hr.actor(); subject text:=coalesce(p_data->>'staff_id',actor);
 dept text; managed boolean; rec public.emis_leave_requests; frm emis_hr.forms;
 days integer; balance integer; decision text; target text; question jsonb; answer text; idx integer;
 doc_id uuid:=nullif(p_data->>'document_id','')::uuid;
begin
 if p_action in ('route','approve','decline','return','resubmit') then
   select * into strict rec from public.emis_leave_requests where leave_id=(p_data->>'id')::uuid for update;
   subject:=rec.staff_id;
 elsif p_action='complete' then
   select staff_id into strict subject from emis_hr.activities where id=(p_data->>'id')::uuid;
 end if;
 select department_code into strict dept from public.emis_staff where staff_id=subject for update;
 managed:=emis_hr.allowed('hr.manage',dept);
 case p_action
 when 'document' then
   if not managed then raise exception 'Personnel document access required'; end if;
   insert into emis_hr.documents(staff_id,title,version,filename,content,author)
   select subject,trim(p_data->>'title'),coalesce(max(version),0)+1,p_data->>'filename',decode(p_data->>'content','base64'),actor
   from emis_hr.documents where staff_id=subject and title=trim(p_data->>'title');
 when 'activity' then
   if not managed or (doc_id is not null and not exists(select from emis_hr.documents where id=doc_id and staff_id=subject)) then raise exception 'Invalid activity or document'; end if;
   insert into emis_hr.activities(staff_id,kind,note,document_id,due,author)
   values(subject,p_data->>'kind',p_data->>'note',doc_id,nullif(p_data->>'due','')::date,actor);
 when 'complete' then
   if not managed then raise exception 'HR access required'; end if;
   update emis_hr.activities set completed_at=now(),completed_by=actor where id=(p_data->>'id')::uuid and completed_at is null;
 when 'attendance' then
   if not managed then raise exception 'HR access required'; end if;
   if exists(select from public.emis_leave_requests where staff_id=subject and status='approved' and (p_data->>'date')::date between start_date and end_date) then raise exception 'Approved leave covers this date'; end if;
   if exists(select from public.emis_attendance_records where staff_id=subject and attendance_date=(p_data->>'date')::date) then raise exception 'Attendance already recorded'; end if;
   insert into public.emis_attendance_records(staff_id,attendance_date,record_type,recorded_by_staff_id)
   values(subject,(p_data->>'date')::date,p_data->>'status',actor);
 when 'submit','resubmit' then
   if subject<>actor or not public.emis_has_permission('leave.submit') or coalesce(length(trim(p_data->>'category')),0) not between 1 and 100 then raise exception 'Invalid leave submission'; end if;
   if p_action='submit' then
     insert into public.emis_leave_requests(client_request_id,staff_id,category,start_date,end_date,employee_note)
     values((p_data->>'key')::uuid,actor,p_data->>'category',(p_data->>'start')::date,(p_data->>'end')::date,p_data->>'note')
     on conflict(client_request_id) do nothing;
   else
     if rec.status<>'returned' then raise exception 'Request is not awaiting correction'; end if;
     update public.emis_leave_requests set category=p_data->>'category',start_date=(p_data->>'start')::date,end_date=(p_data->>'end')::date,
       employee_note=p_data->>'note',status='submitted',approver=null,reviewed_by=null,feedback='' where leave_id=rec.leave_id;
   end if;
 when 'route','approve','decline','return' then
   if actor=subject or rec.status<>'submitted' then raise exception 'Request cannot be reviewed at this stage'; end if;
   if p_action='route' or (p_action='return' and rec.approver is null) then
     if not managed or (rec.approver is not null and exists(select from public.emis_staff_auth_bindings where staff_id=rec.approver and is_active) and emis_hr.allowed('leave.approve',dept,rec.approver)) then raise exception 'HR review required'; end if;
   elsif rec.approver is distinct from actor or not emis_hr.allowed('leave.approve',dept) then
     raise exception 'Assigned leave approval authority required';
   end if;
   target:=p_data->>'approver';
   if p_action='route' and (target in (subject,actor) or not emis_hr.allowed('leave.approve',dept,target)
     or not exists(select from public.emis_staff_auth_bindings where staff_id=target and is_active)) then raise exception 'Choose an authorized approver'; end if;
   days:=rec.end_date-rec.start_date+1;
   select remaining into balance from emis_hr.balances where staff_id=subject and category=rec.category for update;
   if p_action in ('route','approve') and balance<days then raise exception 'Insufficient configured leave balance'; end if;
   if p_action='approve' then
     if exists(select from public.emis_leave_requests where staff_id=subject and status='approved' and start_date<=rec.end_date and end_date>=rec.start_date) then raise exception 'Dates overlap approved leave'; end if;
     update emis_hr.balances set remaining=remaining-days where staff_id=subject and category=rec.category;
   end if;
   if p_action in ('return','decline') and coalesce(length(trim(p_data->>'feedback')),0)=0 then raise exception 'Provide feedback to the staff member'; end if;
   decision:=case p_action when 'route' then 'submitted' when 'approve' then 'approved' when 'return' then 'returned' else 'declined' end;
   update public.emis_leave_requests set status=decision,feedback=left(coalesce(p_data->>'feedback',''),2000),
   approver=case when p_action='route' then target else approver end,reviewed_by=case when p_action='route' then actor else reviewed_by end where leave_id=rec.leave_id;
   insert into public.emis_notifications(recipient_staff_id,notification_type,message)
   values(case when p_action='route' then target else subject end,'hr_leave',case when p_action='route' then 'A leave request is ready for your decision.' else 'Your leave request was '||decision||'. Open HR & People for feedback.' end);
 when 'publish' then
   dept:=p_data->>'department';
   if not (emis_hr.allowed('hr.manage',dept) and emis_hr.allowed('hr.forms.publish',dept))
     or not exists(select from public.emis_staff where department_code=dept)
     or jsonb_typeof(p_data->'questions') is distinct from 'array' then raise exception 'Form publishing authority or questions missing'; end if;
   if jsonb_array_length(p_data->'questions') not between 1 and 50 then raise exception 'Use 1 to 50 questions'; end if;
   for question in select value from jsonb_array_elements(p_data->'questions') loop
     if coalesce(question->>'type','') not in ('text','date','number') or coalesce(length(trim(question->>'label')),0) not between 1 and 200 or jsonb_typeof(question->'required') is distinct from 'boolean' then raise exception 'Invalid question'; end if;
   end loop;
   insert into emis_hr.forms(title,department,questions,review,author)
   values(trim(p_data->>'title'),dept,p_data->'questions',(p_data->>'review')::boolean,actor);
 when 'respond','review' then
   select * into strict frm from emis_hr.forms where id=(p_data->>'form_id')::uuid;
   if p_action='respond' then
     if subject<>actor or frm.department<>dept or jsonb_typeof(p_data->'answers') is distinct from 'array' then raise exception 'Form unavailable'; end if;
     if jsonb_array_length(p_data->'answers')<>jsonb_array_length(frm.questions) then raise exception 'Incomplete response'; end if;
     for idx in 0..jsonb_array_length(frm.questions)-1 loop
       question:=frm.questions->idx; answer:=trim(p_data->'answers'->>idx);
       if jsonb_typeof(p_data->'answers'->idx) is distinct from 'string' or length(answer)>2000 or (answer='' and (question->>'required')::boolean) then raise exception 'Invalid answer'; end if;
       if answer<>'' then
         if question->>'type'='number' then perform answer::numeric; elsif question->>'type'='date' then perform answer::date; end if;
       end if;
     end loop;
     insert into emis_hr.responses(form_id,staff_id,answers) values(frm.id,actor,p_data->'answers');
   else
     if not frm.review or not emis_hr.allowed('hr.manage',frm.department) then raise exception 'HR review authority required'; end if;
     update emis_hr.responses set reviewed_at=now(),reviewed_by=actor where id=(p_data->>'id')::uuid and form_id=frm.id and reviewed_at is null;
   end if;
 else raise exception 'Unknown HR action';
 end case;
end $$;

create function public.emis_hr_assign(p_staff text,p_department text,p_permission text,p_enable boolean)
returns void language plpgsql security definer set search_path='' as $$
declare actor text:=emis_hr.actor();
begin
 if not public.emis_has_permission('system.super_admin.access') or p_permission not in ('hr.manage','hr.forms.publish','leave.approve','hr.export')
 or not exists(select from public.emis_staff where department_code=p_department) then raise exception 'Department access administration required'; end if;
 if p_enable then
 insert into public.emis_access_grants(staff_id,permission,scope_type,scope_id,granted_by)
 values(p_staff,p_permission,'department',p_department,auth.uid())
 on conflict(staff_id,permission,scope_type,scope_id) do update set expires_at=null,granted_by=auth.uid();
 else
 delete from public.emis_access_grants where staff_id=p_staff and permission=p_permission and scope_type='department' and scope_id=p_department;
 end if;
end $$;
revoke all on function public.emis_hr_workspace(), public.emis_hr_document(uuid), public.emis_hr_save(text,jsonb), public.emis_hr_assign(text,text,text,boolean) from public,anon;
grant execute on function public.emis_hr_workspace(), public.emis_hr_document(uuid), public.emis_hr_save(text,jsonb), public.emis_hr_assign(text,text,text,boolean) to authenticated;

create function public.emis_hr_report(p_kind text,p_from date,p_to date,p_department text,p_export boolean)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor text:=emis_hr.actor();
begin
 if p_from is null or p_to is null or p_from>p_to or p_kind not in ('Staff documents','Attendance','Leave','Pending HR actions') then raise exception 'Invalid report filters'; end if;
 if not exists(select from public.emis_staff s where (p_department='' or s.department_code=p_department) and emis_hr.allowed('hr.manage',s.department_code)) then raise exception 'HR report access required'; end if;
 if p_export and exists(select from public.emis_staff s where (p_department='' or s.department_code=p_department) and emis_hr.allowed('hr.manage',s.department_code)
 and not emis_hr.allowed('hr.export',s.department_code)) then raise exception 'Export permission required for all selected departments'; end if;
 return (with staff as (select * from public.emis_staff s where (p_department='' or s.department_code=p_department) and emis_hr.allowed('hr.manage',s.department_code)),
 leaves as (select l.* from public.emis_leave_requests l join staff using(staff_id) where l.start_date<=p_to and l.end_date>=p_from),
 attendance as (select distinct on(a.staff_id,attendance_date) a.* from public.emis_attendance_records a join staff using(staff_id)
 where attendance_date between p_from and p_to and not exists(select from leaves l where l.staff_id=a.staff_id and l.status='approved' and a.attendance_date between l.start_date and l.end_date)
 order by staff_id,attendance_date,created_at desc,attendance_id),
 rows(staff_id,period,item,status) as (
 select d.staff_id,d.created_at::date::text,d.title,'Version '||d.version from emis_hr.documents d join staff using(staff_id) where p_kind='Staff documents' and d.created_at::date between p_from and p_to
 union all select l.staff_id,l.start_date||' – '||l.end_date,l.category,case when l.status='submitted' and l.approver is not null then 'Awaiting decision' else initcap(l.status) end from leaves l where p_kind='Leave'
 union all select a.staff_id,a.attendance_date::text,'Attendance',case a.record_type when 'absence_recorded' then 'Absent' when 'field' then 'Field work' else initcap(a.record_type) end from attendance a where p_kind='Attendance'
 union all select l.staff_id,greatest(l.start_date,p_from)||' – '||least(l.end_date,p_to),'Approved leave',(least(l.end_date,p_to)-greatest(l.start_date,p_from)+1)||' calendar days' from leaves l where p_kind='Attendance' and l.status='approved'
 union all select a.staff_id,coalesce(a.due,a.created_at::date)::text,a.kind,case when a.due<current_date then 'Overdue' else 'Pending' end from emis_hr.activities a join staff using(staff_id)
 where p_kind='Pending HR actions' and a.completed_at is null and coalesce(a.due,a.created_at::date) between p_from and p_to
 union all select l.staff_id,l.start_date::text,l.category,case when l.approver is null then 'Awaiting HR review' else 'Awaiting decision' end from leaves l where p_kind='Pending HR actions' and l.status='submitted'
 union all select r.staff_id,r.created_at::date::text,f.title,'Pending form review' from emis_hr.responses r join emis_hr.forms f on f.id=r.form_id join staff using(staff_id)
 where p_kind='Pending HR actions' and r.reviewed_at is null and f.review and emis_hr.allowed('hr.manage',f.department) and r.created_at::date between p_from and p_to
 )
 select coalesce(jsonb_agg(jsonb_build_array(s.staff_id,s.full_name,coalesce(s.department_name,'Unassigned'),r.period,r.item,r.status) order by s.full_name,r.period,r.item),'[]') from rows r join staff s using(staff_id));
end $$;
revoke all on function public.emis_hr_report(text,date,date,text,boolean) from public,anon;
grant execute on function public.emis_hr_report(text,date,date,text,boolean) to authenticated;

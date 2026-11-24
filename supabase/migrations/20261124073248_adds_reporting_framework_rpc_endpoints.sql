-- RPC: emis_reporting_workspace()
create or replace function public.emis_reporting_workspace()
returns jsonb language plpgsql stable security definer set search_path=public,auth,pg_temp
as $$
declare
  me text := public.emis_current_staff_id();
begin
  if me is null then raise exception 'Staff account required' using errcode='42501'; end if;
  return (
    with
    my_routes as (
      select r.*, s.full_name as recipient_name, s.position as recipient_position,
             s.department_name as recipient_dept_name
      from public.emis_reporting_relationships r
      join public.emis_staff s on s.staff_id=r.recipient_staff_id
      where r.reporter_staff_id=me and r.is_active
    ),
    my_opr as (
      select o.*, s.full_name as recipient_name
      from public.emis_operational_reports o
      join public.emis_staff s on s.staff_id=o.recipient_staff_id
      where o.author_staff_id=me
      order by o.created_at desc limit 50
    ),
    my_exr as (
      select e.*, s.full_name as recipient_name
      from public.emis_executive_reports e
      join public.emis_staff s on s.staff_id=e.recipient_staff_id
      where e.author_staff_id=me
      order by e.created_at desc limit 50
    ),
    my_sow as (
      select * from public.emis_scope_of_work where staff_id=me
      order by created_at desc limit 20
    ),
    my_actions as (
      select a.*, r.title as report_title
      from public.emis_executive_actions a
      join public.emis_executive_reports r on r.id=a.executive_report_id
      where a.assigned_to_staff_id=me and a.status not in ('completed','closed')
      order by a.due_at asc nulls last limit 20
    )
    select jsonb_build_object(
      'staffId', me,
      'routes', coalesce((select jsonb_agg(to_jsonb(r)) from my_routes r),'[]'),
      'operationalReports', coalesce((select jsonb_agg(to_jsonb(o)) from my_opr o),'[]'),
      'executiveReports', coalesce((select jsonb_agg(to_jsonb(e)) from my_exr e),'[]'),
      'scopeOfWork', coalesce((select jsonb_agg(to_jsonb(s)) from my_sow s),'[]'),
      'assignedActions', coalesce((select jsonb_agg(to_jsonb(a)) from my_actions a),'[]')
    )
  );
end $$;

revoke all on function public.emis_reporting_workspace() from public, anon;
grant execute on function public.emis_reporting_workspace() to authenticated;

-- RPC: emis_lead_inbox(p_category text)
create or replace function public.emis_lead_inbox(p_category text)
returns jsonb language plpgsql stable security definer set search_path=public,auth,pg_temp
as $$
declare
  me text := public.emis_current_staff_id();
begin
  if me is null then raise exception 'Staff account required' using errcode='42501'; end if;
  if p_category not in ('operational','hr','executive') then
    raise exception 'Invalid category' using errcode='22023';
  end if;
  return (
    with
    reporters as (
      select r.reporter_staff_id, s.full_name, s.position, s.department_code, s.department_name
      from public.emis_reporting_relationships r
      join public.emis_staff s on s.staff_id=r.reporter_staff_id
      where r.recipient_staff_id=me and r.category=p_category and r.is_active
    ),
    opr as (
      select o.*, s.full_name as author_name, s.position as author_position,
             s.department_name as author_dept_name
      from public.emis_operational_reports o
      join public.emis_staff s on s.staff_id=o.author_staff_id
      where o.recipient_staff_id=me and p_category='operational'
      order by o.created_at desc limit 100
    ),
    sow_items as (
      select w.*, s.full_name as author_name, s.position as author_position,
             s.department_name as author_dept_name
      from public.emis_scope_of_work w
      join public.emis_staff s on s.staff_id=w.staff_id
      where w.staff_id in (select reporter_staff_id from reporters) and p_category='hr'
      order by w.created_at desc limit 100
    ),
    exr as (
      select e.*, s.full_name as author_name, s.position as author_position,
             s.department_name as author_dept_name
      from public.emis_executive_reports e
      join public.emis_staff s on s.staff_id=e.author_staff_id
      where e.recipient_staff_id=me and p_category='executive'
      order by e.created_at desc limit 100
    ),
    exec_actions as (
      select a.*, r.title as report_title, s.full_name as assignee_name
      from public.emis_executive_actions a
      join public.emis_executive_reports r on r.id=a.executive_report_id
      join public.emis_staff s on s.staff_id=a.assigned_to_staff_id
      where a.assigned_by_staff_id=me and p_category='executive'
      order by a.created_at desc limit 100
    )
    select jsonb_build_object(
      'leadId', me,
      'category', p_category,
      'reporters', coalesce((select jsonb_agg(to_jsonb(r)) from reporters r),'[]'),
      'operationalReports', coalesce((select jsonb_agg(to_jsonb(o)) from opr o),'[]'),
      'scopeOfWork', coalesce((select jsonb_agg(to_jsonb(w)) from sow_items w),'[]'),
      'executiveReports', coalesce((select jsonb_agg(to_jsonb(e)) from exr e),'[]'),
      'executiveActions', coalesce((select jsonb_agg(to_jsonb(a)) from exec_actions a),'[]')
    )
  );
end $$;

revoke all on function public.emis_lead_inbox(text) from public, anon;
grant execute on function public.emis_lead_inbox(text) to authenticated;
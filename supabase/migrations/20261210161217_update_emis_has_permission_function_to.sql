-- 1. Enhance public.emis_has_permission to recognize HR roles, department codes, and dashboard keys
CREATE OR REPLACE FUNCTION public.emis_has_permission(
  p_permission text,
  p_department text DEFAULT NULL::text,
  p_region text DEFAULT NULL::text,
  p_category text DEFAULT NULL::text
)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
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
          or (r.role_code in ('executive_director', 'executive_lead') and p_permission in ('finance.read', 'financial.approve', 'work.read', 'work.assign', 'work.review', 'staff.directory.read', 'hr.manage'))
          or (r.role_code in ('hr_lead', 'hr_admin', 'hr-module', 'hr_officer', 'coo') and p_permission in ('hr.manage', 'hr.forms.publish', 'hr.export', 'leave.approve', 'attendance.read', 'attendance.record', 'staff.directory.read'))
          or (r.role_code in ('staff_finance') and p_permission in ('finance.read', 'financial.process'))
          or (r.role_code in ('management_finance') and p_permission in ('finance.read', 'financial.review'))
          or (r.role_code in ('finance_admin', 'finance_lead', 'finance-lead') and p_permission in ('finance.read', 'financial.process', 'financial.review', 'financial.payment.record'))
          or (r.role_code in ('meal_lead') and p_permission in ('meal.read', 'meal.check', 'meal.review', 'programme.read'))
          or (r.role_code in ('vlc_lead', 'vlc_overview') and p_permission in ('vlc.read', 'vlc.manage'))
          or (r.role_code in ('personal_assistant') and p_permission in ('work.read', 'work.create', 'work.review'))
        )
    )
    or exists (
      select 1
      from public.emis_staff st
      where st.staff_id = public.emis_current_staff_id()
        and st.status = 'active'
        and (
          (st.department_code in ('HR', 'ADM') and p_permission in ('hr.manage', 'hr.forms.publish', 'hr.export', 'leave.approve', 'attendance.read', 'attendance.record', 'staff.directory.read'))
          or (st.dashboard_key in ('hr-module', 'hr-workspace', 'hr_admin', 'superadmin', 'super_admin') and p_permission in ('hr.manage', 'hr.forms.publish', 'hr.export', 'leave.approve', 'attendance.read', 'attendance.record', 'staff.directory.read'))
          or (st.department_code = 'ED' and p_permission in ('finance.read', 'financial.approve', 'work.read', 'work.assign', 'work.review', 'staff.directory.read', 'hr.manage'))
          or (st.department_code = 'FD' and p_permission in ('finance.read', 'financial.process', 'financial.review', 'financial.payment.record'))
        )
    )
    or (
      public.emis_current_staff_id() is not null
      and p_permission in ('finance.request.submit', 'leave.submit', 'work.read', 'work.create')
    );
$function$;

GRANT EXECUTE ON FUNCTION public.emis_has_permission(text, text, text, text) TO authenticated, service_role;
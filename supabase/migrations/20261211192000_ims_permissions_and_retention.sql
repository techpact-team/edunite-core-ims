-- Harden the active EMIS permission resolver.
-- Requires 20261211190000_ims_authorization_hardening.sql.
-- Removes privilege escalation through department codes and dashboard labels.
BEGIN;

CREATE OR REPLACE FUNCTION public.emis_has_permission(
  p_permission text,
  p_department text DEFAULT NULL,
  p_region text DEFAULT NULL,
  p_category text DEFAULT NULL
)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=public,auth,pg_temp AS $$
SELECT EXISTS (
  SELECT 1 FROM public.emis_staff s
  WHERE s.staff_id=public.emis_current_staff_id() AND s.status='active'
)
AND (
  EXISTS (
    SELECT 1 FROM public.emis_access_grants g
    WHERE g.staff_id=public.emis_current_staff_id()
      AND (g.expires_at IS NULL OR g.expires_at>now())
      AND (
        (g.permission='system.super_admin.access' AND g.scope_type='organization')
        OR (g.permission=p_permission AND (
          g.scope_type='organization'
          OR (g.scope_type='department' AND p_department IS NOT NULL AND g.scope_id=p_department)
          OR (g.scope_type='region' AND p_region IS NOT NULL AND g.scope_id=p_region)
          OR (g.scope_type='category' AND p_category IS NOT NULL AND g.scope_id=p_category)
          OR (g.scope_type='self' AND g.scope_id=public.emis_current_staff_id()
              AND p_permission IN ('work.read','work.create','leave.submit','attendance.record','profile.edit'))
        ))
      )
  )
  OR CASE
    WHEN p_permission='system.super_admin.access' THEN
      public.emis_verified_role_any(ARRAY['super_admin','system_admin'])
    WHEN p_permission IN ('hr.manage','hr.forms.publish','hr.export','attendance.read',
                          'staff.directory.read') THEN
      public.emis_verified_role_any(ARRAY['hr_lead','hr_admin','hr_officer'])
      OR (p_permission='staff.directory.read' AND public.emis_verified_role_any(
          ARRAY['executive_director','executive_lead']))
    WHEN p_permission='attendance.record' THEN true
    WHEN p_permission IN ('leave.submit','finance.request.submit','work.read','work.create') THEN true
    WHEN p_permission='leave.approve' THEN
      public.emis_verified_role_any(ARRAY[
        'hr_lead','hr_admin','hr_officer','executive_director','executive_lead'
      ])
    WHEN p_permission IN ('finance.manage','finance.view') THEN
      public.emis_verified_role_any(ARRAY[
        'finance_lead','finance-lead','finance_admin','management_finance'
      ])
    WHEN p_permission='financial.approve' THEN
      public.emis_verified_role_any(ARRAY['executive_director','executive_lead'])
    WHEN p_permission IN ('finance.read','financial.review') THEN
      public.emis_verified_role_any(ARRAY[
        'finance_lead','finance-lead','finance_admin','management_finance',
        'staff_finance','executive_director','executive_lead'
      ])
    WHEN p_permission IN ('financial.process','financial.payment.record') THEN
      public.emis_verified_role_any(ARRAY[
        'finance_lead','finance-lead','finance_admin','management_finance','staff_finance'
      ])
    WHEN p_permission IN ('work.assign','work.review') THEN
      public.emis_verified_role_any(ARRAY[
        'executive_director','executive_lead','department_lead','team_lead',
        'vlc_lead','meal_lead','hr_lead','finance_lead','finance-lead','operations_lead'
      ])
    WHEN p_permission IN ('meal.read','meal.check','meal.review') THEN
      public.emis_verified_role_any(ARRAY['meal_lead','meal_reviewer','meal_officer','meal_monitor','meal_collector'])
    WHEN p_permission IN ('vlc.read','vlc.manage') THEN
      public.emis_verified_role_any(ARRAY['vlc_lead','vlc_overview'])
    WHEN p_permission='programme.read' THEN
      public.emis_verified_role_any(ARRAY[
        'vlc_lead','meal_lead','meal_reviewer','executive_director','executive_lead'
      ])
    WHEN p_permission IN ('ops.manage','operations.manage') THEN
      public.ops_is_manager()
    ELSE false
  END
);
$$;
REVOKE ALL ON FUNCTION public.emis_has_permission(text,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.emis_has_permission(text,text,text,text)
  TO authenticated,service_role;

-- Audit/PII retention: reject interactive hard deletion of the new record systems.
REVOKE DELETE ON
  public.meal_results_items,
  public.meal_indicators,
  public.meal_data_forms,
  public.meal_data_responses,
  public.meal_beneficiaries,
  public.meal_field_visits,
  public.meal_evaluations,
  public.meal_feedback,
  public.meal_lessons,
  public.meal_programme_reports,
  public.emis_cross_dept_requests
FROM authenticated;

COMMIT;

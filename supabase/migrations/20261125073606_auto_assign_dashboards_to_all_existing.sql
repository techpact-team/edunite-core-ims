-- Auto-resolve dashboard assignments for all staff records missing one.
-- Maps position/department to an appropriate dashboard key so invitations
-- are no longer blocked by the "role needs a dashboard" validation.

UPDATE public.emis_staff s
SET dashboard_key = v.dashboard_key,
    dashboard_name = v.dashboard_name
FROM (
  SELECT
    staff_id,
    CASE
      WHEN position ILIKE '%executive%' OR position ILIKE '%ceo%' THEN 'executive-dashboard'
      WHEN position ILIKE '%super admin%' OR staff_id = 'D01' THEN 'super_admin'
      WHEN position ILIKE '%hr%' OR position ILIKE '%human%' THEN 'hr-module'
      WHEN position ILIKE '%finance%' AND position ILIKE '%lead%' THEN 'finance_overview_review'
      WHEN position ILIKE '%finance%' THEN 'finance_processing'
      WHEN position ILIKE '%meal%' AND (position ILIKE '%lead%' OR position ILIKE '%coordinator%') THEN 'meal_lead'
      WHEN position ILIKE '%meal%' THEN 'meal_overview'
      WHEN position ILIKE '%vlc%' AND position ILIKE '%lead%' THEN 'vlc_lead'
      WHEN position ILIKE '%vlc%' THEN 'vlc_overview'
      WHEN position ILIKE '%enterprise%' AND position ILIKE '%lead%' THEN 'enterprise_lead'
      WHEN position ILIKE '%enterprise%' THEN 'enterprise_overview'
      WHEN position ILIKE '%give-hope%' OR position ILIKE '%give hope%' THEN 'give_hope_operations'
      WHEN position ILIKE '%ict%' OR position ILIKE '%marketing%' THEN 'recruitment_ict_marketing_overview'
      WHEN position ILIKE '%farm stew%' THEN 'farm_stew_national_overview'
      WHEN position ILIKE '%operations%' THEN 'operations_overview'
      WHEN department_code IN ('FD','FIN') THEN 'finance_processing'
      WHEN department_code IN ('FARM','FS') THEN 'farm_stew_national_overview'
      WHEN department_code IN ('MDPT','MEAL') THEN 'meal_overview'
      WHEN department_code IN ('VLCD','VLC') THEN 'vlc_overview'
      WHEN department_code IN ('EDU','ICTM') THEN 'recruitment_ict_marketing_overview'
      WHEN department_code = 'ENT' THEN 'enterprise_overview'
      WHEN department_code = 'GH' THEN 'give_hope_operations'
      WHEN department_code = 'ADM' THEN 'operations_overview'
      ELSE 'staff-dashboard'
    END AS dashboard_key,
    CASE
      WHEN position ILIKE '%executive%' OR position ILIKE '%ceo%' THEN 'Executive Lead Dashboard'
      WHEN position ILIKE '%super admin%' OR staff_id = 'D01' THEN 'Super Admin Overview'
      WHEN position ILIKE '%hr%' OR position ILIKE '%human%' THEN 'Human Resources Management'
      WHEN position ILIKE '%finance%' AND position ILIKE '%lead%' THEN 'Finance Overview & Review'
      WHEN position ILIKE '%finance%' THEN 'Finance Processing Dashboard'
      WHEN position ILIKE '%meal%' AND (position ILIKE '%lead%' OR position ILIKE '%coordinator%') THEN 'MEAL Lead Dashboard'
      WHEN position ILIKE '%meal%' THEN 'MEAL Department Dashboard'
      WHEN position ILIKE '%vlc%' AND position ILIKE '%lead%' THEN 'VLC Lead Dashboard'
      WHEN position ILIKE '%vlc%' THEN 'Virtual Learning Centre (VLC)'
      WHEN position ILIKE '%enterprise%' AND position ILIKE '%lead%' THEN 'Enterprise Lead Dashboard'
      WHEN position ILIKE '%enterprise%' THEN 'Enterprise Operations'
      WHEN position ILIKE '%give-hope%' OR position ILIKE '%give hope%' THEN 'Give-Hope Operations'
      WHEN position ILIKE '%ict%' OR position ILIKE '%marketing%' THEN 'Edunite ICT & Marketing'
      WHEN position ILIKE '%farm stew%' THEN 'FARM STEW Programmes'
      WHEN position ILIKE '%operations%' THEN 'Operations Overview Dashboard'
      WHEN department_code IN ('FD','FIN') THEN 'Finance Processing Dashboard'
      WHEN department_code IN ('FARM','FS') THEN 'FARM STEW Programmes'
      WHEN department_code IN ('MDPT','MEAL') THEN 'MEAL Department Dashboard'
      WHEN department_code IN ('VLCD','VLC') THEN 'Virtual Learning Centre (VLC)'
      WHEN department_code IN ('EDU','ICTM') THEN 'Edunite ICT & Marketing'
      WHEN department_code = 'ENT' THEN 'Enterprise Operations'
      WHEN department_code = 'GH' THEN 'Give-Hope Operations'
      WHEN department_code = 'ADM' THEN 'Operations Overview Dashboard'
      ELSE 'Regular Staff Dashboard'
    END AS dashboard_name
  FROM public.emis_staff
  WHERE dashboard_key IS NULL OR dashboard_key = ''
) v
WHERE s.staff_id = v.staff_id;

-- Record the bulk auto-configuration in the audit log.
INSERT INTO public.emis_security_audit_logs (action, actor_id, record_ref, record_type, outcome, details)
SELECT
  'DASHBOARD_AUTO_RESOLVED',
  'system',
  'BULK',
  'STAFF',
  'SUCCESS',
  'Bulk auto-assigned missing dashboard_key/dashboard_name to ' || count(*) || ' staff record(s) based on position and department.'
FROM public.emis_staff
WHERE dashboard_key IS NOT NULL AND dashboard_key <> '';
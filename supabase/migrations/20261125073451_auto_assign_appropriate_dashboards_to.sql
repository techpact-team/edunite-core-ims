-- 1. Executive Director / Executive Lead
UPDATE public.emis_staff
SET dashboard_key  = 'executive-dashboard',
    dashboard_name = 'Executive Lead Dashboard'
WHERE department_code IN ('ED','ADM')
  AND lower(position) LIKE '%executive%'
  AND dashboard_key IS NULL;

-- 2. Super Admin (any department)
UPDATE public.emis_staff
SET dashboard_key  = 'super_admin',
    dashboard_name = 'Super Admin Overview'
WHERE lower(position) LIKE '%super admin%'
  AND dashboard_key IS NULL;

-- 3. HR Lead / HR Admin → HR module dashboard
UPDATE public.emis_staff
SET dashboard_key  = 'hr-module',
    dashboard_name = 'Human Resources Management'
WHERE department_code IN ('HR','ADM')
  AND (lower(position) LIKE '%hr%' OR lower(position) LIKE '%human%')
  AND lower(position) NOT LIKE '%executive%'
  AND dashboard_key IS NULL;

-- 4. Finance Lead → finance overview dashboard
UPDATE public.emis_staff
SET dashboard_key  = 'finance_overview_review',
    dashboard_name = 'Finance Overview & Review'
WHERE department_code IN ('FD','FIN')
  AND lower(position) LIKE '%lead%'
  AND dashboard_key IS NULL;

-- 5. Finance staff → finance processing dashboard
UPDATE public.emis_staff
SET dashboard_key  = 'finance_processing',
    dashboard_name = 'Finance Processing Dashboard'
WHERE department_code IN ('FD','FIN')
  AND dashboard_key IS NULL;

-- 6. Admin operations lead
UPDATE public.emis_staff
SET dashboard_key  = 'operations_overview',
    dashboard_name = 'Operations Overview Dashboard'
WHERE department_code = 'ADM'
  AND lower(position) LIKE '%operations%'
  AND dashboard_key IS NULL;

-- 7. Enterprise department
UPDATE public.emis_staff
SET dashboard_key  = 'enterprise_overview',
    dashboard_name = 'Enterprise Operations'
WHERE department_code = 'ENT'
  AND dashboard_key IS NULL;

-- 8. FARM STEW department
UPDATE public.emis_staff
SET dashboard_key  = 'farm_stew_national_overview',
    dashboard_name = 'FARM STEW Programmes'
WHERE department_code = 'FARM'
  AND dashboard_key IS NULL;

-- 9. MEAL department
UPDATE public.emis_staff
SET dashboard_key  = 'meal_overview',
    dashboard_name = 'MEAL Department Dashboard'
WHERE department_code = 'MDPT'
  AND dashboard_key IS NULL;

-- 10. VLC department
UPDATE public.emis_staff
SET dashboard_key  = 'vlc_overview',
    dashboard_name = 'Virtual Learning Centre (VLC)'
WHERE department_code = 'VLCD'
  AND dashboard_key IS NULL;

-- 11. Edunite / ICT & Marketing department
UPDATE public.emis_staff
SET dashboard_key  = 'recruitment_ict_marketing_overview',
    dashboard_name = 'Edunite ICT & Marketing'
WHERE department_code IN ('EDU','ICTM')
  AND dashboard_key IS NULL;

-- 12. Give-Hope department
UPDATE public.emis_staff
SET dashboard_key  = 'give_hope_operations',
    dashboard_name = 'Give-Hope Operations'
WHERE department_code = 'GH'
  AND dashboard_key IS NULL;

-- 13. Any remaining staff without a dashboard → staff-dashboard
UPDATE public.emis_staff
SET dashboard_key  = 'staff-dashboard',
    dashboard_name = 'Regular Staff Dashboard'
WHERE dashboard_key IS NULL;

-- Record the auto-configuration in the audit log
INSERT INTO public.emis_security_audit_logs (action, actor_id, record_ref, record_type, outcome, details)
VALUES (
  'DASHBOARD_AUTO_CONFIGURED',
  'system',
  'ORGANIZATION',
  'SYSTEM',
  'SUCCESS',
  'Automatically assigned appropriate dashboards to all staff members based on department and position, resolving the invitation validation block.'
);
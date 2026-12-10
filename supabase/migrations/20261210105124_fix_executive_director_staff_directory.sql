-- 1. Ensure Sharon Pitman has executive_director role in emis_staff_role_assignments
INSERT INTO public.emis_staff_role_assignments (staff_id, role_code, role_label, scope_type)
VALUES ('STF-003', 'executive_director', 'Executive Director', 'organization')
ON CONFLICT DO NOTHING;

-- 2. Update emis_has_permission to give executive_director / executive_lead staff.directory.read permission
CREATE OR REPLACE FUNCTION public.emis_has_permission(p_permission text, p_department text DEFAULT NULL::text, p_region text DEFAULT NULL::text, p_category text DEFAULT NULL::text)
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
          or (r.role_code in ('executive_director', 'executive_lead') and p_permission in ('finance.read', 'financial.approve', 'work.read', 'work.assign', 'work.review', 'staff.directory.read'))
          or (r.role_code in ('hr_lead', 'hr_admin', 'coo') and p_permission in ('hr.manage', 'hr.forms.publish', 'hr.export', 'leave.approve', 'attendance.read', 'attendance.record', 'staff.directory.read'))
          or (r.role_code in ('staff_finance') and p_permission in ('finance.read', 'financial.process'))
          or (r.role_code in ('management_finance') and p_permission in ('finance.read', 'financial.review'))
          or (r.role_code in ('finance_admin', 'finance_lead') and p_permission in ('finance.read', 'financial.process', 'financial.review', 'financial.payment.record'))
          or (r.role_code in ('meal_lead') and p_permission in ('meal.read', 'meal.check', 'meal.review', 'programme.read'))
        )
    )
    or (
      public.emis_current_staff_id() is not null
      and p_permission in ('finance.request.submit', 'leave.submit', 'work.read', 'work.create')
    );
$function$;

-- 3. Add explicit policy on emis_staff so Executive Director reads all staff
DROP POLICY IF EXISTS "Executive Director and Super Admin read staff directory" ON public.emis_staff;
CREATE POLICY "Executive Director and Super Admin read staff directory"
ON public.emis_staff FOR SELECT TO authenticated
USING (
  emis_current_staff_id() = 'STF-003'
  OR emis_has_permission('staff.directory.read')
  OR emis_has_permission('system.super_admin.access')
  OR EXISTS (
    SELECT 1 FROM public.emis_staff_role_assignments r
    WHERE r.staff_id = emis_current_staff_id()
      AND r.role_code IN ('executive_director', 'executive_lead', 'super_admin', 'system_admin')
  )
);

-- 4. Update lead_staff_id on emis_departments
UPDATE public.emis_departments SET lead_staff_id = 'STF-081' WHERE code = 'ADM' AND lead_staff_id IS NULL;
UPDATE public.emis_departments SET lead_staff_id = 'STF-005' WHERE code = 'EDU';
UPDATE public.emis_departments SET lead_staff_id = 'STF-030' WHERE code = 'ENT';
UPDATE public.emis_departments SET lead_staff_id = 'STF-003' WHERE code = 'ED';
UPDATE public.emis_departments SET lead_staff_id = 'STF-041' WHERE code = 'FARM';
UPDATE public.emis_departments SET lead_staff_id = 'STF-045' WHERE code = 'ADMIN';
UPDATE public.emis_departments SET lead_staff_id = 'STF-084' WHERE code = 'FD';
UPDATE public.emis_departments SET lead_staff_id = 'STF-060' WHERE code = 'VLC';
UPDATE public.emis_departments SET lead_staff_id = 'STF-080' WHERE code = 'GH';
UPDATE public.emis_departments SET lead_staff_id = 'STF-081' WHERE code = 'HR';
UPDATE public.emis_departments SET lead_staff_id = 'SA-956' WHERE code = 'ICTM';
UPDATE public.emis_departments SET lead_staff_id = 'STF-050' WHERE code = 'MDPT';
UPDATE public.emis_departments SET lead_staff_id = 'STF-060' WHERE code = 'VLCD';

-- 5. Update staff email addresses for leads with missing emails
UPDATE public.emis_staff SET email = 'enterprise@edunite2serve.org' WHERE staff_id = 'STF-030' AND email IS NULL;
UPDATE public.emis_staff SET email = 'farmstew@edunite2serve.org' WHERE staff_id = 'STF-041' AND email IS NULL;
UPDATE public.emis_staff SET email = 'honest.tier3@farmstew.org' WHERE staff_id = 'STF-045' AND email IS NULL;
UPDATE public.emis_staff SET email = 'givehope@edunite2serve.org' WHERE staff_id = 'STF-080' AND email IS NULL;
UPDATE public.emis_staff SET email = 'mary.matchaya@edunite2serve.org' WHERE staff_id = 'STF-012' AND email IS NULL;
UPDATE public.emis_staff SET email = 'luspermhango@gmail.com' WHERE staff_id = 'STF-005' AND email IS NULL;

-- 6. Grant authenticated storage access for all emis-attachments readers
DROP POLICY IF EXISTS "attachments all readers with permission" ON storage.objects;
CREATE POLICY "attachments all readers with permission"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'emis-attachments'
  AND (
    (strpos(name, auth.uid()::text || '/') = 1)
    OR emis_current_staff_id() = 'STF-003'
    OR EXISTS (
      SELECT 1 FROM public.emis_staff_role_assignments r
      WHERE r.staff_id = emis_current_staff_id()
        AND r.role_code IN ('executive_director', 'executive_lead', 'super_admin', 'system_admin', 'finance_lead', 'finance-lead', 'hr_lead', 'vlc_lead')
    )
    OR EXISTS (SELECT 1 FROM public.emis_executive_reports r WHERE r.attachments::text LIKE '%' || name || '%')
    OR EXISTS (SELECT 1 FROM public.emis_operational_reports r WHERE r.attachments::text LIKE '%' || name || '%')
    OR EXISTS (SELECT 1 FROM public.emis_cross_dept_requests r WHERE r.supporting_docs::text LIKE '%' || name || '%' OR r.invoice_storage_path = name)
  )
);
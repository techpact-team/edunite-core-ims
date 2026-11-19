-- ==============================================================================
-- EMIS Clean-up Migration: Purge Seed Staff & Normalize Super Admin Identity
-- ==============================================================================

-- 1. Ensure any department lead reference pointing to an unlinked seed staff member is safely cleared
UPDATE public.emis_departments
SET lead_staff_id = NULL
WHERE lead_staff_id IS NOT NULL
  AND lead_staff_id NOT IN (
    SELECT staff_id FROM public.emis_staff_auth_bindings WHERE is_active = true
  );

-- 2. Update the primary Super Admin staff record (bound to Lusungu) so it reflects
-- the authentic Super Admin identity, removing 'Kumvana Kankuzi' permanently.
UPDATE public.emis_staff
SET
  full_name = 'Lusungu',
  position = 'Super Admin',
  email = 'lusungu@edunite2serve.org',
  department_code = NULL,
  department_name = NULL,
  dashboard_key = 'superadmin',
  dashboard_name = 'Super Admin Overview',
  status = 'active'
WHERE staff_id = 'D01'
   OR staff_id IN (
     SELECT staff_id FROM public.emis_staff_auth_bindings WHERE is_active = true
   )
   OR full_name ILIKE '%Kumvana%';

-- 3. Delete access grants belonging to unlinked legacy seeded staff
DELETE FROM public.emis_access_grants
WHERE staff_id != 'D01'
  AND staff_id NOT IN (
    SELECT staff_id FROM public.emis_staff_auth_bindings WHERE is_active = true
  );

-- 4. Delete role assignments belonging to unlinked legacy seeded staff
DELETE FROM public.emis_staff_role_assignments
WHERE staff_id != 'D01'
  AND staff_id NOT IN (
    SELECT staff_id FROM public.emis_staff_auth_bindings WHERE is_active = true
  );

-- 5. Delete department assignments belonging to unlinked legacy seeded staff
DELETE FROM public.emis_staff_department_assignments
WHERE staff_id != 'D01'
  AND staff_id NOT IN (
    SELECT staff_id FROM public.emis_staff_auth_bindings WHERE is_active = true
  );

-- 6. Delete all unlinked seeded staff directory rows (leaving only real Super Admin)
DELETE FROM public.emis_staff
WHERE staff_id != 'D01'
  AND staff_id NOT IN (
    SELECT staff_id FROM public.emis_staff_auth_bindings WHERE is_active = true
  );

-- 7. Ensure the primary Super Admin has the required system.super_admin.access grant
INSERT INTO public.emis_access_grants (staff_id, permission, scope_type, scope_id)
SELECT staff_id, 'system.super_admin.access', 'organization', ''
FROM public.emis_staff
WHERE staff_id = 'D01'
   OR staff_id IN (
     SELECT staff_id FROM public.emis_staff_auth_bindings WHERE is_active = true
   )
ON CONFLICT (staff_id, permission, scope_type, scope_id) DO NOTHING;

-- 8. Ensure the primary Super Admin has the super_admin role assignment
INSERT INTO public.emis_staff_role_assignments (staff_id, role_code, role_label, scope_type, scope_id)
SELECT staff_id, 'super_admin', 'Super Admin', 'organization', ''
FROM public.emis_staff
WHERE staff_id = 'D01'
   OR staff_id IN (
     SELECT staff_id FROM public.emis_staff_auth_bindings WHERE is_active = true
   )
ON CONFLICT (staff_id, role_code, scope_type, scope_id) DO NOTHING;

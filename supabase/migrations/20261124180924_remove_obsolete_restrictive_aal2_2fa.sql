-- 1. Drop the restrictive AAL2 policy on emis_invitations (as agreed: no separate 2FA flow for this phase)
DROP POLICY IF EXISTS emis_require_aal2_emis_invitations ON public.emis_invitations;
DROP POLICY IF EXISTS emis_require_aal2_emis_security_audit_logs ON public.emis_security_audit_logs;
DROP POLICY IF EXISTS emis_require_aal2_emis_staff ON public.emis_staff;
DROP POLICY IF EXISTS emis_require_aal2_emis_staff_role_assignments ON public.emis_staff_role_assignments;
DROP POLICY IF EXISTS emis_require_aal2_emis_staff_auth_bindings ON public.emis_staff_auth_bindings;
DROP POLICY IF EXISTS emis_require_aal2_emis_access_grants ON public.emis_access_grants;
DROP POLICY IF EXISTS emis_require_aal2_emis_attendance_records ON public.emis_attendance_records;

-- 2. Ensure grants on emis_invitations and emis_security_audit_logs
GRANT ALL ON public.emis_invitations TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_invitations TO authenticated;

GRANT ALL ON public.emis_security_audit_logs TO service_role;
GRANT SELECT, INSERT ON public.emis_security_audit_logs TO authenticated;

-- 3. Replace the RLS policy on emis_invitations with a clean policy that checks either super_admin role, system.super_admin.access grant, or direct staff match
DROP POLICY IF EXISTS emis_invitations_admin_policy ON public.emis_invitations;
CREATE POLICY emis_invitations_admin_policy ON public.emis_invitations
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.emis_staff_auth_bindings b
      LEFT JOIN public.emis_staff_role_assignments r ON r.staff_id = b.staff_id
      LEFT JOIN public.emis_access_grants g ON g.staff_id = b.staff_id
      WHERE b.auth_user_id = auth.uid()
        AND b.is_active
        AND (
          r.role_code = ANY (ARRAY['super_admin'::text, 'system_admin'::text])
          OR g.permission = 'system.super_admin.access'
        )
    )
    OR auth.role() = 'service_role'
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.emis_staff_auth_bindings b
      LEFT JOIN public.emis_staff_role_assignments r ON r.staff_id = b.staff_id
      LEFT JOIN public.emis_access_grants g ON g.staff_id = b.staff_id
      WHERE b.auth_user_id = auth.uid()
        AND b.is_active
        AND (
          r.role_code = ANY (ARRAY['super_admin'::text, 'system_admin'::text])
          OR g.permission = 'system.super_admin.access'
        )
    )
    OR auth.role() = 'service_role'
  );
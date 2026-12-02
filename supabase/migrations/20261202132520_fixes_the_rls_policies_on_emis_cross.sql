-- ============================================================================
-- 4. Fix emis_cross_dept_requests RLS (use emis_current_staff_id, not auth.uid)
-- ============================================================================
DROP POLICY IF EXISTS "Staff read own cross-dept requests" ON public.emis_cross_dept_requests;
CREATE POLICY "Staff read own cross-dept requests"
  ON public.emis_cross_dept_requests
  FOR SELECT TO authenticated
  USING (
    public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('work.read')
    OR created_by_staff_id = public.emis_current_staff_id()
    OR originating_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = public.emis_current_staff_id()
    )
    OR receiving_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = public.emis_current_staff_id()
    )
  );

DROP POLICY IF EXISTS "Staff create cross-dept requests" ON public.emis_cross_dept_requests;
CREATE POLICY "Staff create cross-dept requests"
  ON public.emis_cross_dept_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    public.emis_has_permission('system.super_admin.access')
    OR originating_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = public.emis_current_staff_id()
    )
  );

DROP POLICY IF EXISTS "Staff update own cross-dept requests" ON public.emis_cross_dept_requests;
CREATE POLICY "Staff update own cross-dept requests"
  ON public.emis_cross_dept_requests
  FOR UPDATE TO authenticated
  USING (
    public.emis_has_permission('system.super_admin.access')
    OR originating_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = public.emis_current_staff_id()
    )
    OR receiving_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = public.emis_current_staff_id()
    )
  )
  WITH CHECK (
    public.emis_has_permission('system.super_admin.access')
    OR originating_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = public.emis_current_staff_id()
    )
    OR receiving_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = public.emis_current_staff_id()
    )
  );
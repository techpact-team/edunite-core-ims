-- ============================================================================
-- 5. Tighten emis_staff_tasks RLS (remove OR user_id IS NULL bypass)
-- ============================================================================
DROP POLICY IF EXISTS "Users can insert own tasks" ON public.emis_staff_tasks;
CREATE POLICY "Users can insert own tasks" ON public.emis_staff_tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    OR (
      staff_id IS NOT NULL
      AND staff_id = public.emis_current_staff_id()
    )
  );

DROP POLICY IF EXISTS "Department leads insert department tasks" ON public.emis_staff_tasks;
CREATE POLICY "Department leads insert department tasks" ON public.emis_staff_tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    OR (
      department_code IS NOT NULL
      AND department_code = (
        SELECT s.department_code FROM public.emis_staff s
        WHERE s.staff_id = public.emis_current_staff_id()
        LIMIT 1
      )
      AND (
        public.emis_has_permission('work.assign', department_code, null, null)
        OR EXISTS (
          SELECT 1 FROM public.emis_staff_role_assignments ra
          WHERE ra.staff_id = public.emis_current_staff_id()
            AND ra.role_code IN ('vlc_lead', 'meal_lead', 'finance_lead', 'hr_lead', 'coo', 'executive_director', 'executive_lead', 'super_admin', 'system_admin')
        )
      )
    )
  );

DROP POLICY IF EXISTS "Users can read own tasks" ON public.emis_staff_tasks;
CREATE POLICY "Users can read own tasks" ON public.emis_staff_tasks
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR (staff_id IS NOT NULL AND staff_id = public.emis_current_staff_id())
    OR (assigned_to_staff_id IS NOT NULL AND assigned_to_staff_id = public.emis_current_staff_id())
  );
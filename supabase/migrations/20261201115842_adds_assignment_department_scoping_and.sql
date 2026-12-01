-- VLC Lead task management: department-scoped staff tasks, assignment + comments.
ALTER TABLE public.emis_staff_tasks
  ADD COLUMN IF NOT EXISTS assigned_to_staff_id text REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS department_code text,
  ADD COLUMN IF NOT EXISTS comments jsonb DEFAULT '[]'::jsonb;

UPDATE public.emis_staff_tasks t
SET department_code = s.department_code
FROM public.emis_staff s
WHERE t.staff_id = s.staff_id AND t.department_code IS NULL;

CREATE INDEX IF NOT EXISTS idx_emis_staff_tasks_dept ON public.emis_staff_tasks(department_code);
CREATE INDEX IF NOT EXISTS idx_emis_staff_tasks_assigned ON public.emis_staff_tasks(assigned_to_staff_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_staff_tasks TO authenticated;
GRANT ALL ON public.emis_staff_tasks TO service_role;

DROP POLICY IF EXISTS "Department leads read department tasks" ON public.emis_staff_tasks;
CREATE POLICY "Department leads read department tasks" ON public.emis_staff_tasks
  FOR SELECT TO authenticated
  USING (
    department_code IS NOT NULL
    AND department_code = (
      SELECT s.department_code FROM public.emis_staff s
      JOIN public.emis_staff_auth_bindings b ON b.staff_id = s.staff_id
      WHERE b.auth_user_id = auth.uid() AND b.is_active
        AND s.department_code = emis_staff_tasks.department_code
        AND (
          s.position ILIKE '%Lead%'
          OR EXISTS (
            SELECT 1 FROM public.emis_access_grants g
            WHERE g.staff_id = s.staff_id
              AND g.permission IN ('work.review', 'work.assign')
              AND g.scope_type = 'department'
              AND (g.expires_at IS NULL OR g.expires_at > now())
          )
        )
      LIMIT 1
    )
  );

DROP POLICY IF EXISTS "Department leads update department tasks" ON public.emis_staff_tasks;
CREATE POLICY "Department leads update department tasks" ON public.emis_staff_tasks
  FOR UPDATE TO authenticated
  USING (
    department_code IS NOT NULL
    AND department_code = (
      SELECT s.department_code FROM public.emis_staff s
      JOIN public.emis_staff_auth_bindings b ON b.staff_id = s.staff_id
      WHERE b.auth_user_id = auth.uid() AND b.is_active
        AND s.department_code = emis_staff_tasks.department_code
        AND (
          s.position ILIKE '%Lead%'
          OR EXISTS (
            SELECT 1 FROM public.emis_access_grants g
            WHERE g.staff_id = s.staff_id
              AND g.permission IN ('work.review', 'work.assign')
              AND g.scope_type = 'department'
              AND (g.expires_at IS NULL OR g.expires_at > now())
          )
        )
      LIMIT 1
    )
  )
  WITH CHECK (true);

DROP POLICY IF EXISTS "Department leads insert department tasks" ON public.emis_staff_tasks;
CREATE POLICY "Department leads insert department tasks" ON public.emis_staff_tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      department_code IS NOT NULL
      AND department_code = (
        SELECT s.department_code FROM public.emis_staff s
        JOIN public.emis_staff_auth_bindings b ON b.staff_id = s.staff_id
        WHERE b.auth_user_id = auth.uid() AND b.is_active
          AND s.department_code = emis_staff_tasks.department_code
          AND (
            s.position ILIKE '%Lead%'
            OR EXISTS (
              SELECT 1 FROM public.emis_access_grants g
              WHERE g.staff_id = s.staff_id
                AND g.permission IN ('work.review', 'work.assign')
                AND g.scope_type = 'department'
                AND (g.expires_at IS NULL OR g.expires_at > now())
            )
          )
        LIMIT 1
      )
    )
    OR auth.uid() = user_id
    OR user_id IS NULL
  );

DROP POLICY IF EXISTS "Department leads delete department tasks" ON public.emis_staff_tasks;
CREATE POLICY "Department leads delete department tasks" ON public.emis_staff_tasks
  FOR DELETE TO authenticated
  USING (
    department_code IS NOT NULL
    AND department_code = (
      SELECT s.department_code FROM public.emis_staff s
      JOIN public.emis_staff_auth_bindings b ON b.staff_id = s.staff_id
      WHERE b.auth_user_id = auth.uid() AND b.is_active
        AND s.department_code = emis_staff_tasks.department_code
        AND (
          s.position ILIKE '%Lead%'
          OR EXISTS (
            SELECT 1 FROM public.emis_access_grants g
            WHERE g.staff_id = s.staff_id
              AND g.permission IN ('work.review', 'work.assign')
              AND g.scope_type = 'department'
              AND (g.expires_at IS NULL OR g.expires_at > now())
          )
        )
      LIMIT 1
    )
  );

DROP POLICY IF EXISTS "Leads read own department staff" ON public.emis_staff;
CREATE POLICY "Leads read own department staff" ON public.emis_staff
  FOR SELECT TO authenticated
  USING (
    department_code = (
      SELECT s.department_code FROM public.emis_staff s
      JOIN public.emis_staff_auth_bindings b ON b.staff_id = s.staff_id
      WHERE b.auth_user_id = auth.uid() AND b.is_active
        AND s.department_code = emis_staff.department_code
        AND (
          s.position ILIKE '%Lead%'
          OR EXISTS (
            SELECT 1 FROM public.emis_access_grants g
            WHERE g.staff_id = s.staff_id
              AND g.permission IN ('work.review', 'work.assign')
              AND g.scope_type = 'department'
              AND (g.expires_at IS NULL OR g.expires_at > now())
          )
        )
      LIMIT 1
    )
  );
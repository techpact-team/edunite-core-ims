CREATE TABLE IF NOT EXISTS public.emis_staff_tasks (
  task_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  staff_id text REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  title text NOT NULL,
  description text DEFAULT '',
  progression text NOT NULL DEFAULT 'todo' CHECK (progression IN ('todo', 'in_progress', 'pending_review', 'done')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  due_date date,
  jira_key text,
  jira_issue_type text DEFAULT 'Task',
  position integer NOT NULL DEFAULT 0,
  tags text[] DEFAULT '{}'::text[],
  estimated_hours numeric(6,2),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_emis_staff_tasks_user ON public.emis_staff_tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_emis_staff_tasks_staff ON public.emis_staff_tasks(staff_id);
CREATE INDEX IF NOT EXISTS idx_emis_staff_tasks_progression ON public.emis_staff_tasks(progression);

GRANT ALL ON public.emis_staff_tasks TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_staff_tasks TO authenticated;

ALTER TABLE public.emis_staff_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own tasks" ON public.emis_staff_tasks;
CREATE POLICY "Users can read own tasks" ON public.emis_staff_tasks
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR (staff_id IS NOT NULL AND staff_id IN (
      SELECT b.staff_id FROM public.emis_staff_auth_bindings b WHERE b.auth_user_id = auth.uid() AND b.is_active
    ))
  );

DROP POLICY IF EXISTS "Users can insert own tasks" ON public.emis_staff_tasks;
CREATE POLICY "Users can insert own tasks" ON public.emis_staff_tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    OR user_id IS NULL
  );

DROP POLICY IF EXISTS "Users can update own tasks" ON public.emis_staff_tasks;
CREATE POLICY "Users can update own tasks" ON public.emis_staff_tasks
  FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id
    OR (staff_id IS NOT NULL AND staff_id IN (
      SELECT b.staff_id FROM public.emis_staff_auth_bindings b WHERE b.auth_user_id = auth.uid() AND b.is_active
    ))
  )
  WITH CHECK (true);

DROP POLICY IF EXISTS "Users can delete own tasks" ON public.emis_staff_tasks;
CREATE POLICY "Users can delete own tasks" ON public.emis_staff_tasks
  FOR DELETE TO authenticated
  USING (
    auth.uid() = user_id
    OR (staff_id IS NOT NULL AND staff_id IN (
      SELECT b.staff_id FROM public.emis_staff_auth_bindings b WHERE b.auth_user_id = auth.uid() AND b.is_active
    ))
  );
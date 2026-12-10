-- Unified Organisational Workflow System
-- Extends the existing emis_cross_dept_requests table with the full central
-- request model (requesting employee, category, assigned reviewer, required
-- completion date, rejection reason, forwarding lineage) and adds two new
-- tables: emis_workflow_history (central activity history) and
-- emis_workflow_tasks (linked task/action tracking). Existing modules keep
-- working unchanged — this only adds columns and tables.

-- ---------------------------------------------------------------------------
-- 1. Extend emis_cross_dept_requests
-- ---------------------------------------------------------------------------
ALTER TABLE public.emis_cross_dept_requests
  ADD COLUMN IF NOT EXISTS requesting_employee text,
  ADD COLUMN IF NOT EXISTS request_category text DEFAULT 'General',
  ADD COLUMN IF NOT EXISTS assigned_reviewer text,
  ADD COLUMN IF NOT EXISTS required_completion_date timestamptz,
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS parent_request_id uuid,
  ADD COLUMN IF NOT EXISTS original_reference text;

-- Self-reference for forwarded requests (preserves lineage).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'emis_cross_dept_parent_fk'
  ) THEN
    ALTER TABLE public.emis_cross_dept_requests
      ADD CONSTRAINT emis_cross_dept_parent_fk
      FOREIGN KEY (parent_request_id)
      REFERENCES public.emis_cross_dept_requests(id) ON DELETE SET NULL;
  END IF;
END$$;

-- Widen the status lifecycle to the unified set while keeping legacy values.
ALTER TABLE public.emis_cross_dept_requests DROP CONSTRAINT IF EXISTS emis_cross_dept_requests_status_check;
ALTER TABLE public.emis_cross_dept_requests
  ADD CONSTRAINT emis_cross_dept_requests_status_check
  CHECK (status IN (
    'Draft','Submitted','Under Review','Returned for Correction','Resubmitted',
    'Approved','In Progress','Completed','Verified','Closed','Rejected',
    -- legacy values retained for existing rows
    'Assigned','Cancelled','Approved by Executive Director','Forwarded to Executive Director'
  ));

-- Index for inbox / reporting lookups.
CREATE INDEX IF NOT EXISTS emis_cross_dept_status_idx
  ON public.emis_cross_dept_requests (status);
CREATE INDEX IF NOT EXISTS emis_cross_dept_receiving_idx
  ON public.emis_cross_dept_requests (receiving_department_code);
CREATE INDEX IF NOT EXISTS emis_cross_dept_parent_idx
  ON public.emis_cross_dept_requests (parent_request_id);

-- ---------------------------------------------------------------------------
-- 2. Central activity history
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.emis_workflow_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.emis_cross_dept_requests(id) ON DELETE CASCADE,
  actor_staff_id text,
  actor_name text,
  action text NOT NULL,
  from_status text,
  to_status text,
  comments text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.emis_workflow_history TO authenticated;
GRANT ALL ON public.emis_workflow_history TO service_role;
ALTER TABLE public.emis_workflow_history ENABLE ROW LEVEL SECURITY;

-- Read history for requests your department is party to.
CREATE POLICY "Staff read workflow history"
  ON public.emis_workflow_history FOR SELECT TO authenticated
  USING (
    request_id IN (
      SELECT cr.id FROM public.emis_cross_dept_requests cr
      WHERE cr.originating_department_code IN (
        SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = auth.uid()::text
      ) OR cr.receiving_department_code IN (
        SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = auth.uid()::text
      )
    )
  );

-- Insert history for requests your department is party to.
CREATE POLICY "Staff insert workflow history"
  ON public.emis_workflow_history FOR INSERT TO authenticated
  WITH CHECK (
    request_id IN (
      SELECT cr.id FROM public.emis_cross_dept_requests cr
      WHERE cr.originating_department_code IN (
        SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = auth.uid()::text
      ) OR cr.receiving_department_code IN (
        SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = auth.uid()::text
      )
    )
  );

CREATE INDEX IF NOT EXISTS emis_workflow_history_request_idx
  ON public.emis_workflow_history (request_id, created_at);

-- ---------------------------------------------------------------------------
-- 3. Linked task / action tracking
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.emis_workflow_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.emis_cross_dept_requests(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text DEFAULT '',
  responsible_employee text,
  responsible_staff_id text,
  department_code text,
  deadline timestamptz,
  priority text NOT NULL DEFAULT 'Normal' CHECK (priority IN ('Low','Normal','High','Urgent')),
  progress integer NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending','In Progress','Completed','Verified','Closed')),
  comments jsonb NOT NULL DEFAULT '[]'::jsonb,
  evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by_staff_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

GRANT SELECT, INSERT, UPDATE ON public.emis_workflow_tasks TO authenticated;
GRANT ALL ON public.emis_workflow_tasks TO service_role;
ALTER TABLE public.emis_workflow_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff read workflow tasks"
  ON public.emis_workflow_tasks FOR SELECT TO authenticated
  USING (
    request_id IN (
      SELECT cr.id FROM public.emis_cross_dept_requests cr
      WHERE cr.originating_department_code IN (
        SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = auth.uid()::text
      ) OR cr.receiving_department_code IN (
        SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = auth.uid()::text
      )
    )
    OR responsible_staff_id = auth.uid()::text
  );

CREATE POLICY "Staff insert workflow tasks"
  ON public.emis_workflow_tasks FOR INSERT TO authenticated
  WITH CHECK (
    request_id IN (
      SELECT cr.id FROM public.emis_cross_dept_requests cr
      WHERE cr.originating_department_code IN (
        SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = auth.uid()::text
      ) OR cr.receiving_department_code IN (
        SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = auth.uid()::text
      )
    )
  );

CREATE POLICY "Staff update workflow tasks"
  ON public.emis_workflow_tasks FOR UPDATE TO authenticated
  USING (
    request_id IN (
      SELECT cr.id FROM public.emis_cross_dept_requests cr
      WHERE cr.originating_department_code IN (
        SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = auth.uid()::text
      ) OR cr.receiving_department_code IN (
        SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = auth.uid()::text
      )
    )
    OR responsible_staff_id = auth.uid()::text
  );

CREATE INDEX IF NOT EXISTS emis_workflow_tasks_request_idx
  ON public.emis_workflow_tasks (request_id);
CREATE INDEX IF NOT EXISTS emis_workflow_tasks_responsible_idx
  ON public.emis_workflow_tasks (responsible_staff_id);

-- updated_at maintenance for tasks.
CREATE OR REPLACE FUNCTION public.emis_workflow_tasks_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  IF NEW.status IN ('Completed','Verified','Closed') AND NEW.completed_at IS NULL THEN
    NEW.completed_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS emis_workflow_tasks_touch_updated ON public.emis_workflow_tasks;
CREATE TRIGGER emis_workflow_tasks_touch_updated
  BEFORE UPDATE ON public.emis_workflow_tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.emis_workflow_tasks_touch_updated_at();

REVOKE EXECUTE ON FUNCTION public.emis_workflow_tasks_touch_updated_at() FROM PUBLIC;
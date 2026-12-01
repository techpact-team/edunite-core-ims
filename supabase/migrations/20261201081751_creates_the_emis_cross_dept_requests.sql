-- Cross-department coordination requests
CREATE TABLE IF NOT EXISTS public.emis_cross_dept_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  originating_department_code text NOT NULL,
  receiving_department_code text NOT NULL,
  responsible_officer text,
  priority text NOT NULL DEFAULT 'Normal' CHECK (priority IN ('Low','Normal','High','Urgent')),
  title text NOT NULL,
  description text DEFAULT '',
  status text NOT NULL DEFAULT 'Submitted' CHECK (status IN ('Draft','Submitted','Assigned','In Progress','Returned for Correction','Resubmitted','Approved','Completed','Verified','Cancelled')),
  due_date timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_by_staff_id text,
  supporting_docs jsonb NOT NULL DEFAULT '[]'::jsonb,
  comments jsonb NOT NULL DEFAULT '[]'::jsonb
);

-- Grants: authenticated users can read/insert/update; service role full access
GRANT SELECT, INSERT, UPDATE ON public.emis_cross_dept_requests TO authenticated;
GRANT ALL ON public.emis_cross_dept_requests TO service_role;

-- Enable RLS
ALTER TABLE public.emis_cross_dept_requests ENABLE ROW LEVEL SECURITY;

-- A staff member may read requests they originate or that are directed at their department.
-- We resolve their department via emis_staff.
CREATE POLICY "Staff read own cross-dept requests"
  ON public.emis_cross_dept_requests
  FOR SELECT TO authenticated
  USING (
    originating_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = auth.uid()::text
    )
    OR receiving_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = auth.uid()::text
    )
  );

-- Authenticated users may create requests originating from their own department.
CREATE POLICY "Staff create cross-dept requests"
  ON public.emis_cross_dept_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    originating_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = auth.uid()::text
    )
  );

-- Authenticated users may update requests they can read (advance status, add comments).
CREATE POLICY "Staff update own cross-dept requests"
  ON public.emis_cross_dept_requests
  FOR UPDATE TO authenticated
  USING (
    originating_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = auth.uid()::text
    )
    OR receiving_department_code IN (
      SELECT s.department_code FROM public.emis_staff s WHERE s.staff_id = auth.uid()::text
    )
  );

-- updated_at maintenance
CREATE OR REPLACE FUNCTION public.emis_cross_dept_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS emis_cross_dept_touch_updated ON public.emis_cross_dept_requests;
CREATE TRIGGER emis_cross_dept_touch_updated
  BEFORE UPDATE ON public.emis_cross_dept_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.emis_cross_dept_touch_updated_at();

REVOKE EXECUTE ON FUNCTION public.emis_cross_dept_touch_updated_at() FROM PUBLIC;
CREATE TABLE IF NOT EXISTS public.emis_hr_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id text NOT NULL REFERENCES public.emis_staff(staff_id) ON DELETE CASCADE,
  request_type text NOT NULL DEFAULT 'General Enquiry',
  subject text NOT NULL CHECK (length(trim(subject)) BETWEEN 2 AND 200),
  description text NOT NULL CHECK (length(trim(description)) BETWEEN 1 AND 4000),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','submitted','reviewed','approved','rejected','returned')),
  feedback text NOT NULL DEFAULT '',
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_emis_hr_requests_staff ON public.emis_hr_requests(staff_id);
CREATE INDEX IF NOT EXISTS idx_emis_hr_requests_status ON public.emis_hr_requests(status);

ALTER TABLE public.emis_hr_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS emis_hr_requests_read ON public.emis_hr_requests;
CREATE POLICY emis_hr_requests_read ON public.emis_hr_requests
  FOR SELECT TO authenticated
  USING (
    staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('system.super_admin.access')
  );

DROP POLICY IF EXISTS emis_hr_requests_insert ON public.emis_hr_requests;
CREATE POLICY emis_hr_requests_insert ON public.emis_hr_requests
  FOR INSERT TO authenticated
  WITH CHECK (staff_id = public.emis_current_staff_id());

DROP POLICY IF EXISTS emis_hr_requests_admin ON public.emis_hr_requests;
CREATE POLICY emis_hr_requests_admin ON public.emis_hr_requests
  FOR UPDATE TO authenticated
  USING (
    public.emis_has_permission('system.super_admin.access')
  );

GRANT SELECT, INSERT, UPDATE ON public.emis_hr_requests TO authenticated;
GRANT ALL ON public.emis_hr_requests TO service_role;
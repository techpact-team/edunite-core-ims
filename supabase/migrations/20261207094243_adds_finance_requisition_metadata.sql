ALTER TABLE public.emis_cross_dept_requests
  ADD COLUMN IF NOT EXISTS amount numeric(14, 2),
  ADD COLUMN IF NOT EXISTS currency text,
  ADD COLUMN IF NOT EXISTS cfo_comments text,
  ADD COLUMN IF NOT EXISTS forwarded_to_ed_at timestamptz,
  ADD COLUMN IF NOT EXISTS ed_decision text,
  ADD COLUMN IF NOT EXISTS ed_decision_at timestamptz,
  ADD COLUMN IF NOT EXISTS ed_decided_by_staff_id text,
  ADD COLUMN IF NOT EXISTS ed_feedback text,
  ADD COLUMN IF NOT EXISTS invoice_requested_at timestamptz,
  ADD COLUMN IF NOT EXISTS invoice_requested_by_staff_id text,
  ADD COLUMN IF NOT EXISTS invoice_request_instructions text,
  ADD COLUMN IF NOT EXISTS invoice_reference text,
  ADD COLUMN IF NOT EXISTS invoice_storage_path text,
  ADD COLUMN IF NOT EXISTS invoice_submitted_at timestamptz,
  ADD COLUMN IF NOT EXISTS invoice_feedback text,
  ADD COLUMN IF NOT EXISTS invoice_feedback_at timestamptz;

CREATE POLICY "Executive read forwarded finance requisitions"
  ON public.emis_cross_dept_requests
  FOR SELECT TO authenticated
  USING (
    forwarded_to_ed_at IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.emis_staff s
      WHERE s.staff_id = emis_current_staff_id()
        AND s.department_code = 'ED'
    )
  );

CREATE POLICY "Executive decide forwarded finance requisitions"
  ON public.emis_cross_dept_requests
  FOR UPDATE TO authenticated
  USING (
    forwarded_to_ed_at IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.emis_staff s
      WHERE s.staff_id = emis_current_staff_id()
        AND s.department_code = 'ED'
    )
  )
  WITH CHECK (
    forwarded_to_ed_at IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.emis_staff s
      WHERE s.staff_id = emis_current_staff_id()
        AND s.department_code = 'ED'
    )
  );
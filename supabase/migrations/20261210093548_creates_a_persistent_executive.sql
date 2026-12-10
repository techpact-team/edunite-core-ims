CREATE TABLE IF NOT EXISTS public.emis_executive_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text UNIQUE NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  department_code text,
  assigned_to_staff_id text NOT NULL,
  issued_by_staff_id text NOT NULL,
  date_issued date NOT NULL DEFAULT CURRENT_DATE,
  implementation_deadline date,
  priority text NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low','medium','high','urgent')),
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN (
      'draft','issued','acknowledged','in_progress',
      'submitted_for_verification','verified','closed','returned'
    )),
  supporting_documents jsonb NOT NULL DEFAULT '[]'::jsonb,
  progress_updates jsonb NOT NULL DEFAULT '[]'::jsonb,
  verification_note text NOT NULL DEFAULT '',
  verified_by text,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.emis_staff_tasks
  ADD COLUMN IF NOT EXISTS linked_decision_id uuid;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_executive_decisions TO authenticated;
GRANT ALL ON public.emis_executive_decisions TO service_role;

ALTER TABLE public.emis_executive_decisions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Executive decisions issuer reads"
  ON public.emis_executive_decisions
  FOR SELECT TO authenticated
  USING (
    issued_by_staff_id = emis_current_staff_id()
    OR assigned_to_staff_id = emis_current_staff_id()
    OR emis_has_permission('system.super_admin.access')
  );

CREATE POLICY "Executive creates decisions"
  ON public.emis_executive_decisions
  FOR INSERT TO authenticated
  WITH CHECK (
    issued_by_staff_id = emis_current_staff_id()
    OR emis_has_permission('system.super_admin.access')
  );

CREATE POLICY "Executive updates own decisions"
  ON public.emis_executive_decisions
  FOR UPDATE TO authenticated
  USING (
    issued_by_staff_id = emis_current_staff_id()
    OR assigned_to_staff_id = emis_current_staff_id()
    OR emis_has_permission('system.super_admin.access')
  )
  WITH CHECK (
    issued_by_staff_id = emis_current_staff_id()
    OR assigned_to_staff_id = emis_current_staff_id()
    OR emis_has_permission('system.super_admin.access')
  );

CREATE POLICY "Executive deletes own decisions"
  ON public.emis_executive_decisions
  FOR DELETE TO authenticated
  USING (
    issued_by_staff_id = emis_current_staff_id()
    OR emis_has_permission('system.super_admin.access')
  );

CREATE OR REPLACE FUNCTION public.emis_touch_executive_decision_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS emis_executive_decision_touch_updated ON public.emis_executive_decisions;
CREATE TRIGGER emis_executive_decision_touch_updated
  BEFORE UPDATE ON public.emis_executive_decisions
  FOR EACH ROW EXECUTE FUNCTION public.emis_touch_executive_decision_updated_at();

REVOKE EXECUTE ON FUNCTION public.emis_touch_executive_decision_updated_at() FROM PUBLIC;
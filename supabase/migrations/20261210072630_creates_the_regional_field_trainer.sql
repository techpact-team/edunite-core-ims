-- Regional Field Trainer Dashboard — persistent field reporting tables.
-- Scoped per-trainer via RLS on auth.uid() = created_by, with the National
-- Coordinator granted read/review access so the future NC dashboard can
-- receive submitted records without further schema change. No seed data.

CREATE OR REPLACE FUNCTION public.emis_field_staff_id_for_auth(_uid uuid)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT b.staff_id
  FROM public.emis_staff_auth_bindings b
  WHERE b.auth_user_id = _uid AND b.is_active
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.emis_field_is_national_coordinator(_uid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.emis_staff_auth_bindings b
    JOIN public.emis_staff s ON s.staff_id = b.staff_id
    WHERE b.auth_user_id = _uid
      AND b.is_active
      AND s.dashboard_key = 'national_coordinator'
      AND s.status = 'active'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.emis_field_staff_id_for_auth(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.emis_field_is_national_coordinator(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.emis_field_staff_id_for_auth(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.emis_field_is_national_coordinator(uuid) TO authenticated, service_role;

CREATE TABLE IF NOT EXISTS public.emis_field_training_sessions (
  record_id    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference    text NOT NULL,
  created_by   uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  staff_id     text REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  title        text NOT NULL,
  training_date date,
  region       text DEFAULT '',
  community    text DEFAULT '',
  topic        text DEFAULT '',
  description  text DEFAULT '',
  participants integer,
  trainer_name text DEFAULT '',
  outcomes     text DEFAULT '',
  attachments  jsonb NOT NULL DEFAULT '[]'::jsonb,
  status       text NOT NULL DEFAULT 'submitted' CHECK (status IN ('draft','submitted')),
  submitted_at timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_emis_field_training_owner ON public.emis_field_training_sessions(created_by);
CREATE INDEX IF NOT EXISTS idx_emis_field_training_status ON public.emis_field_training_sessions(status);

CREATE TABLE IF NOT EXISTS public.emis_field_success_stories (
  record_id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference      text NOT NULL,
  created_by      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  staff_id       text REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  title          text NOT NULL,
  collection_date date,
  region         text DEFAULT '',
  community      text DEFAULT '',
  description    text DEFAULT '',
  outcomes       text DEFAULT '',
  recorded_by    text DEFAULT '',
  consent_status text NOT NULL DEFAULT 'not_set' CHECK (consent_status IN ('not_set','granted','denied','anonymous')),
  consent_notes  text DEFAULT '',
  attachments    jsonb NOT NULL DEFAULT '[]'::jsonb,
  status         text NOT NULL DEFAULT 'submitted' CHECK (status IN ('draft','submitted')),
  submitted_at   timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_emis_field_stories_owner ON public.emis_field_success_stories(created_by);

CREATE TABLE IF NOT EXISTS public.emis_field_corrected_issues (
  record_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference        text NOT NULL,
  created_by       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  staff_id         text REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  title            text NOT NULL,
  region           text DEFAULT '',
  community        text DEFAULT '',
  date_identified  date,
  issue_description text DEFAULT '',
  corrective_action text DEFAULT '',
  date_corrected   date,
  corrected_by     text DEFAULT '',
  outcome          text DEFAULT '',
  attachments      jsonb NOT NULL DEFAULT '[]'::jsonb,
  status          text NOT NULL DEFAULT 'reported' CHECK (status IN ('reported','in_progress','corrected','verified')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_emis_field_issues_owner ON public.emis_field_corrected_issues(created_by);
CREATE INDEX IF NOT EXISTS idx_emis_field_issues_status ON public.emis_field_corrected_issues(status);

CREATE TABLE IF NOT EXISTS public.emis_field_coordinator_reports (
  record_id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference                 text NOT NULL,
  created_by                uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  staff_id                  text REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  title                     text NOT NULL,
  report_type               text NOT NULL DEFAULT 'consolidated' CHECK (report_type IN ('training','stories','issues','consolidated')),
  reporting_period          text DEFAULT '',
  region_scope              text DEFAULT '',
  summary                   text DEFAULT '',
  related_training          jsonb NOT NULL DEFAULT '[]'::jsonb,
  related_stories           jsonb NOT NULL DEFAULT '[]'::jsonb,
  related_issues            jsonb NOT NULL DEFAULT '[]'::jsonb,
  attachments               jsonb NOT NULL DEFAULT '[]'::jsonb,
  intended_recipient_staff_id text,
  status                    text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','delivered','reviewed','refinements_requested')),
  submitted_at              timestamptz,
  reviewed_at               timestamptz,
  review_feedback           text DEFAULT '',
  reviewer_staff_id         text,
  created_at                timestamptz NOT NULL DEFAULT now(),
  updated_at                timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_emis_field_reports_owner ON public.emis_field_coordinator_reports(created_by);
CREATE INDEX IF NOT EXISTS idx_emis_field_reports_status ON public.emis_field_coordinator_reports(status);
CREATE INDEX IF NOT EXISTS idx_emis_field_reports_recipient ON public.emis_field_coordinator_reports(intended_recipient_staff_id);

CREATE TABLE IF NOT EXISTS public.emis_field_messages (
  message_id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_staff_id    text,
  recipient_staff_id text,
  subject            text DEFAULT '',
  body               text NOT NULL DEFAULT '',
  attachments        jsonb NOT NULL DEFAULT '[]'::jsonb,
  status             text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent')),
  parent_message_id  uuid REFERENCES public.emis_field_messages(message_id) ON DELETE SET NULL,
  sent_at            timestamptz,
  read_at            timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_emis_field_messages_owner ON public.emis_field_messages(created_by);
CREATE INDEX IF NOT EXISTS idx_emis_field_messages_recipient ON public.emis_field_messages(recipient_staff_id);

GRANT ALL ON public.emis_field_training_sessions TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_field_training_sessions TO authenticated;
GRANT ALL ON public.emis_field_success_stories TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_field_success_stories TO authenticated;
GRANT ALL ON public.emis_field_corrected_issues TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_field_corrected_issues TO authenticated;
GRANT ALL ON public.emis_field_coordinator_reports TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_field_coordinator_reports TO authenticated;
GRANT ALL ON public.emis_field_messages TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_field_messages TO authenticated;

ALTER TABLE public.emis_field_training_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emis_field_success_stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emis_field_corrected_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emis_field_coordinator_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emis_field_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Field trainer manages own training sessions" ON public.emis_field_training_sessions;
CREATE POLICY "Field trainer manages own training sessions" ON public.emis_field_training_sessions
  FOR ALL TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Field trainer manages own success stories" ON public.emis_field_success_stories;
CREATE POLICY "Field trainer manages own success stories" ON public.emis_field_success_stories
  FOR ALL TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Field trainer manages own corrected issues" ON public.emis_field_corrected_issues;
CREATE POLICY "Field trainer manages own corrected issues" ON public.emis_field_corrected_issues
  FOR ALL TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Field trainer manages own reports" ON public.emis_field_coordinator_reports;
CREATE POLICY "Field trainer manages own reports" ON public.emis_field_coordinator_reports
  FOR SELECT TO authenticated
  USING (auth.uid() = created_by OR public.emis_field_is_national_coordinator(auth.uid()));
DROP POLICY IF EXISTS "Field trainer inserts own reports" ON public.emis_field_coordinator_reports;
CREATE POLICY "Field trainer inserts own reports" ON public.emis_field_coordinator_reports
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by);
DROP POLICY IF EXISTS "Field trainer or coordinator updates reports" ON public.emis_field_coordinator_reports;
CREATE POLICY "Field trainer or coordinator updates reports" ON public.emis_field_coordinator_reports
  FOR UPDATE TO authenticated
  USING (auth.uid() = created_by OR public.emis_field_is_national_coordinator(auth.uid()))
  WITH CHECK (auth.uid() = created_by OR public.emis_field_is_national_coordinator(auth.uid()));
DROP POLICY IF EXISTS "Field trainer deletes own reports" ON public.emis_field_coordinator_reports;
CREATE POLICY "Field trainer deletes own reports" ON public.emis_field_coordinator_reports
  FOR DELETE TO authenticated
  USING (auth.uid() = created_by);

DROP POLICY IF EXISTS "Field message participants read" ON public.emis_field_messages;
CREATE POLICY "Field message participants read" ON public.emis_field_messages
  FOR SELECT TO authenticated
  USING (
    auth.uid() = created_by
    OR public.emis_field_staff_id_for_auth(auth.uid()) = recipient_staff_id
  );
DROP POLICY IF EXISTS "Field message sender inserts" ON public.emis_field_messages;
CREATE POLICY "Field message sender inserts" ON public.emis_field_messages
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by);
DROP POLICY IF EXISTS "Field message participants update" ON public.emis_field_messages;
CREATE POLICY "Field message participants update" ON public.emis_field_messages
  FOR UPDATE TO authenticated
  USING (
    auth.uid() = created_by
    OR public.emis_field_staff_id_for_auth(auth.uid()) = recipient_staff_id
  )
  WITH CHECK (true);
DROP POLICY IF EXISTS "Field message sender deletes" ON public.emis_field_messages;
CREATE POLICY "Field message sender deletes" ON public.emis_field_messages
  FOR DELETE TO authenticated
  USING (auth.uid() = created_by);
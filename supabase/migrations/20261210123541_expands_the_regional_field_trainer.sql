-- Regional Field Trainer expansion — regional assignments, NC coordination,
-- corrective-action tracking, expanded field reporting, MEAL/programme links.
-- All tables follow the existing per-trainer RLS pattern (auth.uid() = created_by),
-- with the National Coordinator granted cross-trainer read/review access via the
-- existing emis_field_is_national_coordinator() helper.

-- ---------------------------------------------------------------------------
-- 1. Expand existing field tables with the additional requested fields.
-- ---------------------------------------------------------------------------

ALTER TABLE public.emis_field_training_sessions
  ADD COLUMN IF NOT EXISTS district text DEFAULT '',
  ADD COLUMN IF NOT EXISTS training_location text DEFAULT '',
  ADD COLUMN IF NOT EXISTS facilitator text DEFAULT '',
  ADD COLUMN IF NOT EXISTS category text DEFAULT '',
  ADD COLUMN IF NOT EXISTS attendance integer;

ALTER TABLE public.emis_field_success_stories
  ADD COLUMN IF NOT EXISTS programme text DEFAULT '',
  ADD COLUMN IF NOT EXISTS background text DEFAULT '',
  ADD COLUMN IF NOT EXISTS intervention text DEFAULT '',
  ADD COLUMN IF NOT EXISTS results text DEFAULT '';

ALTER TABLE public.emis_field_corrected_issues
  ADD COLUMN IF NOT EXISTS district text DEFAULT '',
  ADD COLUMN IF NOT EXISTS responsible_person text DEFAULT '',
  ADD COLUMN IF NOT EXISTS action_deadline date,
  ADD COLUMN IF NOT EXISTS progress text DEFAULT '',
  ADD COLUMN IF NOT EXISTS verified_by text DEFAULT '',
  ADD COLUMN IF NOT EXISTS verified_at timestamptz;

ALTER TABLE public.emis_field_coordinator_reports
  ADD COLUMN IF NOT EXISTS district text DEFAULT '',
  ADD COLUMN IF NOT EXISTS community text DEFAULT '',
  ADD COLUMN IF NOT EXISTS activities_conducted text DEFAULT '',
  ADD COLUMN IF NOT EXISTS participants_reached integer,
  ADD COLUMN IF NOT EXISTS achievements text DEFAULT '',
  ADD COLUMN IF NOT EXISTS challenges text DEFAULT '',
  ADD COLUMN IF NOT EXISTS recommendations text DEFAULT '',
  ADD COLUMN IF NOT EXISTS meal_indicator_ref text DEFAULT '',
  ADD COLUMN IF NOT EXISTS programme_ref text DEFAULT '';

-- ---------------------------------------------------------------------------
-- 2. Regional assignments (National Coordinator → Regional Field Trainer).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.emis_field_regional_assignments (
  assignment_id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference                    text NOT NULL,
  created_by                   uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  region                       text NOT NULL DEFAULT '',
  district                     text DEFAULT '',
  community                    text DEFAULT '',
  training_location            text DEFAULT '',
  field_assignment             text NOT NULL DEFAULT '',
  responsible_trainer_staff_id text REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  responsible_trainer_name     text DEFAULT '',
  assignment_deadline          date,
  status                       text NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','cancelled')),
  notes                        text DEFAULT '',
  created_at                   timestamptz NOT NULL DEFAULT now(),
  updated_at                   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_emis_field_assign_owner ON public.emis_field_regional_assignments(created_by);
CREATE INDEX IF NOT EXISTS idx_emis_field_assign_trainer ON public.emis_field_regional_assignments(responsible_trainer_staff_id);
CREATE INDEX IF NOT EXISTS idx_emis_field_assign_status ON public.emis_field_regional_assignments(status);

-- ---------------------------------------------------------------------------
-- 3. Report review history (NC review / return / consolidate actions).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.emis_field_report_reviews (
  review_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id        uuid NOT NULL REFERENCES public.emis_field_coordinator_reports(record_id) ON DELETE CASCADE,
  created_by       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reviewer_staff_id text,
  action           text NOT NULL CHECK (action IN ('reviewed','returned','consolidated')),
  feedback         text DEFAULT '',
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_emis_field_reviews_report ON public.emis_field_report_reviews(report_id);

-- ---------------------------------------------------------------------------
-- 4. MEAL / programme links for field activities.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.emis_field_meal_links (
  link_id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by        uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  record_type       text NOT NULL CHECK (record_type IN ('training','stories','issues','reports')),
  record_id        uuid NOT NULL,
  meal_indicator_ref text DEFAULT '',
  programme_ref     text DEFAULT '',
  notes             text DEFAULT '',
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_emis_field_meal_links_record ON public.emis_field_meal_links(record_type, record_id);
CREATE INDEX IF NOT EXISTS idx_emis_field_meal_links_owner ON public.emis_field_meal_links(created_by);

-- ---------------------------------------------------------------------------
-- Grants.
-- ---------------------------------------------------------------------------
GRANT ALL ON public.emis_field_regional_assignments TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_field_regional_assignments TO authenticated;
GRANT ALL ON public.emis_field_report_reviews TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_field_report_reviews TO authenticated;
GRANT ALL ON public.emis_field_meal_links TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_field_meal_links TO authenticated;

-- ---------------------------------------------------------------------------
-- Enable RLS on new tables.
-- ---------------------------------------------------------------------------
ALTER TABLE public.emis_field_regional_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emis_field_report_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emis_field_meal_links ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- Regional assignment policies.
--   NC: full access. Assigned trainer: read their own assignments.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "NC manages regional assignments" ON public.emis_field_regional_assignments;
CREATE POLICY "NC manages regional assignments" ON public.emis_field_regional_assignments
  FOR ALL TO authenticated
  USING (
    public.emis_field_is_national_coordinator(auth.uid())
    OR public.emis_field_staff_id_for_auth(auth.uid()) = responsible_trainer_staff_id
  )
  WITH CHECK (public.emis_field_is_national_coordinator(auth.uid()));

-- ---------------------------------------------------------------------------
-- Report review history policies.
--   NC: full. Report owner: read reviews of their own reports.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "NC or report owner reads reviews" ON public.emis_field_report_reviews;
CREATE POLICY "NC or report owner reads reviews" ON public.emis_field_report_reviews
  FOR SELECT TO authenticated
  USING (
    public.emis_field_is_national_coordinator(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.emis_field_coordinator_reports r
      WHERE r.record_id = emis_field_report_reviews.report_id
        AND r.created_by = auth.uid()
    )
  );
DROP POLICY IF EXISTS "NC writes report reviews" ON public.emis_field_report_reviews;
CREATE POLICY "NC writes report reviews" ON public.emis_field_report_reviews
  FOR INSERT TO authenticated
  WITH CHECK (public.emis_field_is_national_coordinator(auth.uid()));
DROP POLICY IF EXISTS "NC updates report reviews" ON public.emis_field_report_reviews;
CREATE POLICY "NC updates report reviews" ON public.emis_field_report_reviews
  FOR UPDATE TO authenticated
  USING (public.emis_field_is_national_coordinator(auth.uid()))
  WITH CHECK (public.emis_field_is_national_coordinator(auth.uid()));
DROP POLICY IF EXISTS "NC deletes report reviews" ON public.emis_field_report_reviews;
CREATE POLICY "NC deletes report reviews" ON public.emis_field_report_reviews
  FOR DELETE TO authenticated
  USING (public.emis_field_is_national_coordinator(auth.uid()));

-- ---------------------------------------------------------------------------
-- MEAL link policies. Owner + NC manage; both can read.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Owner or NC manages meal links" ON public.emis_field_meal_links;
CREATE POLICY "Owner or NC manages meal links" ON public.emis_field_meal_links
  FOR ALL TO authenticated
  USING (
    auth.uid() = created_by
    OR public.emis_field_is_national_coordinator(auth.uid())
  )
  WITH CHECK (
    auth.uid() = created_by
    OR public.emis_field_is_national_coordinator(auth.uid())
  );

-- ---------------------------------------------------------------------------
-- Extend NC cross-trainer read access to training, stories and issues so the
-- National Coordinator can monitor all regional field activities. Trainers
-- retain full ownership of their own rows; NC can read but not write others'.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Field trainer manages own training sessions" ON public.emis_field_training_sessions;
CREATE POLICY "Field trainer manages own training sessions" ON public.emis_field_training_sessions
  FOR ALL TO authenticated
  USING (
    auth.uid() = created_by
    OR public.emis_field_is_national_coordinator(auth.uid())
  )
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Field trainer manages own success stories" ON public.emis_field_success_stories;
CREATE POLICY "Field trainer manages own success stories" ON public.emis_field_success_stories
  FOR ALL TO authenticated
  USING (
    auth.uid() = created_by
    OR public.emis_field_is_national_coordinator(auth.uid())
  )
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Field trainer manages own corrected issues" ON public.emis_field_corrected_issues;
CREATE POLICY "Field trainer manages own corrected issues" ON public.emis_field_corrected_issues
  FOR ALL TO authenticated
  USING (
    auth.uid() = created_by
    OR public.emis_field_is_national_coordinator(auth.uid())
  )
  WITH CHECK (auth.uid() = created_by);
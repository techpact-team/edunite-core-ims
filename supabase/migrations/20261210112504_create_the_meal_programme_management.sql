-- MEAL Programme Management — nine capability tables
-- Results framework, indicator tracking, data collection, beneficiaries,
-- field monitoring, evaluations, accountability/feedback, lessons, reports.

CREATE TYPE public.meal_results_level AS ENUM
  ('goal','objective','outcome','output','activity');

CREATE TYPE public.meal_verification_status AS ENUM
  ('pending','verified','rejected');

CREATE TYPE public.meal_review_status AS ENUM
  ('draft','submitted','approved','returned','rejected');

CREATE TYPE public.meal_evaluation_type AS ENUM
  ('baseline','midline','endline');

CREATE TYPE public.meal_feedback_status AS ENUM
  ('open','in_progress','resolved','closed','escalated');

CREATE TYPE public.meal_lesson_status AS ENUM
  ('draft','approved','implemented','closed');

CREATE TYPE public.meal_report_status AS ENUM
  ('draft','submitted','approved','published');

-- 1. Results framework hierarchy (goals → objectives → outcomes → outputs → activities)
CREATE TABLE public.meal_results_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  level public.meal_results_level NOT NULL,
  code text NOT NULL,
  title text NOT NULL,
  description text,
  parent_id uuid REFERENCES public.meal_results_items(id) ON DELETE SET NULL,
  department_code text,
  project_code text,
  created_by uuid,
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Indicator tracking
CREATE TABLE public.meal_indicators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  description text,
  results_item_id uuid REFERENCES public.meal_results_items(id) ON DELETE SET NULL,
  project_code text,
  department_code text,
  responsible_department text,
  baseline numeric,
  target numeric,
  actual numeric,
  unit text,
  reporting_period text,
  data_source text,
  measurement_method text,
  reporting_frequency text,
  verification_status public.meal_verification_status NOT NULL DEFAULT 'pending',
  created_by uuid,
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3a. Configurable data collection forms
CREATE TABLE public.meal_data_forms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL,
  title text NOT NULL,
  description text,
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  status public.meal_review_status NOT NULL DEFAULT 'draft',
  created_by uuid,
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3b. Submitted field data + evidence
CREATE TABLE public.meal_data_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id uuid REFERENCES public.meal_data_forms(id) ON DELETE CASCADE,
  form_reference text,
  collector_staff_id text,
  collector_name text,
  collection_date date,
  responses jsonb NOT NULL DEFAULT '{}'::jsonb,
  evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
  review_status public.meal_review_status NOT NULL DEFAULT 'submitted',
  review_notes text,
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Beneficiary management
CREATE TABLE public.meal_beneficiaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL,
  full_name text NOT NULL,
  project_code text,
  location text,
  registration_date date,
  participation_status text NOT NULL DEFAULT 'Active',
  services_received text,
  training_participation text,
  follow_up_notes text,
  created_by uuid,
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Field monitoring visits
CREATE TABLE public.meal_field_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL,
  activity text NOT NULL,
  project_code text,
  visit_date date NOT NULL,
  observer_staff_id text,
  observer_name text,
  implementation_progress text,
  observations text,
  challenges text,
  recommendations text,
  corrective_actions text,
  attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  status public.meal_review_status NOT NULL DEFAULT 'submitted',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Evaluation management (baseline / midline / endline)
CREATE TABLE public.meal_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL,
  evaluation_type public.meal_evaluation_type NOT NULL,
  project_code text,
  evaluation_date date NOT NULL,
  methodology text,
  target_summary text,
  actual_summary text,
  findings text,
  recommendations text,
  status public.meal_review_status NOT NULL DEFAULT 'draft',
  evaluated_by uuid,
  evaluated_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Accountability & feedback / complaints
CREATE TABLE public.meal_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL,
  category text NOT NULL,
  date_received date NOT NULL,
  programme text,
  department_code text,
  assigned_officer text,
  resolution_status public.meal_feedback_status NOT NULL DEFAULT 'open',
  resolution_notes text,
  closure_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Lessons learned
CREATE TABLE public.meal_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL,
  title text NOT NULL,
  project_code text,
  successful_approaches text,
  implementation_challenges text,
  lessons_learned text,
  recommendations text,
  replicable_practices text,
  status public.meal_lesson_status NOT NULL DEFAULT 'draft',
  recorded_by uuid,
  recorded_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 9. MEAL programme reports
CREATE TABLE public.meal_programme_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL,
  title text NOT NULL,
  report_type text NOT NULL,
  period_start date,
  period_end date,
  summary text,
  data_sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  status public.meal_report_status NOT NULL DEFAULT 'draft',
  generated_by uuid,
  generated_name text,
  approved_by text,
  approved_at timestamptz,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Grants + RLS for every new table (authenticated staff manage MEAL programme data;
-- service_role has full access). No anon access — these are internal records.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'meal_results_items','meal_indicators','meal_data_forms','meal_data_responses',
    'meal_beneficiaries','meal_field_visits','meal_evaluations','meal_feedback',
    'meal_lessons','meal_programme_reports'
  ] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role;', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (true);',
      t || '_read', t
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (true);',
      t || '_insert', t
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (true) WITH CHECK (true);',
      t || '_update', t
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (true);',
      t || '_delete', t
    );
  END LOOP;
END $$;

-- updated_at touch for indicators, beneficiaries and feedback
CREATE OR REPLACE FUNCTION public.meal_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS meal_indicators_touch ON public.meal_indicators;
CREATE TRIGGER meal_indicators_touch BEFORE UPDATE ON public.meal_indicators
  FOR EACH ROW EXECUTE FUNCTION public.meal_touch_updated_at();

DROP TRIGGER IF EXISTS meal_beneficiaries_touch ON public.meal_beneficiaries;
CREATE TRIGGER meal_beneficiaries_touch BEFORE UPDATE ON public.meal_beneficiaries
  FOR EACH ROW EXECUTE FUNCTION public.meal_touch_updated_at();

DROP TRIGGER IF EXISTS meal_feedback_touch ON public.meal_feedback;
CREATE TRIGGER meal_feedback_touch BEFORE UPDATE ON public.meal_feedback
  FOR EACH ROW EXECUTE FUNCTION public.meal_touch_updated_at();

DROP TRIGGER IF EXISTS meal_data_forms_touch ON public.meal_data_forms;
CREATE TRIGGER meal_data_forms_touch BEFORE UPDATE ON public.meal_data_forms
  FOR EACH ROW EXECUTE FUNCTION public.meal_touch_updated_at();

REVOKE EXECUTE ON FUNCTION public.meal_touch_updated_at() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.meal_touch_updated_at() TO authenticated, service_role;
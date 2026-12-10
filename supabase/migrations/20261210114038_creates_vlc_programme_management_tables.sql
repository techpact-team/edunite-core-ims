-- VLC Programme Management, Work Planning, Activities, Field Reporting,
-- Training and Deliverables. Access is scoped to active VLC staff; lead-only
-- actions are enforced by policies and a trigger, not by the browser.

-- ---------- Access helpers (SECURITY DEFINER avoids emis_staff RLS recursion)
CREATE OR REPLACE FUNCTION public.vlc_is_member()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.emis_staff_auth_bindings b
    JOIN public.emis_staff s ON s.staff_id::text = b.staff_id::text
    WHERE b.auth_user_id = auth.uid()
      AND b.is_active = true
      AND s.status = 'active'
      AND s.department_code ILIKE '%VLC'
  );
$$;

CREATE OR REPLACE FUNCTION public.vlc_is_lead()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.emis_staff_auth_bindings b
    JOIN public.emis_staff s ON s.staff_id::text = b.staff_id::text
    WHERE b.auth_user_id = auth.uid()
      AND b.is_active = true
      AND s.status = 'active'
      AND s.department_code ILIKE '%VLC'
      AND s.position ILIKE '%lead%'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.vlc_is_member() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.vlc_is_lead() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.vlc_is_member() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.vlc_is_lead() TO authenticated, service_role;

-- ---------- Review guard: only VLC leads may verify, approve, or complete
CREATE OR REPLACE FUNCTION public.vlc_guard_review_transition()
RETURNS trigger
LANGUAGE plpgsql SET search_path = public
AS $$
DECLARE
  v_old text;
  v_new text;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    v_old := OLD.status;
  ELSE
    v_old := NULL;
  END IF;
  v_new := NEW.status;

  IF (
       (TG_TABLE_NAME = 'vlc_deliverables' AND v_new = 'verified')
    OR (TG_TABLE_NAME = 'vlc_field_reports' AND v_new IN ('reviewed','returned'))
    OR (TG_TABLE_NAME = 'vlc_activities' AND v_new = 'completed')
  )
  AND (v_old IS DISTINCT FROM v_new)
  AND NOT public.vlc_is_lead()
  THEN
    RAISE EXCEPTION 'Only a VLC Lead can set status % on %', v_new, TG_TABLE_NAME
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.vlc_guard_review_transition() FROM PUBLIC, anon, authenticated;

-- ---------- 1. Programmes and projects
CREATE TABLE public.vlc_programmes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE
    DEFAULT ('VLC-PRG-' || to_char(now(), 'YYYY') || '-' || lpad((floor(random() * 10000))::int::text, 4, '0')),
  kind text NOT NULL DEFAULT 'programme' CHECK (kind IN ('programme','project')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  description text,
  objectives text,
  expected_outputs text,
  responsible_staff_id text,
  responsible_name text,
  start_date date,
  end_date date,
  status text NOT NULL DEFAULT 'planned'
    CHECK (status IN ('planned','active','on_hold','completed','cancelled')),
  finance_reference text,
  meal_reference text,
  created_by uuid DEFAULT auth.uid(),
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

-- ---------- 2. Work plans / implementation activities
CREATE TABLE public.vlc_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE
    DEFAULT ('VLC-ACT-' || to_char(now(), 'YYYY') || '-' || lpad((floor(random() * 10000))::int::text, 4, '0')),
  programme_id uuid REFERENCES public.vlc_programmes(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  description text,
  expected_outcome text,
  responsible_staff_id text,
  responsible_name text,
  supporting_team text,
  start_date date,
  due_date date,
  completion_date date,
  required_resources text,
  expected_deliverables text,
  status text NOT NULL DEFAULT 'planned'
    CHECK (status IN ('planned','in_progress','submitted','completed','delayed','cancelled')),
  progress integer NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  challenges text,
  review_comment text,
  progress_update_requested boolean NOT NULL DEFAULT false,
  progress_requested_at timestamptz,
  finance_reference text,
  meal_reference text,
  verified_by uuid,
  verified_at timestamptz,
  created_by uuid DEFAULT auth.uid(),
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------- 3. Expected deliverables with evidence
CREATE TABLE public.vlc_deliverables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE
    DEFAULT ('VLC-DLV-' || to_char(now(), 'YYYY') || '-' || lpad((floor(random() * 10000))::int::text, 4, '0')),
  activity_id uuid REFERENCES public.vlc_activities(id) ON DELETE CASCADE,
  programme_id uuid REFERENCES public.vlc_programmes(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  description text,
  due_date date,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','submitted','verified','rejected')),
  evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
  evidence_note text,
  submitted_by_staff_id text,
  submitted_at timestamptz,
  review_comment text,
  verified_by uuid,
  verified_at timestamptz,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------- 4. Field activity reports
CREATE TABLE public.vlc_field_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE
    DEFAULT ('VLC-FRP-' || to_char(now(), 'YYYY') || '-' || lpad((floor(random() * 10000))::int::text, 4, '0')),
  report_type text NOT NULL CHECK (report_type IN (
    'community_activity','training_session','programme_implementation',
    'participant_engagement','challenge','achievement')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  reporting_date date NOT NULL DEFAULT current_date,
  location text,
  activity_id uuid REFERENCES public.vlc_activities(id) ON DELETE SET NULL,
  programme_id uuid REFERENCES public.vlc_programmes(id) ON DELETE SET NULL,
  summary text,
  participants_count integer CHECK (participants_count IS NULL OR participants_count >= 0),
  achievements text,
  challenges text,
  evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','reviewed','returned')),
  review_comment text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  submitted_by_staff_id text,
  submitted_by_name text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------- 5. Training sessions
CREATE TABLE public.vlc_trainings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE
    DEFAULT ('VLC-TRN-' || to_char(now(), 'YYYY') || '-' || lpad((floor(random() * 10000))::int::text, 4, '0')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  category text NOT NULL,
  location text,
  facilitator_name text,
  facilitator_staff_id text,
  training_date date NOT NULL,
  activity_id uuid REFERENCES public.vlc_activities(id) ON DELETE SET NULL,
  programme_id uuid REFERENCES public.vlc_programmes(id) ON DELETE SET NULL,
  attendees jsonb NOT NULL DEFAULT '[]'::jsonb,
  materials jsonb NOT NULL DEFAULT '[]'::jsonb,
  outcomes text,
  evaluation_score numeric CHECK (evaluation_score IS NULL OR (evaluation_score >= 0 AND evaluation_score <= 5)),
  evaluation_notes text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX vlc_activities_programme_idx ON public.vlc_activities(programme_id);
CREATE INDEX vlc_deliverables_activity_idx ON public.vlc_deliverables(activity_id);
CREATE INDEX vlc_field_reports_activity_idx ON public.vlc_field_reports(activity_id);
CREATE INDEX vlc_trainings_activity_idx ON public.vlc_trainings(activity_id);

-- ---------- Triggers
CREATE TRIGGER vlc_activities_review_guard
  BEFORE INSERT OR UPDATE ON public.vlc_activities
  FOR EACH ROW EXECUTE FUNCTION public.vlc_guard_review_transition();
CREATE TRIGGER vlc_deliverables_review_guard
  BEFORE INSERT OR UPDATE ON public.vlc_deliverables
  FOR EACH ROW EXECUTE FUNCTION public.vlc_guard_review_transition();
CREATE TRIGGER vlc_field_reports_review_guard
  BEFORE INSERT OR UPDATE ON public.vlc_field_reports
  FOR EACH ROW EXECUTE FUNCTION public.vlc_guard_review_transition();

-- ---------- Row-level security
ALTER TABLE public.vlc_programmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vlc_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vlc_deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vlc_field_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vlc_trainings ENABLE ROW LEVEL SECURITY;

-- Programmes: members read; only leads create, edit, delete
CREATE POLICY "vlc programmes read" ON public.vlc_programmes FOR SELECT TO authenticated
  USING (public.vlc_is_member());
CREATE POLICY "vlc programmes lead insert" ON public.vlc_programmes FOR INSERT TO authenticated
  WITH CHECK (public.vlc_is_lead());
CREATE POLICY "vlc programmes lead update" ON public.vlc_programmes FOR UPDATE TO authenticated
  USING (public.vlc_is_lead()) WITH CHECK (public.vlc_is_lead());
CREATE POLICY "vlc programmes lead delete" ON public.vlc_programmes FOR DELETE TO authenticated
  USING (public.vlc_is_lead());

-- Activities: members read; leads create and delete; members update progress (completion guarded by trigger)
CREATE POLICY "vlc activities read" ON public.vlc_activities FOR SELECT TO authenticated
  USING (public.vlc_is_member());
CREATE POLICY "vlc activities lead insert" ON public.vlc_activities FOR INSERT TO authenticated
  WITH CHECK (public.vlc_is_lead());
CREATE POLICY "vlc activities member update" ON public.vlc_activities FOR UPDATE TO authenticated
  USING (public.vlc_is_member()) WITH CHECK (public.vlc_is_member());
CREATE POLICY "vlc activities lead delete" ON public.vlc_activities FOR DELETE TO authenticated
  USING (public.vlc_is_lead());

-- Deliverables: members read and upload evidence; leads create and delete; verification guarded by trigger
CREATE POLICY "vlc deliverables read" ON public.vlc_deliverables FOR SELECT TO authenticated
  USING (public.vlc_is_member());
CREATE POLICY "vlc deliverables lead insert" ON public.vlc_deliverables FOR INSERT TO authenticated
  WITH CHECK (public.vlc_is_lead());
CREATE POLICY "vlc deliverables member update" ON public.vlc_deliverables FOR UPDATE TO authenticated
  USING (public.vlc_is_member()) WITH CHECK (public.vlc_is_member());
CREATE POLICY "vlc deliverables lead delete" ON public.vlc_deliverables FOR DELETE TO authenticated
  USING (public.vlc_is_lead());

-- Field reports: members read; members create; authors edit their own; leads review any
CREATE POLICY "vlc field reports read" ON public.vlc_field_reports FOR SELECT TO authenticated
  USING (public.vlc_is_member());
CREATE POLICY "vlc field reports member insert" ON public.vlc_field_reports FOR INSERT TO authenticated
  WITH CHECK (public.vlc_is_member());
CREATE POLICY "vlc field reports author or lead update" ON public.vlc_field_reports FOR UPDATE TO authenticated
  USING (public.vlc_is_member() AND (created_by = auth.uid() OR public.vlc_is_lead()))
  WITH CHECK (public.vlc_is_member() AND (created_by = auth.uid() OR public.vlc_is_lead()));
CREATE POLICY "vlc field reports author or lead delete" ON public.vlc_field_reports FOR DELETE TO authenticated
  USING (created_by = auth.uid() OR public.vlc_is_lead());

-- Trainings: members read and record sessions; author or lead edits; lead deletes
CREATE POLICY "vlc trainings read" ON public.vlc_trainings FOR SELECT TO authenticated
  USING (public.vlc_is_member());
CREATE POLICY "vlc trainings member insert" ON public.vlc_trainings FOR INSERT TO authenticated
  WITH CHECK (public.vlc_is_member());
CREATE POLICY "vlc trainings author or lead update" ON public.vlc_trainings FOR UPDATE TO authenticated
  USING (public.vlc_is_member() AND (created_by = auth.uid() OR public.vlc_is_lead()))
  WITH CHECK (public.vlc_is_member() AND (created_by = auth.uid() OR public.vlc_is_lead()));
CREATE POLICY "vlc trainings lead delete" ON public.vlc_trainings FOR DELETE TO authenticated
  USING (public.vlc_is_lead());

-- ---------- Grants (no anonymous access)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vlc_programmes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vlc_activities TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vlc_deliverables TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vlc_field_reports TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vlc_trainings TO authenticated;
GRANT ALL ON public.vlc_programmes TO service_role;
GRANT ALL ON public.vlc_activities TO service_role;
GRANT ALL ON public.vlc_deliverables TO service_role;
GRANT ALL ON public.vlc_field_reports TO service_role;
GRANT ALL ON public.vlc_trainings TO service_role;
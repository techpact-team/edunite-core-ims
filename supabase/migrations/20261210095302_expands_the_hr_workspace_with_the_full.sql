-- HR Workspace expansion: employee records, contracts, leave entitlements,
-- performance appraisals, onboarding, exit, training and recruitment.
-- All new tables live in the public schema with grants + RLS, following the
-- established pattern of emis_leave_requests / emis_executive_decisions.
-- Existing tables, functions and workflows are preserved — only additive.
-- Recruitment tables are prefixed emis_job_ to avoid clashing with the
-- pre-existing emis_applications table used by another module.

-- ===========================================================================
-- 1. EMPLOYEE RECORD MANAGEMENT — extend the existing emis_staff table
-- ===========================================================================
ALTER TABLE public.emis_staff
  ADD COLUMN IF NOT EXISTS employee_number text,
  ADD COLUMN IF NOT EXISTS gender text,
  ADD COLUMN IF NOT EXISTS date_of_birth date,
  ADD COLUMN IF NOT EXISTS national_id text,
  ADD COLUMN IF NOT EXISTS residential_address text,
  ADD COLUMN IF NOT EXISTS employment_start_date date,
  ADD COLUMN IF NOT EXISTS contract_type text,
  ADD COLUMN IF NOT EXISTS contract_duration_months integer,
  ADD COLUMN IF NOT EXISTS supervisor_staff_id text
    REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS emergency_contact_name text,
  ADD COLUMN IF NOT EXISTS emergency_contact_phone text,
  ADD COLUMN IF NOT EXISTS emergency_contact_relationship text,
  ADD COLUMN IF NOT EXISTS qualifications jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS professional_experience jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS supporting_documents jsonb NOT NULL DEFAULT '[]'::jsonb;

DROP POLICY IF EXISTS "HR updates staff profiles" ON public.emis_staff;
CREATE POLICY "HR updates staff profiles"
  ON public.emis_staff
  FOR UPDATE TO authenticated
  USING (
    staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access')
  )
  WITH CHECK (
    staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access')
  );

-- ===========================================================================
-- 2. CONTRACT MANAGEMENT
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.emis_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id text NOT NULL REFERENCES public.emis_staff(staff_id) ON DELETE CASCADE,
  contract_number text NOT NULL,
  contract_type text NOT NULL,
  start_date date NOT NULL,
  end_date date,
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('draft','active','expired','renewed','terminated')),
  document_url text,
  document_name text,
  renewed_from_id uuid REFERENCES public.emis_contracts(id),
  signed_at timestamptz,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emis_contracts_staff_idx ON public.emis_contracts(staff_id);
CREATE INDEX IF NOT EXISTS emis_contracts_end_idx ON public.emis_contracts(end_date);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_contracts TO authenticated;
GRANT ALL ON public.emis_contracts TO service_role;
ALTER TABLE public.emis_contracts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read own contracts" ON public.emis_contracts
  FOR SELECT TO authenticated
  USING (staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR manage contracts" ON public.emis_contracts
  FOR INSERT TO authenticated
  WITH CHECK (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR update contracts" ON public.emis_contracts
  FOR UPDATE TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR delete contracts" ON public.emis_contracts
  FOR DELETE TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));

-- ===========================================================================
-- 3. LEAVE ENTITLEMENTS
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.emis_leave_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id text NOT NULL REFERENCES public.emis_staff(staff_id) ON DELETE CASCADE,
  category text NOT NULL,
  annual_entitlement_days integer NOT NULL DEFAULT 0 CHECK (annual_entitlement_days >= 0),
  accrual_start date,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (staff_id, category)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_leave_entitlements TO authenticated;
GRANT ALL ON public.emis_leave_entitlements TO service_role;
ALTER TABLE public.emis_leave_entitlements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read own entitlements" ON public.emis_leave_entitlements
  FOR SELECT TO authenticated
  USING (staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR manage entitlements" ON public.emis_leave_entitlements
  FOR INSERT TO authenticated
  WITH CHECK (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR update entitlements" ON public.emis_leave_entitlements
  FOR UPDATE TO authenticated
  USING (staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR delete entitlements" ON public.emis_leave_entitlements
  FOR DELETE TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));

-- ===========================================================================
-- 4. PERFORMANCE MANAGEMENT
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.emis_appraisals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id text NOT NULL REFERENCES public.emis_staff(staff_id) ON DELETE CASCADE,
  period_label text NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','objectives_set','in_review','completed','returned')),
  supervisor_id text REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  objectives jsonb NOT NULL DEFAULT '[]'::jsonb,
  achievements text NOT NULL DEFAULT '',
  evaluation text NOT NULL DEFAULT '',
  supervisor_feedback text NOT NULL DEFAULT '',
  improvement_areas text NOT NULL DEFAULT '',
  development_objectives jsonb NOT NULL DEFAULT '[]'::jsonb,
  rating text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emis_appraisals_staff_idx ON public.emis_appraisals(staff_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_appraisals TO authenticated;
GRANT ALL ON public.emis_appraisals TO service_role;
ALTER TABLE public.emis_appraisals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read own appraisals" ON public.emis_appraisals
  FOR SELECT TO authenticated
  USING (staff_id = public.emis_current_staff_id()
    OR supervisor_id = public.emis_current_staff_id()
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR create appraisals" ON public.emis_appraisals
  FOR INSERT TO authenticated
  WITH CHECK (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR update appraisals" ON public.emis_appraisals
  FOR UPDATE TO authenticated
  USING (staff_id = public.emis_current_staff_id()
    OR supervisor_id = public.emis_current_staff_id()
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR delete appraisals" ON public.emis_appraisals
  FOR DELETE TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));

-- ===========================================================================
-- 5. EMPLOYEE ONBOARDING
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.emis_onboarding (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id text NOT NULL REFERENCES public.emis_staff(staff_id) ON DELETE CASCADE,
  stage text NOT NULL DEFAULT 'recruitment'
    CHECK (stage IN ('recruitment','appointment','documentation','orientation',
                     'department_assignment','supervisor_assignment','completed')),
  recruitment_date date,
  appointment_date date,
  documentation_date date,
  orientation_date date,
  department_assignment_date date,
  supervisor_assignment_date date,
  completion_date date,
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress','completed','on_hold')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emis_onboarding_staff_idx ON public.emis_onboarding(staff_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_onboarding TO authenticated;
GRANT ALL ON public.emis_onboarding TO service_role;
ALTER TABLE public.emis_onboarding ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read own onboarding" ON public.emis_onboarding
  FOR SELECT TO authenticated
  USING (staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR manage onboarding" ON public.emis_onboarding
  FOR INSERT TO authenticated
  WITH CHECK (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR update onboarding" ON public.emis_onboarding
  FOR UPDATE TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR delete onboarding" ON public.emis_onboarding
  FOR DELETE TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));

-- ===========================================================================
-- 6. EMPLOYEE EXIT MANAGEMENT
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.emis_exits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id text NOT NULL REFERENCES public.emis_staff(staff_id) ON DELETE CASCADE,
  exit_type text NOT NULL
    CHECK (exit_type IN ('resignation','termination','contract_expiry','retirement')),
  submission_date date NOT NULL DEFAULT CURRENT_DATE,
  last_working_date date,
  reason text NOT NULL DEFAULT '',
  exit_interview jsonb NOT NULL DEFAULT '{}'::jsonb,
  asset_clearance_status text NOT NULL DEFAULT 'pending'
    CHECK (asset_clearance_status IN ('pending','cleared','outstanding')),
  outstanding_responsibilities text NOT NULL DEFAULT '',
  final_clearance_status text NOT NULL DEFAULT 'pending'
    CHECK (final_clearance_status IN ('pending','cleared','denied')),
  final_clearance_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emis_exits_staff_idx ON public.emis_exits(staff_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_exits TO authenticated;
GRANT ALL ON public.emis_exits TO service_role;
ALTER TABLE public.emis_exits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read own exit" ON public.emis_exits
  FOR SELECT TO authenticated
  USING (staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR manage exits" ON public.emis_exits
  FOR INSERT TO authenticated
  WITH CHECK (staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR update exits" ON public.emis_exits
  FOR UPDATE TO authenticated
  USING (staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR delete exits" ON public.emis_exits
  FOR DELETE TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));

-- ===========================================================================
-- 7. STAFF TRAINING MANAGEMENT
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.emis_training_programmes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  start_date date,
  end_date date,
  status text NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled','in_progress','completed','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_training_programmes TO authenticated;
GRANT ALL ON public.emis_training_programmes TO service_role;
ALTER TABLE public.emis_training_programmes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "HR manage training programmes" ON public.emis_training_programmes
  FOR ALL TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));

CREATE TABLE IF NOT EXISTS public.emis_training_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id text NOT NULL REFERENCES public.emis_staff(staff_id) ON DELETE CASCADE,
  programme_id uuid NOT NULL REFERENCES public.emis_training_programmes(id) ON DELETE CASCADE,
  attendance_status text NOT NULL DEFAULT 'registered'
    CHECK (attendance_status IN ('registered','attended','absent','completed')),
  certificate_url text,
  certificate_name text,
  completed_at date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emis_training_records_staff_idx ON public.emis_training_records(staff_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_training_records TO authenticated;
GRANT ALL ON public.emis_training_records TO service_role;
ALTER TABLE public.emis_training_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read own training" ON public.emis_training_records
  FOR SELECT TO authenticated
  USING (staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR manage training records" ON public.emis_training_records
  FOR INSERT TO authenticated
  WITH CHECK (staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR update training records" ON public.emis_training_records
  FOR UPDATE TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR delete training records" ON public.emis_training_records
  FOR DELETE TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));

-- Now that emis_training_records exists, add the cross-referencing read policy.
CREATE POLICY "Staff read training programmes" ON public.emis_training_programmes
  FOR SELECT TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access')
    OR EXISTS (
      SELECT 1 FROM public.emis_training_records r
      WHERE r.programme_id = emis_training_programmes.id
        AND r.staff_id = public.emis_current_staff_id()
    ));

CREATE TABLE IF NOT EXISTS public.emis_development_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id text NOT NULL REFERENCES public.emis_staff(staff_id) ON DELETE CASCADE,
  objectives jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (staff_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_development_plans TO authenticated;
GRANT ALL ON public.emis_development_plans TO service_role;
ALTER TABLE public.emis_development_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read own development plan" ON public.emis_development_plans
  FOR SELECT TO authenticated
  USING (staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR manage development plans" ON public.emis_development_plans
  FOR ALL TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access')
    OR staff_id = public.emis_current_staff_id())
  WITH CHECK (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));

-- ===========================================================================
-- 8. RECRUITMENT MANAGEMENT (prefixed emis_job_ to avoid emis_applications)
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.emis_job_vacancies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  department_code text,
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('draft','open','on_hold','closed','filled')),
  opening_date date NOT NULL DEFAULT CURRENT_DATE,
  closing_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_job_vacancies TO authenticated;
GRANT ALL ON public.emis_job_vacancies TO service_role;
ALTER TABLE public.emis_job_vacancies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read open job vacancies" ON public.emis_job_vacancies
  FOR SELECT TO authenticated
  USING (status IN ('open','on_hold','closed','filled')
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR manage job vacancies" ON public.emis_job_vacancies
  FOR ALL TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));

CREATE TABLE IF NOT EXISTS public.emis_job_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vacancy_id uuid NOT NULL REFERENCES public.emis_job_vacancies(id) ON DELETE CASCADE,
  applicant_name text NOT NULL,
  email text,
  phone text,
  profile jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted','shortlisted','interview_scheduled','selected',
                     'appointed','rejected','withdrawn')),
  applied_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emis_job_applications_vacancy_idx ON public.emis_job_applications(vacancy_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_job_applications TO authenticated;
GRANT ALL ON public.emis_job_applications TO service_role;
ALTER TABLE public.emis_job_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "HR read job applications" ON public.emis_job_applications
  FOR SELECT TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "Anyone submits job applications" ON public.emis_job_applications
  FOR INSERT TO authenticated
  WITH CHECK (true);
CREATE POLICY "HR manage job applications" ON public.emis_job_applications
  FOR UPDATE TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));
CREATE POLICY "HR delete job applications" ON public.emis_job_applications
  FOR DELETE TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));

CREATE TABLE IF NOT EXISTS public.emis_job_interviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.emis_job_applications(id) ON DELETE CASCADE,
  scheduled_at timestamptz,
  assessment text NOT NULL DEFAULT '',
  outcome text NOT NULL DEFAULT 'pending'
    CHECK (outcome IN ('pending','passed','failed','hold')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_job_interviews TO authenticated;
GRANT ALL ON public.emis_job_interviews TO service_role;
ALTER TABLE public.emis_job_interviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "HR manage job interviews" ON public.emis_job_interviews
  FOR ALL TO authenticated
  USING (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access'));

-- ===========================================================================
-- Shared updated_at trigger for all new tables
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.emis_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.emis_touch_updated_at() FROM PUBLIC;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'emis_contracts','emis_leave_entitlements','emis_appraisals',
    'emis_onboarding','emis_exits','emis_training_programmes',
    'emis_development_plans','emis_job_vacancies'
  ]
  LOOP
    EXECUTE format(
      'DROP TRIGGER IF EXISTS %I ON public.%I; CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.emis_touch_updated_at();',
      t || '_touch_updated', t, t || '_touch_updated', t
    );
  END LOOP;
END $$;
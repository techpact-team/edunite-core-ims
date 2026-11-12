-- Edunite2Serve IMS — Chunk 05: identity/org extensions + workflow engine
-- Extends the existing core schema (app_role, user_roles, departments,
-- employee_profiles, policies, leave_*, notifications, audit_logs).

-- ============================================================
-- IDENTITY & ORGANISATION EXTENSIONS
-- ============================================================

-- Legal entities (multi-entity: Malawi + US)
CREATE TABLE public.entities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  country text NOT NULL DEFAULT '',
  default_currency text NOT NULL DEFAULT 'MWK',
  registration_no text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.entities TO authenticated;
GRANT ALL ON public.entities TO service_role;
ALTER TABLE public.entities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated read entities" ON public.entities
  FOR SELECT TO authenticated USING (active = true);
CREATE POLICY "admins manage entities" ON public.entities
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin'));
CREATE TRIGGER trg_entities_touch BEFORE UPDATE ON public.entities
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Add entity to departments (existing table)
ALTER TABLE public.departments
  ADD COLUMN IF NOT EXISTS entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS email text DEFAULT '';

-- Teams (sub-departments)
CREATE TABLE public.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid REFERENCES public.departments(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  lead_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.teams TO authenticated;
GRANT ALL ON public.teams TO service_role;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated read teams" ON public.teams
  FOR SELECT TO authenticated USING (active = true);
CREATE POLICY "admins manage teams" ON public.teams
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin'));
CREATE TRIGGER trg_teams_touch BEFORE UPDATE ON public.teams
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Positions (job titles catalogue)
CREATE TABLE public.positions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL UNIQUE,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  reports_to_position_id uuid REFERENCES public.positions(id) ON DELETE SET NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.positions TO authenticated;
GRANT ALL ON public.positions TO service_role;
ALTER TABLE public.positions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated read positions" ON public.positions
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "admins manage positions" ON public.positions
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'hr_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'hr_admin'));

-- Employee department assignments (supports multiple departments per employee)
CREATE TABLE public.employee_department_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE CASCADE NOT NULL,
  position_title text NOT NULL DEFAULT '',
  is_primary boolean NOT NULL DEFAULT false,
  supervisor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  start_date date,
  end_date date,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, department_id)
);
GRANT SELECT ON public.employee_department_assignments TO authenticated;
GRANT ALL ON public.employee_department_assignments TO service_role;
ALTER TABLE public.employee_department_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own assignments" ON public.employee_department_assignments
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "supervisors read team assignments" ON public.employee_department_assignments
  FOR SELECT TO authenticated USING (auth.uid() = supervisor_id);
CREATE POLICY "hr read all assignments" ON public.employee_department_assignments
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all assignments" ON public.employee_department_assignments
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "executive read all assignments" ON public.employee_department_assignments
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'executive_director'));
CREATE POLICY "hr manage assignments" ON public.employee_department_assignments
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'));
CREATE TRIGGER trg_eda_touch BEFORE UPDATE ON public.employee_department_assignments
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Reporting lines (historical supervisor relationships)
CREATE TABLE public.reporting_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  supervisor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.reporting_lines TO authenticated;
GRANT ALL ON public.reporting_lines TO service_role;
ALTER TABLE public.reporting_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own reporting lines" ON public.reporting_lines
  FOR SELECT TO authenticated USING (auth.uid() = user_id OR auth.uid() = supervisor_id);
CREATE POLICY "hr read all reporting lines" ON public.reporting_lines
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all reporting lines" ON public.reporting_lines
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "hr manage reporting lines" ON public.reporting_lines
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'));

-- Acting appointments (temporary higher-role authority)
CREATE TABLE public.acting_appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  acting_role public.app_role NOT NULL,
  acting_position_title text NOT NULL DEFAULT '',
  start_date date NOT NULL,
  end_date date NOT NULL,
  allowance_amount numeric(14,2) NOT NULL DEFAULT 0,
  allowance_currency text NOT NULL DEFAULT 'MWK',
  status text NOT NULL DEFAULT 'Submitted',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.acting_appointments TO authenticated;
GRANT ALL ON public.acting_appointments TO service_role;
ALTER TABLE public.acting_appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own acting" ON public.acting_appointments
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "hr read all acting" ON public.acting_appointments
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all acting" ON public.acting_appointments
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "executive read all acting" ON public.acting_appointments
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'executive_director'));
CREATE POLICY "users insert own acting" ON public.acting_appointments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id OR auth.uid() = created_by);
CREATE POLICY "hr manage acting" ON public.acting_appointments
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "executive approve acting" ON public.acting_appointments
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'executive_director'))
  WITH CHECK (public.has_role(auth.uid(), 'executive_director'));
CREATE TRIGGER trg_acting_touch BEFORE UPDATE ON public.acting_appointments
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Delegations of authority (approval delegation with date range + max amount)
CREATE TABLE public.delegations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  delegator_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  delegate_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  scope text NOT NULL DEFAULT 'all',
  max_amount numeric(14,2),
  currency text DEFAULT 'MWK',
  start_date date NOT NULL,
  end_date date NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.delegations TO authenticated;
GRANT ALL ON public.delegations TO service_role;
ALTER TABLE public.delegations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own delegations" ON public.delegations
  FOR SELECT TO authenticated USING (auth.uid() = delegator_id OR auth.uid() = delegate_id);
CREATE POLICY "admins read all delegations" ON public.delegations
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "executive read all delegations" ON public.delegations
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'executive_director'));
CREATE POLICY "users manage own delegations" ON public.delegations
  FOR ALL TO authenticated USING (auth.uid() = delegator_id)
  WITH CHECK (auth.uid() = delegator_id);
CREATE POLICY "admins manage delegations" ON public.delegations
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin'));

-- Login audit (separate from general audit_logs for auth events)
CREATE TABLE public.login_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  email text NOT NULL DEFAULT '',
  event text NOT NULL,
  ip_address text DEFAULT '',
  user_agent text DEFAULT '',
  success boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.login_audit TO authenticated;
GRANT ALL ON public.login_audit TO service_role;
ALTER TABLE public.login_audit ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users insert own login" ON public.login_audit
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "admins read login audit" ON public.login_audit
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "auditors read login audit" ON public.login_audit
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'auditor'));

-- ============================================================
-- WORKFLOW ENGINE
-- ============================================================

-- Workflow definitions (per form type)
CREATE TABLE public.workflow_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_code text NOT NULL UNIQUE,
  form_name text NOT NULL,
  module text NOT NULL,
  stages jsonb NOT NULL DEFAULT '[]',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.workflow_definitions TO authenticated;
GRANT ALL ON public.workflow_definitions TO service_role;
ALTER TABLE public.workflow_definitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated read workflows" ON public.workflow_definitions
  FOR SELECT TO authenticated USING (active = true);
CREATE POLICY "admins manage workflows" ON public.workflow_definitions
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin'));
CREATE TRIGGER trg_workflow_def_touch BEFORE UPDATE ON public.workflow_definitions
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Approval authority rules (form type, currency, amount bands, reviewer/approver roles)
CREATE TABLE public.approval_authority_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_code text NOT NULL,
  currency text NOT NULL DEFAULT 'MWK',
  amount_from numeric(14,2) NOT NULL DEFAULT 0,
  amount_to numeric(14,2),
  reviewer_role public.app_role,
  approver_role public.app_role NOT NULL,
  second_approver_required boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.approval_authority_rules TO authenticated;
GRANT ALL ON public.approval_authority_rules TO service_role;
ALTER TABLE public.approval_authority_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated read authority rules" ON public.approval_authority_rules
  FOR SELECT TO authenticated USING (active = true);
CREATE POLICY "admins manage authority rules" ON public.approval_authority_rules
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin'));
CREATE TRIGGER trg_auth_rules_touch BEFORE UPDATE ON public.approval_authority_rules
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Business records (unified record spine for every form)
CREATE TABLE public.business_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  form_code text NOT NULL,
  form_name text NOT NULL,
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  currency text NOT NULL DEFAULT 'MWK',
  amount numeric(14,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Draft',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  current_owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  submitted_at timestamptz,
  decided_at timestamptz,
  executed_at timestamptz,
  filed_at timestamptz,
  locked_at timestamptz,
  voided boolean NOT NULL DEFAULT false,
  void_reason text DEFAULT '',
  voided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  voided_at timestamptz,
  current_version int NOT NULL DEFAULT 1,
  payload jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.business_records TO authenticated;
GRANT ALL ON public.business_records TO service_role;
ALTER TABLE public.business_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own records" ON public.business_records
  FOR SELECT TO authenticated USING (auth.uid() = created_by);
CREATE POLICY "admins read all records" ON public.business_records
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "executive read all records" ON public.business_records
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'executive_director'));
CREATE POLICY "auditors read all records" ON public.business_records
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'auditor'));
CREATE POLICY "users insert own records" ON public.business_records
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "users update own records" ON public.business_records
  FOR UPDATE TO authenticated USING (auth.uid() = created_by AND voided = false)
  WITH CHECK (auth.uid() = created_by);
CREATE POLICY "admins manage records" ON public.business_records
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin'));
CREATE INDEX idx_business_records_form ON public.business_records (form_code);
CREATE INDEX idx_business_records_status ON public.business_records (status);
CREATE INDEX idx_business_records_entity ON public.business_records (entity_id);
CREATE INDEX idx_business_records_dept ON public.business_records (department_id);
CREATE TRIGGER trg_business_records_touch BEFORE UPDATE ON public.business_records
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Record versions (immutable history; never deleted)
CREATE TABLE public.record_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid REFERENCES public.business_records(id) ON DELETE CASCADE NOT NULL,
  version int NOT NULL,
  payload jsonb NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reason text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (record_id, version)
);
GRANT SELECT, INSERT ON public.record_versions TO authenticated;
GRANT ALL ON public.record_versions TO service_role;
ALTER TABLE public.record_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read via business record" ON public.record_versions
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.business_records br WHERE br.id = record_id AND (
      br.created_by = auth.uid() OR public.has_role(auth.uid(), 'system_admin') OR
      public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'auditor')
    ))
  );
CREATE POLICY "creator inserts version" ON public.record_versions
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.business_records br WHERE br.id = record_id AND br.created_by = auth.uid())
  );

-- Record assignments (who currently owns the record at each stage)
CREATE TABLE public.record_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid REFERENCES public.business_records(id) ON DELETE CASCADE NOT NULL,
  assignee_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  stage text NOT NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
GRANT SELECT, INSERT, UPDATE ON public.record_assignments TO authenticated;
GRANT ALL ON public.record_assignments TO service_role;
ALTER TABLE public.record_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read via business record assign" ON public.record_assignments
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.business_records br WHERE br.id = record_id AND (
      br.created_by = auth.uid() OR br.current_owner_id = auth.uid() OR
      public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'executive_director') OR
      public.has_role(auth.uid(), 'auditor')
    ))
  );
CREATE POLICY "assignee inserts assignment" ON public.record_assignments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = assignee_id OR public.has_role(auth.uid(), 'system_admin'));

-- Record reviews
CREATE TABLE public.record_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid REFERENCES public.business_records(id) ON DELETE CASCADE NOT NULL,
  reviewer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  outcome text NOT NULL,
  comments text DEFAULT '',
  reviewed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.record_reviews TO authenticated;
GRANT ALL ON public.record_reviews TO service_role;
ALTER TABLE public.record_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read via business record review" ON public.record_reviews
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.business_records br WHERE br.id = record_id AND (
      br.created_by = auth.uid() OR public.has_role(auth.uid(), 'system_admin') OR
      public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'auditor')
    ))
  );
CREATE POLICY "reviewer inserts review" ON public.record_reviews
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = reviewer_id);

-- Record decisions (approve/return/decline)
CREATE TABLE public.record_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid REFERENCES public.business_records(id) ON DELETE CASCADE NOT NULL,
  decider_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  decision text NOT NULL,
  authority_rule_id uuid REFERENCES public.approval_authority_rules(id) ON DELETE SET NULL,
  delegation_id uuid REFERENCES public.delegations(id) ON DELETE SET NULL,
  comments text DEFAULT '',
  decided_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.record_decisions TO authenticated;
GRANT ALL ON public.record_decisions TO service_role;
ALTER TABLE public.record_decisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read via business record decision" ON public.record_decisions
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.business_records br WHERE br.id = record_id AND (
      br.created_by = auth.uid() OR public.has_role(auth.uid(), 'system_admin') OR
      public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'auditor')
    ))
  );
CREATE POLICY "decider inserts decision" ON public.record_decisions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = decider_id);

-- Record sign-offs (Prepared by / Reviewed by / Decision by)
CREATE TABLE public.record_signoffs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid REFERENCES public.business_records(id) ON DELETE CASCADE NOT NULL,
  signoff_role text NOT NULL,
  signer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  signer_name text NOT NULL,
  signer_role public.app_role,
  signed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.record_signoffs TO authenticated;
GRANT ALL ON public.record_signoffs TO service_role;
ALTER TABLE public.record_signoffs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read via business record signoff" ON public.record_signoffs
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.business_records br WHERE br.id = record_id AND (
      br.created_by = auth.uid() OR public.has_role(auth.uid(), 'system_admin') OR
      public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'auditor')
    ))
  );
CREATE POLICY "signer inserts signoff" ON public.record_signoffs
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = signer_id);

-- Record comments
CREATE TABLE public.record_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid REFERENCES public.business_records(id) ON DELETE CASCADE NOT NULL,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  comment text NOT NULL,
  internal boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.record_comments TO authenticated;
GRANT ALL ON public.record_comments TO service_role;
ALTER TABLE public.record_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read via business record comment" ON public.record_comments
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.business_records br WHERE br.id = record_id AND (
      br.created_by = auth.uid() OR public.has_role(auth.uid(), 'system_admin') OR
      public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'auditor')
    ))
  );
CREATE POLICY "author inserts comment" ON public.record_comments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id);

-- Record attachments (metadata; files live in storage)
CREATE TABLE public.record_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid REFERENCES public.business_records(id) ON DELETE CASCADE NOT NULL,
  category text NOT NULL DEFAULT '',
  filename text NOT NULL,
  content_type text NOT NULL DEFAULT '',
  file_size bigint NOT NULL DEFAULT 0,
  storage_path text NOT NULL,
  required_checklist_item text DEFAULT '',
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.record_attachments TO authenticated;
GRANT ALL ON public.record_attachments TO service_role;
ALTER TABLE public.record_attachments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read via business record attach" ON public.record_attachments
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.business_records br WHERE br.id = record_id AND (
      br.created_by = auth.uid() OR public.has_role(auth.uid(), 'system_admin') OR
      public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'auditor')
    ))
  );
CREATE POLICY "uploader inserts attachment" ON public.record_attachments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = uploaded_by);
CREATE POLICY "creator deletes attachment" ON public.record_attachments
  FOR DELETE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.business_records br WHERE br.id = record_id AND br.created_by = auth.uid())
  );

-- Record status history
CREATE TABLE public.record_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid REFERENCES public.business_records(id) ON DELETE CASCADE NOT NULL,
  from_status text,
  to_status text NOT NULL,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reason text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.record_status_history TO authenticated;
GRANT ALL ON public.record_status_history TO service_role;
ALTER TABLE public.record_status_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read via business record status" ON public.record_status_history
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.business_records br WHERE br.id = record_id AND (
      br.created_by = auth.uid() OR public.has_role(auth.uid(), 'system_admin') OR
      public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'auditor')
    ))
  );
CREATE POLICY "actor inserts status" ON public.record_status_history
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = actor_id OR actor_id IS NULL);

-- Record exceptions (e.g. missing receipt, single-source justification)
CREATE TABLE public.record_exceptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid REFERENCES public.business_records(id) ON DELETE CASCADE NOT NULL,
  exception_type text NOT NULL,
  reason text NOT NULL,
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Open',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.record_exceptions TO authenticated;
GRANT ALL ON public.record_exceptions TO service_role;
ALTER TABLE public.record_exceptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read via business record exception" ON public.record_exceptions
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.business_records br WHERE br.id = record_id AND (
      br.created_by = auth.uid() OR public.has_role(auth.uid(), 'system_admin') OR
      public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'auditor')
    ))
  );
CREATE POLICY "creator inserts exception" ON public.record_exceptions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);

-- Record reference sequences (per entity/form/year counter)
CREATE TABLE public.record_reference_sequences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_code text NOT NULL,
  form_code text NOT NULL,
  year int NOT NULL,
  last_sequence int NOT NULL DEFAULT 0,
  UNIQUE (entity_code, form_code, year)
);
GRANT SELECT, INSERT, UPDATE ON public.record_reference_sequences TO authenticated;
GRANT ALL ON public.record_reference_sequences TO service_role;
ALTER TABLE public.record_reference_sequences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users manage sequences" ON public.record_reference_sequences
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Helper: generate next reference (ENTITY-FORMCODE-YEAR-SEQ)
CREATE OR REPLACE FUNCTION public.next_record_reference(p_entity text, p_form text, p_year int)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_seq int;
  v_ref text;
BEGIN
  INSERT INTO public.record_reference_sequences (entity_code, form_code, year, last_sequence)
  VALUES (p_entity, p_form, p_year, 1)
  ON CONFLICT (entity_code, form_code, year)
  DO UPDATE SET last_sequence = public.record_reference_sequences.last_sequence + 1
  RETURNING last_sequence INTO v_seq;
  v_ref := upper(p_entity) || '-' || upper(p_form) || '-' || p_year || '-' || lpad(v_seq::text, 4, '0');
  RETURN v_ref;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.next_record_reference(text, text, int) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.next_record_reference(text, text, int) FROM anon;
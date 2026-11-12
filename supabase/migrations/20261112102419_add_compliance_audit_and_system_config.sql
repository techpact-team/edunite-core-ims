-- Edunite2Serve IMS — Chunk 05: Compliance, Audit & System Configuration tables

CREATE TABLE public.audit_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  request_text text NOT NULL DEFAULT '',
  owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  due_date date,
  status text NOT NULL DEFAULT 'Requested',
  preparer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  auditor_confirmation_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.audit_requests TO authenticated;
GRANT ALL ON public.audit_requests TO service_role;
ALTER TABLE public.audit_requests ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.audit_request_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_request_id uuid REFERENCES public.audit_requests(id) ON DELETE CASCADE NOT NULL,
  storage_path text NOT NULL,
  version int NOT NULL DEFAULT 1,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.audit_request_documents TO authenticated;
GRANT ALL ON public.audit_request_documents TO service_role;
ALTER TABLE public.audit_request_documents ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.audit_findings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  finding text NOT NULL DEFAULT '',
  criteria text DEFAULT '',
  cause text DEFAULT '',
  impact text DEFAULT '',
  risk_level text NOT NULL DEFAULT 'Medium',
  response text DEFAULT '',
  action text DEFAULT '',
  owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  due_date date,
  original_due_date date,
  status text NOT NULL DEFAULT 'Open',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.audit_findings TO authenticated;
GRANT ALL ON public.audit_findings TO service_role;
ALTER TABLE public.audit_findings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.corrective_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_finding_id uuid REFERENCES public.audit_findings(id) ON DELETE CASCADE NOT NULL,
  action text NOT NULL DEFAULT '',
  owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  due_date date,
  status text NOT NULL DEFAULT 'Open',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.corrective_actions TO authenticated;
GRANT ALL ON public.corrective_actions TO service_role;
ALTER TABLE public.corrective_actions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.corrective_action_tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  corrective_action_id uuid REFERENCES public.corrective_actions(id) ON DELETE CASCADE NOT NULL,
  tester_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  test_result text NOT NULL DEFAULT 'Pending',
  tested_at timestamptz NOT NULL DEFAULT now(),
  notes text DEFAULT ''
);
GRANT SELECT, INSERT, UPDATE ON public.corrective_action_tests TO authenticated;
GRANT ALL ON public.corrective_action_tests TO service_role;
ALTER TABLE public.corrective_action_tests ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.statutory_obligations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  obligation text NOT NULL DEFAULT '',
  source text DEFAULT '',
  effective_period text DEFAULT '',
  rate_or_basis text DEFAULT '',
  deadline date,
  owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  evidence_storage_path text,
  verified_by_adviser boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'Open',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.statutory_obligations TO authenticated;
GRANT ALL ON public.statutory_obligations TO service_role;
ALTER TABLE public.statutory_obligations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.statutory_filings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  statutory_obligation_id uuid REFERENCES public.statutory_obligations(id) ON DELETE CASCADE NOT NULL,
  period text NOT NULL DEFAULT '',
  filed_date date,
  evidence_storage_path text,
  accepted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.statutory_filings TO authenticated;
GRANT ALL ON public.statutory_filings TO service_role;
ALTER TABLE public.statutory_filings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.compliance_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  quarter text NOT NULL DEFAULT '',
  full_transaction_list text DEFAULT '',
  sample_method text DEFAULT '',
  sample_drawn text DEFAULT '',
  results text DEFAULT '',
  status text NOT NULL DEFAULT 'Open',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.compliance_reviews TO authenticated;
GRANT ALL ON public.compliance_reviews TO service_role;
ALTER TABLE public.compliance_reviews ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.compliance_review_samples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  compliance_review_id uuid REFERENCES public.compliance_reviews(id) ON DELETE CASCADE NOT NULL,
  record_ref text NOT NULL DEFAULT '',
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  result text NOT NULL DEFAULT 'Pending',
  notes text DEFAULT ''
);
GRANT SELECT, INSERT, UPDATE ON public.compliance_review_samples TO authenticated;
GRANT ALL ON public.compliance_review_samples TO service_role;
ALTER TABLE public.compliance_review_samples ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.related_party_declarations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  declarer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  related_party text NOT NULL DEFAULT '',
  relationship text NOT NULL DEFAULT '',
  declared_at timestamptz NOT NULL DEFAULT now(),
  notes text DEFAULT ''
);
GRANT SELECT, INSERT ON public.related_party_declarations TO authenticated;
GRANT ALL ON public.related_party_declarations TO service_role;
ALTER TABLE public.related_party_declarations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.irregularity_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  reporter_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  category text NOT NULL DEFAULT 'financial',
  summary text NOT NULL DEFAULT '',
  implicated_person text DEFAULT '',
  routed_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Submitted',
  confidential boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.irregularity_reports TO authenticated;
GRANT ALL ON public.irregularity_reports TO service_role;
ALTER TABLE public.irregularity_reports ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.access_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  quarter text NOT NULL DEFAULT '',
  user_count int NOT NULL DEFAULT 0,
  role_combinations_broken text DEFAULT '',
  recent_changes text DEFAULT '',
  signed_by_management uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  signed_by_reviewer uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Open',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.access_reviews TO authenticated;
GRANT ALL ON public.access_reviews TO service_role;
ALTER TABLE public.access_reviews ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.audit_readiness_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  governance_check text DEFAULT '',
  ledger_check text DEFAULT '',
  bank_check text DEFAULT '',
  grants_check text DEFAULT '',
  payroll_assets_check text DEFAULT '',
  requests_check text DEFAULT '',
  prior_findings_check text DEFAULT '',
  result text NOT NULL DEFAULT 'Not ready',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.audit_readiness_assessments TO authenticated;
GRANT ALL ON public.audit_readiness_assessments TO service_role;
ALTER TABLE public.audit_readiness_assessments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.audit_access_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auditor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  record_ref text NOT NULL DEFAULT '',
  action text NOT NULL DEFAULT 'view',
  accessed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.audit_access_logs TO authenticated;
GRANT ALL ON public.audit_access_logs TO service_role;
ALTER TABLE public.audit_access_logs ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.retention_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_class text NOT NULL UNIQUE,
  retention_years int NOT NULL DEFAULT 7,
  notes text DEFAULT ''
);
GRANT SELECT ON public.retention_rules TO authenticated;
GRANT ALL ON public.retention_rules TO service_role;
ALTER TABLE public.retention_rules ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.backup_test_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  test_date date NOT NULL,
  test_type text NOT NULL DEFAULT 'database',
  result text NOT NULL DEFAULT 'Pass',
  notes text DEFAULT '',
  tested_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.backup_test_logs TO authenticated;
GRANT ALL ON public.backup_test_logs TO service_role;
ALTER TABLE public.backup_test_logs ENABLE ROW LEVEL SECURITY;

-- System configuration
CREATE TABLE public.system_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.system_settings TO authenticated;
GRANT ALL ON public.system_settings TO service_role;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.currency_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL DEFAULT '',
  is_base boolean NOT NULL DEFAULT false,
  decimal_places int NOT NULL DEFAULT 2
);
GRANT SELECT ON public.currency_settings TO authenticated;
GRANT ALL ON public.currency_settings TO service_role;
ALTER TABLE public.currency_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.approval_thresholds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_type text NOT NULL,
  currency text NOT NULL DEFAULT 'MWK',
  amount_from numeric(14,2) NOT NULL DEFAULT 0,
  amount_to numeric(14,2) NOT NULL DEFAULT 0,
  reviewer_role text NOT NULL DEFAULT '',
  approver_role text NOT NULL DEFAULT '',
  second_approver boolean NOT NULL DEFAULT false
);
GRANT SELECT ON public.approval_thresholds TO authenticated;
GRANT ALL ON public.approval_thresholds TO service_role;
ALTER TABLE public.approval_thresholds ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.procurement_thresholds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  method text NOT NULL,
  amount_from numeric(14,2) NOT NULL DEFAULT 0,
  amount_to numeric(14,2) NOT NULL DEFAULT 0,
  quotes_required int NOT NULL DEFAULT 1
);
GRANT SELECT ON public.procurement_thresholds TO authenticated;
GRANT ALL ON public.procurement_thresholds TO service_role;
ALTER TABLE public.procurement_thresholds ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.leave_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  leave_type text NOT NULL,
  yearly_entitlement numeric(6,2) NOT NULL DEFAULT 0,
  counting_basis text NOT NULL DEFAULT 'working_days',
  requires_document boolean NOT NULL DEFAULT false
);
GRANT SELECT ON public.leave_settings TO authenticated;
GRANT ALL ON public.leave_settings TO service_role;
ALTER TABLE public.leave_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.payroll_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value jsonb NOT NULL DEFAULT '{}'::jsonb
);
GRANT SELECT ON public.payroll_settings TO authenticated;
GRANT ALL ON public.payroll_settings TO service_role;
ALTER TABLE public.payroll_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.notification_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL UNIQUE,
  in_app_enabled boolean NOT NULL DEFAULT true,
  email_enabled boolean NOT NULL DEFAULT true,
  reminder_hours int NOT NULL DEFAULT 24,
  escalation_hours int NOT NULL DEFAULT 48
);
GRANT SELECT ON public.notification_settings TO authenticated;
GRANT ALL ON public.notification_settings TO service_role;
ALTER TABLE public.notification_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.document_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  access_level text NOT NULL DEFAULT 'all_employees',
  description text DEFAULT ''
);
GRANT SELECT ON public.document_categories TO authenticated;
GRANT ALL ON public.document_categories TO service_role;
ALTER TABLE public.document_categories ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.retention_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_class text NOT NULL UNIQUE,
  retention_years int NOT NULL DEFAULT 7
);
GRANT SELECT ON public.retention_settings TO authenticated;
GRANT ALL ON public.retention_settings TO service_role;
ALTER TABLE public.retention_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.system_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  record_ref text DEFAULT '',
  previous_value jsonb,
  new_value jsonb,
  reason text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.system_audit_logs TO authenticated;
GRANT ALL ON public.system_audit_logs TO service_role;
ALTER TABLE public.system_audit_logs ENABLE ROW LEVEL SECURITY;

-- triggers
CREATE TRIGGER trg_audit_requests_touch BEFORE UPDATE ON public.audit_requests
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_audit_findings_touch BEFORE UPDATE ON public.audit_findings
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- RLS policies

-- audit_requests: compliance/auditor/ED/admin read; compliance/admin manage
CREATE POLICY "auth read audit requests" ON public.audit_requests
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'auditor') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'board') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "compliance manage audit requests" ON public.audit_requests
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read audit request docs" ON public.audit_request_documents
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'auditor') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'board') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "compliance insert audit request docs" ON public.audit_request_documents
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );

CREATE POLICY "auth read audit findings" ON public.audit_findings
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'auditor') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'board') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "compliance manage findings" ON public.audit_findings
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read corrective actions" ON public.corrective_actions
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'auditor') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'board') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "compliance manage corrective actions" ON public.corrective_actions
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  ) WITH CHECK (true);

-- corrective_action_tests: tester must differ from action owner (enforced in app); read for compliance/auditor/admin
CREATE POLICY "auth read corrective tests" ON public.corrective_action_tests
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'auditor') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'board') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "compliance insert corrective tests" ON public.corrective_action_tests
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );

CREATE POLICY "auth read statutory obligations" ON public.statutory_obligations
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'board') OR public.has_role(auth.uid(), 'auditor') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "compliance manage statutory obligations" ON public.statutory_obligations
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read statutory filings" ON public.statutory_filings
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'auditor') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "compliance manage statutory filings" ON public.statutory_filings
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read compliance reviews" ON public.compliance_reviews
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'auditor') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'board') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "compliance manage reviews" ON public.compliance_reviews
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read compliance samples" ON public.compliance_review_samples
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'auditor') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "compliance manage samples" ON public.compliance_review_samples
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  ) WITH CHECK (true);

-- related_party_declarations: declarer reads own; compliance/ED/board/admin read all
CREATE POLICY "declarer reads own rpd" ON public.related_party_declarations
  FOR SELECT TO authenticated USING (declarer_id = auth.uid() OR
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'board') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "auth insert rpd" ON public.related_party_declarations
  FOR INSERT TO authenticated WITH CHECK (declarer_id = auth.uid());

-- irregularity_reports: reporter reads own; routed recipient + compliance/ED/board/admin read
CREATE POLICY "reporter reads own irregularity" ON public.irregularity_reports
  FOR SELECT TO authenticated USING (reporter_id = auth.uid() OR routed_to = auth.uid() OR
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'board') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "auth insert irregularity" ON public.irregularity_reports
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "compliance manage irregularity" ON public.irregularity_reports
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'board') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read access reviews" ON public.access_reviews
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'independent_reviewer') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'board') OR public.has_role(auth.uid(), 'auditor') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "compliance manage access reviews" ON public.access_reviews
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read readiness" ON public.audit_readiness_assessments
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'auditor') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'board') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "compliance manage readiness" ON public.audit_readiness_assessments
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  ) WITH CHECK (true);

-- audit_access_logs: auditor reads own; compliance/admin read all
CREATE POLICY "auditor reads own access logs" ON public.audit_access_logs
  FOR SELECT TO authenticated USING (auditor_id = auth.uid() OR
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "auditor insert access logs" ON public.audit_access_logs
  FOR INSERT TO authenticated WITH CHECK (auditor_id = auth.uid());

-- retention_rules: read for all authenticated; manage by compliance/admin
CREATE POLICY "auth read retention rules" ON public.retention_rules
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "compliance manage retention rules" ON public.retention_rules
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read backup logs" ON public.backup_test_logs
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'auditor') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "compliance insert backup logs" ON public.backup_test_logs
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );

-- System configuration: read for all authenticated; manage by system_admin/platform_admin only
CREATE POLICY "auth read system settings" ON public.system_settings
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin manage system settings" ON public.system_settings
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read currency settings" ON public.currency_settings
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin manage currency settings" ON public.currency_settings
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin') OR public.has_role(auth.uid(), 'admin_finance')
  ) WITH CHECK (true);

CREATE POLICY "auth read approval thresholds" ON public.approval_thresholds
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin manage approval thresholds" ON public.approval_thresholds
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance')
  ) WITH CHECK (true);

CREATE POLICY "auth read procurement thresholds" ON public.procurement_thresholds
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin manage procurement thresholds" ON public.procurement_thresholds
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin') OR public.has_role(auth.uid(), 'procurement_officer')
  ) WITH CHECK (true);

CREATE POLICY "auth read leave settings" ON public.leave_settings
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin manage leave settings" ON public.leave_settings
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin') OR public.has_role(auth.uid(), 'hr_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read payroll settings" ON public.payroll_settings
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "admin manage payroll settings" ON public.payroll_settings
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin') OR public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'admin_finance')
  ) WITH CHECK (true);

CREATE POLICY "auth read notification settings" ON public.notification_settings
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin manage notification settings" ON public.notification_settings
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read document categories" ON public.document_categories
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin manage document categories" ON public.document_categories
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin') OR public.has_role(auth.uid(), 'hr_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read retention settings" ON public.retention_settings
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin manage retention settings" ON public.retention_settings
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin') OR public.has_role(auth.uid(), 'compliance_officer')
  ) WITH CHECK (true);

-- system_audit_logs: read for compliance/ED/board/auditor/admin; insert by any authenticated; no update/delete
CREATE POLICY "auth read system audit logs" ON public.system_audit_logs
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'auditor') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'board') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'platform_admin')
  );
CREATE POLICY "auth insert system audit logs" ON public.system_audit_logs
  FOR INSERT TO authenticated WITH CHECK (true);
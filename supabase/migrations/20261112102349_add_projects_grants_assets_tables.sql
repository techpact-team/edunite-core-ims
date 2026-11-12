-- Edunite2Serve IMS — Chunk 05: Projects, Grants, Partners, Assets tables

CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  code text NOT NULL UNIQUE,
  title text NOT NULL DEFAULT '',
  donor text DEFAULT '',
  grant_id uuid,
  status text NOT NULL DEFAULT 'Active',
  start_date date,
  end_date date,
  budget numeric(14,2) NOT NULL DEFAULT 0,
  spent numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.projects TO authenticated;
GRANT ALL ON public.projects TO service_role;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  code text NOT NULL UNIQUE,
  donor text NOT NULL DEFAULT '',
  currency text NOT NULL DEFAULT 'MWK',
  award_period_start date,
  award_period_end date,
  eligible_categories text NOT NULL DEFAULT '',
  budget_flexibility text DEFAULT '',
  procurement_rules text DEFAULT '',
  cost_allocation_rules text DEFAULT '',
  reporting_schedule text DEFAULT '',
  asset_ownership text DEFAULT '',
  refund_terms text DEFAULT '',
  agreement_storage_path text,
  status text NOT NULL DEFAULT 'Active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.grants TO authenticated;
GRANT ALL ON public.grants TO service_role;
ALTER TABLE public.grants ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.grant_budget_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grant_id uuid REFERENCES public.grants(id) ON DELETE CASCADE NOT NULL,
  category text NOT NULL DEFAULT '',
  budgeted_amount numeric(14,2) NOT NULL DEFAULT 0,
  spent_amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK'
);
GRANT SELECT, INSERT, UPDATE ON public.grant_budget_lines TO authenticated;
GRANT ALL ON public.grant_budget_lines TO service_role;
ALTER TABLE public.grant_budget_lines ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.grant_restrictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grant_id uuid REFERENCES public.grants(id) ON DELETE CASCADE NOT NULL,
  restriction text NOT NULL DEFAULT '',
  donor_approval_required boolean NOT NULL DEFAULT false
);
GRANT SELECT, INSERT, UPDATE ON public.grant_restrictions TO authenticated;
GRANT ALL ON public.grant_restrictions TO service_role;
ALTER TABLE public.grant_restrictions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.grant_disbursements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  grant_id uuid REFERENCES public.grants(id) ON DELETE CASCADE NOT NULL,
  partner_id uuid,
  tranche_number int NOT NULL DEFAULT 1,
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  due_diligence_done boolean NOT NULL DEFAULT false,
  agreement_signed boolean NOT NULL DEFAULT false,
  budget_approved boolean NOT NULL DEFAULT false,
  payment_verified boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'Draft',
  released_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  released_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.grant_disbursements TO authenticated;
GRANT ALL ON public.grant_disbursements TO service_role;
ALTER TABLE public.grant_disbursements ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  name text NOT NULL,
  contact_person text DEFAULT '',
  email text DEFAULT '',
  phone text DEFAULT '',
  status text NOT NULL DEFAULT 'Active',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.partners TO authenticated;
GRANT ALL ON public.partners TO service_role;
ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.partner_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id uuid REFERENCES public.partners(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  grant_id uuid REFERENCES public.grants(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (partner_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.partner_users TO authenticated;
GRANT ALL ON public.partner_users TO service_role;
ALTER TABLE public.partner_users ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.partner_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  grant_id uuid REFERENCES public.grants(id) ON DELETE CASCADE NOT NULL,
  partner_id uuid REFERENCES public.partners(id) ON DELETE SET NULL,
  period text NOT NULL DEFAULT '',
  reported_cost numeric(14,2) NOT NULL DEFAULT 0,
  accepted_cost numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  status text NOT NULL DEFAULT 'Submitted',
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.partner_reports TO authenticated;
GRANT ALL ON public.partner_reports TO service_role;
ALTER TABLE public.partner_reports ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.partner_report_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_report_id uuid REFERENCES public.partner_reports(id) ON DELETE CASCADE NOT NULL,
  description text NOT NULL DEFAULT '',
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  receipt_storage_path text
);
GRANT SELECT, INSERT, UPDATE ON public.partner_report_items TO authenticated;
GRANT ALL ON public.partner_report_items TO service_role;
ALTER TABLE public.partner_report_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.partner_monitoring_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  grant_id uuid REFERENCES public.grants(id) ON DELETE SET NULL,
  partner_id uuid REFERENCES public.partners(id) ON DELETE SET NULL,
  review_type text NOT NULL DEFAULT 'desk',
  checklist text NOT NULL DEFAULT '',
  findings text DEFAULT '',
  finding_sent_to_audit boolean NOT NULL DEFAULT false,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.partner_monitoring_records TO authenticated;
GRANT ALL ON public.partner_monitoring_records TO service_role;
ALTER TABLE public.partner_monitoring_records ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.microgrant_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  grant_id uuid REFERENCES public.grants(id) ON DELETE SET NULL,
  recipient text NOT NULL DEFAULT '',
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  verification_notes text DEFAULT '',
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.microgrant_records TO authenticated;
GRANT ALL ON public.microgrant_records TO service_role;
ALTER TABLE public.microgrant_records ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.project_timesheets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  grant_id uuid REFERENCES public.grants(id) ON DELETE SET NULL,
  date date NOT NULL,
  hours numeric(5,2) NOT NULL DEFAULT 0,
  description text DEFAULT '',
  allocated_cost numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  warning text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.project_timesheets TO authenticated;
GRANT ALL ON public.project_timesheets TO service_role;
ALTER TABLE public.project_timesheets ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.grant_reconciliations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grant_id uuid REFERENCES public.grants(id) ON DELETE CASCADE NOT NULL,
  period_month int NOT NULL,
  period_year int NOT NULL,
  view_type text NOT NULL DEFAULT 'restricted_fund',
  opening numeric(14,2) NOT NULL DEFAULT 0,
  additions numeric(14,2) NOT NULL DEFAULT 0,
  deductions numeric(14,2) NOT NULL DEFAULT 0,
  closing numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  bridge_notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (grant_id, period_month, period_year, view_type)
);
GRANT SELECT, INSERT, UPDATE ON public.grant_reconciliations TO authenticated;
GRANT ALL ON public.grant_reconciliations TO service_role;
ALTER TABLE public.grant_reconciliations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.donation_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  donor_name text NOT NULL DEFAULT '',
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  donation_date date NOT NULL,
  recognized_as_income boolean NOT NULL DEFAULT false,
  recognized_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  acknowledgment_storage_path text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.donation_records TO authenticated;
GRANT ALL ON public.donation_records TO service_role;
ALTER TABLE public.donation_records ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.inkind_donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  item text NOT NULL DEFAULT '',
  valuation_basis text NOT NULL DEFAULT '',
  valuation_amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  evidence_storage_path text,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.inkind_donations TO authenticated;
GRANT ALL ON public.inkind_donations TO service_role;
ALTER TABLE public.inkind_donations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.grant_closeouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grant_id uuid REFERENCES public.grants(id) ON DELETE CASCADE NOT NULL,
  final_expenses numeric(14,2) NOT NULL DEFAULT 0,
  refunds numeric(14,2) NOT NULL DEFAULT 0,
  assets text DEFAULT '',
  obligations text DEFAULT '',
  donor_accepted boolean NOT NULL DEFAULT false,
  reconciliation_completed boolean NOT NULL DEFAULT false,
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.grant_closeouts TO authenticated;
GRANT ALL ON public.grant_closeouts TO service_role;
ALTER TABLE public.grant_closeouts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.inter_entity_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  from_entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  to_entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  sent_amount numeric(14,2) NOT NULL DEFAULT 0,
  sent_currency text NOT NULL DEFAULT 'MWK',
  sent_date date,
  received_amount numeric(14,2) NOT NULL DEFAULT 0,
  received_currency text NOT NULL DEFAULT 'MWK',
  received_date date,
  fees numeric(14,2) NOT NULL DEFAULT 0,
  rate numeric(12,6) NOT NULL DEFAULT 0,
  transfer_id text DEFAULT '',
  counterparty_confirmed boolean NOT NULL DEFAULT false,
  difference numeric(14,2) NOT NULL DEFAULT 0,
  difference_cause text DEFAULT '',
  difference_owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  difference_due_date date,
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.inter_entity_transfers TO authenticated;
GRANT ALL ON public.inter_entity_transfers TO service_role;
ALTER TABLE public.inter_entity_transfers ENABLE ROW LEVEL SECURITY;

-- Assets
CREATE TABLE public.assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  asset_id text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT '',
  purchase_date date,
  purchase_cost numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  funding_source text DEFAULT '',
  grant_id uuid REFERENCES public.grants(id) ON DELETE SET NULL,
  location text DEFAULT '',
  assigned_employee_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  condition text NOT NULL DEFAULT 'Good',
  custodian text DEFAULT '',
  donor_ownership_terms text DEFAULT '',
  purchase_record_ref text DEFAULT '',
  status text NOT NULL DEFAULT 'Registered',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.assets TO authenticated;
GRANT ALL ON public.assets TO service_role;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.asset_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid REFERENCES public.assets(id) ON DELETE CASCADE NOT NULL,
  employee_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  accepted boolean NOT NULL DEFAULT false,
  returned boolean NOT NULL DEFAULT false,
  returned_at timestamptz
);
GRANT SELECT, INSERT, UPDATE ON public.asset_assignments TO authenticated;
GRANT ALL ON public.asset_assignments TO service_role;
ALTER TABLE public.asset_assignments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.asset_returns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid REFERENCES public.assets(id) ON DELETE CASCADE NOT NULL,
  employee_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  returned_at timestamptz NOT NULL DEFAULT now(),
  condition text NOT NULL DEFAULT 'Good',
  notes text DEFAULT ''
);
GRANT SELECT, INSERT ON public.asset_returns TO authenticated;
GRANT ALL ON public.asset_returns TO service_role;
ALTER TABLE public.asset_returns ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.asset_disposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  asset_id uuid REFERENCES public.assets(id) ON DELETE SET NULL NOT NULL,
  reason text NOT NULL DEFAULT '',
  disposal_value numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  evidence_storage_path text,
  approver_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  approval_level text NOT NULL DEFAULT 'ED',
  donor_consent boolean NOT NULL DEFAULT false,
  incident_report_opened boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.asset_disposals TO authenticated;
GRANT ALL ON public.asset_disposals TO service_role;
ALTER TABLE public.asset_disposals ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.asset_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  location text NOT NULL DEFAULT '',
  scheduled_date date NOT NULL,
  counted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  assets_found int NOT NULL DEFAULT 0,
  assets_not_found int NOT NULL DEFAULT 0,
  assets_extra int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Scheduled',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.asset_verifications TO authenticated;
GRANT ALL ON public.asset_verifications TO service_role;
ALTER TABLE public.asset_verifications ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.asset_depreciation_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid REFERENCES public.assets(id) ON DELETE CASCADE NOT NULL,
  period text NOT NULL DEFAULT '',
  opening_cost numeric(14,2) NOT NULL DEFAULT 0,
  additions numeric(14,2) NOT NULL DEFAULT 0,
  disposals numeric(14,2) NOT NULL DEFAULT 0,
  closing_cost numeric(14,2) NOT NULL DEFAULT 0,
  opening_accum_dep numeric(14,2) NOT NULL DEFAULT 0,
  dep_expense numeric(14,2) NOT NULL DEFAULT 0,
  closing_accum_dep numeric(14,2) NOT NULL DEFAULT 0,
  net_book_value numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.asset_depreciation_records TO authenticated;
GRANT ALL ON public.asset_depreciation_records TO service_role;
ALTER TABLE public.asset_depreciation_records ENABLE ROW LEVEL SECURITY;

-- triggers
CREATE TRIGGER trg_projects_touch BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_grants_touch BEFORE UPDATE ON public.grants
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_assets_touch BEFORE UPDATE ON public.assets
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- RLS: projects/grants — grant_owner, finance, exec, admin, auditor read; grant_owner/finance/admin manage
CREATE POLICY "auth read projects" ON public.projects
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "grant owner manage projects" ON public.projects
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read grants" ON public.grants
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "grant owner manage grants" ON public.grants
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read grant budget lines" ON public.grant_budget_lines
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "grant owner manage gbl" ON public.grant_budget_lines
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read grant restrictions" ON public.grant_restrictions
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "grant owner manage restrictions" ON public.grant_restrictions
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read disbursements" ON public.grant_disbursements
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "grant owner manage disbursements" ON public.grant_disbursements
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read partners" ON public.partners
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "grant owner manage partners" ON public.partners
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

-- partner_users: a partner user reads own; admin manages
CREATE POLICY "partner reads own link" ON public.partner_users
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'grant_owner'));
CREATE POLICY "admin manage partner users" ON public.partner_users
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'grant_owner'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'grant_owner'));

-- partner_reports: partner reads own (via partner_users link); grant_owner/finance/auditor read all
CREATE POLICY "partner reads own reports" ON public.partner_reports
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.partner_users pu WHERE pu.user_id = auth.uid() AND pu.partner_id = partner_reports.partner_id) OR
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "partner insert own reports" ON public.partner_reports
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.partner_users pu WHERE pu.user_id = auth.uid() AND pu.partner_id = partner_reports.partner_id) OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "grant owner manage reports" ON public.partner_reports
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read report items" ON public.partner_report_items
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.partner_reports pr JOIN public.partner_users pu ON pu.partner_id = pr.partner_id
      WHERE pr.id = partner_report_id AND pu.user_id = auth.uid()) OR
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "partner insert report items" ON public.partner_report_items
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.partner_reports pr JOIN public.partner_users pu ON pu.partner_id = pr.partner_id
      WHERE pr.id = partner_report_id AND pu.user_id = auth.uid()) OR public.has_role(auth.uid(), 'system_admin')
  );

CREATE POLICY "auth read monitoring" ON public.partner_monitoring_records
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'compliance_officer') OR
    public.has_role(auth.uid(), 'auditor') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "grant owner manage monitoring" ON public.partner_monitoring_records
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'compliance_officer') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read microgrants" ON public.microgrant_records
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'auditor') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "grant owner manage microgrants" ON public.microgrant_records
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

-- timesheets: employee reads own; grant_owner/finance/auditor read all; employee inserts own
CREATE POLICY "employee reads own timesheets" ON public.project_timesheets
  FOR SELECT TO authenticated USING (employee_id = auth.uid() OR
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'auditor') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "employee insert timesheets" ON public.project_timesheets
  FOR INSERT TO authenticated WITH CHECK (employee_id = auth.uid() OR public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "grant owner manage timesheets" ON public.project_timesheets
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read grant rec" ON public.grant_reconciliations
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'auditor') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "finance manage grant rec" ON public.grant_reconciliations
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read donations" ON public.donation_records
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'auditor') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "finance manage donations" ON public.donation_records
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read inkind" ON public.inkind_donations
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'auditor') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "finance manage inkind" ON public.inkind_donations
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read closeouts" ON public.grant_closeouts
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'auditor') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "grant owner manage closeouts" ON public.grant_closeouts
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'grant_owner') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read transfers" ON public.inter_entity_transfers
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'auditor') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "finance manage transfers" ON public.inter_entity_transfers
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

-- Assets: authenticated read; asset_custodian/finance/admin manage
CREATE POLICY "auth read assets" ON public.assets
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "custodian manage assets" ON public.assets
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'asset_custodian') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read asset assignments" ON public.asset_assignments
  FOR SELECT TO authenticated USING (employee_id = auth.uid() OR
    public.has_role(auth.uid(), 'asset_custodian') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "custodian manage asset assignments" ON public.asset_assignments
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'asset_custodian') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read asset returns" ON public.asset_returns
  FOR SELECT TO authenticated USING (employee_id = auth.uid() OR
    public.has_role(auth.uid(), 'asset_custodian') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "custodian insert asset returns" ON public.asset_returns
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'asset_custodian') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  );

CREATE POLICY "auth read asset disposals" ON public.asset_disposals
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'asset_custodian') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'auditor') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "custodian manage asset disposals" ON public.asset_disposals
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'asset_custodian') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read asset verifications" ON public.asset_verifications
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'asset_custodian') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'auditor') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "custodian manage asset verifications" ON public.asset_verifications
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'asset_custodian') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read asset depreciation" ON public.asset_depreciation_records
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'asset_custodian') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'auditor') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "finance manage asset depreciation" ON public.asset_depreciation_records
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);
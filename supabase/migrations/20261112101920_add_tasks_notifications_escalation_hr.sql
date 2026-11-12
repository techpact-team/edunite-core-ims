-- Edunite2Serve IMS — Chunk 05: tasks, notifications, escalation, HR records
-- Phase 1: tables, grants, RLS enable, indexes, triggers
-- Phase 2: policies (all tables exist before any policy references them)

-- ============ PHASE 1A: TASKS & NOTIFICATIONS TABLES ============

CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL DEFAULT '',
  title text NOT NULL,
  description text DEFAULT '',
  module text NOT NULL,
  related_record_id uuid REFERENCES public.business_records(id) ON DELETE CASCADE,
  due_date date,
  priority text NOT NULL DEFAULT 'Normal',
  status text NOT NULL DEFAULT 'Open',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.tasks TO authenticated;
GRANT ALL ON public.tasks TO service_role;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_tasks_status ON public.tasks (status);
CREATE INDEX idx_tasks_due ON public.tasks (due_date);

CREATE TABLE public.task_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
  assignee_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (task_id, assignee_id)
);
GRANT SELECT, INSERT, UPDATE ON public.task_assignments TO authenticated;
GRANT ALL ON public.task_assignments TO service_role;
ALTER TABLE public.task_assignments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.task_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  comment text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.task_comments TO authenticated;
GRANT ALL ON public.task_comments TO service_role;
ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.notification_delivery_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid REFERENCES public.notifications(id) ON DELETE CASCADE,
  channel text NOT NULL DEFAULT 'in-app',
  recipient text NOT NULL DEFAULT '',
  subject text DEFAULT '',
  status text NOT NULL DEFAULT 'Queued',
  failure_reason text DEFAULT '',
  sent_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.notification_delivery_logs TO authenticated;
GRANT ALL ON public.notification_delivery_logs TO service_role;
ALTER TABLE public.notification_delivery_logs ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.escalation_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_code text NOT NULL,
  stage text NOT NULL,
  reminder_after_hours int NOT NULL DEFAULT 24,
  escalate_after_hours int NOT NULL DEFAULT 48,
  escalate_to_role public.app_role,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.escalation_rules TO authenticated;
GRANT ALL ON public.escalation_rules TO service_role;
ALTER TABLE public.escalation_rules ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.escalation_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid REFERENCES public.business_records(id) ON DELETE CASCADE,
  task_id uuid REFERENCES public.tasks(id) ON DELETE CASCADE,
  from_level text,
  to_level text NOT NULL,
  escalated_to_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reason text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.escalation_history TO authenticated;
GRANT ALL ON public.escalation_history TO service_role;
ALTER TABLE public.escalation_history ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  module text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  related_ref text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.activity_logs TO authenticated;
GRANT ALL ON public.activity_logs TO service_role;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- ============ PHASE 1B: HR TABLES ============

CREATE TABLE public.employee_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  reference text NOT NULL UNIQUE,
  contract_type text NOT NULL DEFAULT 'Fixed-Term',
  start_date date NOT NULL,
  end_date date,
  status text NOT NULL DEFAULT 'Active',
  template_used text DEFAULT '',
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  acknowledged boolean NOT NULL DEFAULT false,
  acknowledged_at timestamptz,
  storage_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.employee_contracts TO authenticated;
GRANT ALL ON public.employee_contracts TO service_role;
ALTER TABLE public.employee_contracts ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_contracts_end_date ON public.employee_contracts (end_date);

CREATE TABLE public.contract_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid REFERENCES public.employee_contracts(id) ON DELETE CASCADE NOT NULL,
  version int NOT NULL,
  start_date date,
  end_date date,
  storage_path text,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (contract_id, version)
);
GRANT SELECT, INSERT ON public.contract_versions TO authenticated;
GRANT ALL ON public.contract_versions TO service_role;
ALTER TABLE public.contract_versions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.employee_bank_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  account_name text NOT NULL DEFAULT '',
  account_number text NOT NULL DEFAULT '',
  bank_name text NOT NULL DEFAULT '',
  branch text DEFAULT '',
  swift_code text DEFAULT '',
  verified boolean NOT NULL DEFAULT false,
  verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.employee_bank_details TO authenticated;
GRANT ALL ON public.employee_bank_details TO service_role;
ALTER TABLE public.employee_bank_details ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.employee_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL,
  status text NOT NULL DEFAULT 'Present',
  absence_code text DEFAULT '',
  check_in timestamptz,
  check_out timestamptz,
  recorded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, date)
);
GRANT SELECT, INSERT, UPDATE ON public.employee_attendance TO authenticated;
GRANT ALL ON public.employee_attendance TO service_role;
ALTER TABLE public.employee_attendance ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_attendance_date ON public.employee_attendance (date);

CREATE TABLE public.leave_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  leave_type_id uuid REFERENCES public.leave_types(id) ON DELETE CASCADE NOT NULL,
  year int NOT NULL,
  opening_balance numeric(6,1) NOT NULL DEFAULT 0,
  accrued numeric(6,1) NOT NULL DEFAULT 0,
  taken numeric(6,1) NOT NULL DEFAULT 0,
  adjustments numeric(6,1) NOT NULL DEFAULT 0,
  closing_balance numeric(6,1) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, leave_type_id, year)
);
GRANT SELECT, INSERT, UPDATE ON public.leave_balances TO authenticated;
GRANT ALL ON public.leave_balances TO service_role;
ALTER TABLE public.leave_balances ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.leave_register (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  leave_request_id uuid REFERENCES public.leave_requests(id) ON DELETE CASCADE NOT NULL UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  leave_type text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  days numeric(6,1) NOT NULL,
  balance_after numeric(6,1),
  corrected boolean NOT NULL DEFAULT false,
  correction_reason text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.leave_register TO authenticated;
GRANT ALL ON public.leave_register TO service_role;
ALTER TABLE public.leave_register ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.leave_cover_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  leave_request_id uuid REFERENCES public.leave_requests(id) ON DELETE CASCADE NOT NULL,
  cover_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  accepted boolean NOT NULL DEFAULT false,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.leave_cover_assignments TO authenticated;
GRANT ALL ON public.leave_cover_assignments TO service_role;
ALTER TABLE public.leave_cover_assignments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.overtime_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL,
  hours numeric(5,2) NOT NULL DEFAULT 0,
  reason text NOT NULL DEFAULT '',
  notified_supervisor boolean NOT NULL DEFAULT false,
  authorized boolean NOT NULL DEFAULT false,
  authorized_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  compensatory_time_earned numeric(6,1) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.overtime_records TO authenticated;
GRANT ALL ON public.overtime_records TO service_role;
ALTER TABLE public.overtime_records ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.flexible_work_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  arrangement_type text NOT NULL,
  requested_schedule text NOT NULL DEFAULT '',
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Submitted',
  supervisor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decided_at timestamptz,
  review_date date,
  hr_recorded boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.flexible_work_requests TO authenticated;
GRANT ALL ON public.flexible_work_requests TO service_role;
ALTER TABLE public.flexible_work_requests ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.probation_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  review_date date NOT NULL,
  outcome text NOT NULL DEFAULT 'Pending',
  supervisor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  notes text DEFAULT '',
  hr_confirmed boolean NOT NULL DEFAULT false,
  hr_confirmed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.probation_reviews TO authenticated;
GRANT ALL ON public.probation_reviews TO service_role;
ALTER TABLE public.probation_reviews ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.performance_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  cycle text NOT NULL,
  review_date date NOT NULL,
  employee_section text DEFAULT '',
  supervisor_section text DEFAULT '',
  coaching_notes text DEFAULT '',
  rating text DEFAULT '',
  status text NOT NULL DEFAULT 'Draft',
  supervisor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  next_manager_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  next_manager_signed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.performance_reviews TO authenticated;
GRANT ALL ON public.performance_reviews TO service_role;
ALTER TABLE public.performance_reviews ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.performance_improvement_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  review_id uuid REFERENCES public.performance_reviews(id) ON DELETE SET NULL,
  start_date date NOT NULL,
  end_date date,
  milestones jsonb NOT NULL DEFAULT '[]',
  outcome text DEFAULT '',
  status text NOT NULL DEFAULT 'Active',
  supervisor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.performance_improvement_plans TO authenticated;
GRANT ALL ON public.performance_improvement_plans TO service_role;
ALTER TABLE public.performance_improvement_plans ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.grievance_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  reporting_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  category text NOT NULL,
  incident_date date,
  implicated_person text DEFAULT '',
  summary text NOT NULL,
  conflict_of_interest boolean NOT NULL DEFAULT false,
  alternative_route_used boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'Open',
  legal_hold boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.grievance_cases TO authenticated;
GRANT ALL ON public.grievance_cases TO service_role;
ALTER TABLE public.grievance_cases ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.disciplinary_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  grievance_id uuid REFERENCES public.grievance_cases(id) ON DELETE SET NULL,
  subject_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  appointing_authority_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  investigator_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  conflict_check_recorded boolean NOT NULL DEFAULT false,
  interim_measures text DEFAULT '',
  interim_authority text DEFAULT '',
  allegation_communicated_date date,
  response_due_date date,
  findings text DEFAULT '',
  decision text DEFAULT '',
  status text NOT NULL DEFAULT 'Open',
  legal_hold boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.disciplinary_cases TO authenticated;
GRANT ALL ON public.disciplinary_cases TO service_role;
ALTER TABLE public.disciplinary_cases ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.disciplinary_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES public.disciplinary_cases(id) ON DELETE CASCADE NOT NULL,
  evidence_type text NOT NULL DEFAULT '',
  description text NOT NULL,
  contradicts_allegation boolean NOT NULL DEFAULT false,
  storage_path text,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.disciplinary_evidence TO authenticated;
GRANT ALL ON public.disciplinary_evidence TO service_role;
ALTER TABLE public.disciplinary_evidence ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.disciplinary_appeals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES public.disciplinary_cases(id) ON DELETE CASCADE NOT NULL,
  appellant_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  appeal_date date NOT NULL,
  decision_received_date date NOT NULL,
  deadline_date date NOT NULL,
  appeal_authority_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  conflict_check_recorded boolean NOT NULL DEFAULT false,
  grounds text NOT NULL DEFAULT '',
  outcome text DEFAULT '',
  status text NOT NULL DEFAULT 'Submitted',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.disciplinary_appeals TO authenticated;
GRANT ALL ON public.disciplinary_appeals TO service_role;
ALTER TABLE public.disciplinary_appeals ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.employee_incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  reporting_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  incident_date date NOT NULL,
  incident_type text NOT NULL,
  description text NOT NULL,
  severity text NOT NULL DEFAULT 'Normal',
  follow_up_actions text DEFAULT '',
  status text NOT NULL DEFAULT 'Reported',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.employee_incidents TO authenticated;
GRANT ALL ON public.employee_incidents TO service_role;
ALTER TABLE public.employee_incidents ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.employee_benefits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  benefit_type text NOT NULL,
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  eligibility_verified boolean NOT NULL DEFAULT false,
  verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  approver_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Submitted',
  payment_voucher_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.employee_benefits TO authenticated;
GRANT ALL ON public.employee_benefits TO service_role;
ALTER TABLE public.employee_benefits ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.payroll_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  period_month int NOT NULL,
  period_year int NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status text NOT NULL DEFAULT 'Open',
  locked boolean NOT NULL DEFAULT false,
  locked_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  locked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (entity_id, period_month, period_year)
);
GRANT SELECT, INSERT, UPDATE ON public.payroll_periods TO authenticated;
GRANT ALL ON public.payroll_periods TO service_role;
ALTER TABLE public.payroll_periods ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.payroll_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  period_id uuid REFERENCES public.payroll_periods(id) ON DELETE CASCADE NOT NULL,
  prepared_by uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  released_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Prepared',
  total_gross numeric(14,2) NOT NULL DEFAULT 0,
  total_deductions numeric(14,2) NOT NULL DEFAULT 0,
  total_net numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  checklist jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.payroll_runs TO authenticated;
GRANT ALL ON public.payroll_runs TO service_role;
ALTER TABLE public.payroll_runs ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.payroll_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payroll_run_id uuid REFERENCES public.payroll_runs(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  gross numeric(14,2) NOT NULL DEFAULT 0,
  deductions numeric(14,2) NOT NULL DEFAULT 0,
  net numeric(14,2) NOT NULL DEFAULT 0,
  acting_allowance numeric(14,2) NOT NULL DEFAULT 0,
  bonus numeric(14,2) NOT NULL DEFAULT 0,
  overtime numeric(14,2) NOT NULL DEFAULT 0,
  benefit_payment numeric(14,2) NOT NULL DEFAULT 0,
  adjustments jsonb DEFAULT '{}',
  bank_verified boolean NOT NULL DEFAULT false,
  UNIQUE (payroll_run_id, user_id)
);
GRANT SELECT, INSERT, UPDATE ON public.payroll_items TO authenticated;
GRANT ALL ON public.payroll_items TO service_role;
ALTER TABLE public.payroll_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.payslips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payroll_item_id uuid REFERENCES public.payroll_items(id) ON DELETE CASCADE NOT NULL UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  period text NOT NULL,
  gross numeric(14,2) NOT NULL DEFAULT 0,
  deductions numeric(14,2) NOT NULL DEFAULT 0,
  net numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  storage_path text,
  published_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.payslips TO authenticated;
GRANT ALL ON public.payslips TO service_role;
ALTER TABLE public.payslips ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.employee_exits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  exit_type text NOT NULL,
  effective_date date NOT NULL,
  reason text DEFAULT '',
  status text NOT NULL DEFAULT 'Initiated',
  access_disabled boolean NOT NULL DEFAULT false,
  access_disabled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.employee_exits TO authenticated;
GRANT ALL ON public.employee_exits TO service_role;
ALTER TABLE public.employee_exits ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.exit_clearance_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exit_id uuid REFERENCES public.employee_exits(id) ON DELETE CASCADE NOT NULL,
  item text NOT NULL,
  owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Pending',
  completed_at timestamptz,
  notes text DEFAULT ''
);
GRANT SELECT, INSERT, UPDATE ON public.exit_clearance_items TO authenticated;
GRANT ALL ON public.exit_clearance_items TO service_role;
ALTER TABLE public.exit_clearance_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.employee_handover_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exit_id uuid REFERENCES public.employee_exits(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  handover_notes text NOT NULL DEFAULT '',
  receiver_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.employee_handover_records TO authenticated;
GRANT ALL ON public.employee_handover_records TO service_role;
ALTER TABLE public.employee_handover_records ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.policy_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_id uuid REFERENCES public.policies(id) ON DELETE CASCADE NOT NULL,
  version text NOT NULL,
  previous_version text DEFAULT '',
  storage_path text,
  published_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (policy_id, version)
);
GRANT SELECT, INSERT ON public.policy_versions TO authenticated;
GRANT ALL ON public.policy_versions TO service_role;
ALTER TABLE public.policy_versions ENABLE ROW LEVEL SECURITY;

-- ============ PHASE 1C: TRIGERS (touch updated_at) ============
CREATE TRIGGER trg_tasks_touch BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_contracts_touch BEFORE UPDATE ON public.employee_contracts
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_bank_touch BEFORE UPDATE ON public.employee_bank_details
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_leave_bal_touch BEFORE UPDATE ON public.leave_balances
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_overtime_touch BEFORE UPDATE ON public.overtime_records
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_flex_touch BEFORE UPDATE ON public.flexible_work_requests
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_probation_touch BEFORE UPDATE ON public.probation_reviews
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_perf_touch BEFORE UPDATE ON public.performance_reviews
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_pip_touch BEFORE UPDATE ON public.performance_improvement_plans
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_grievance_touch BEFORE UPDATE ON public.grievance_cases
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_disciplinary_touch BEFORE UPDATE ON public.disciplinary_cases
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_appeals_touch BEFORE UPDATE ON public.disciplinary_appeals
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_incidents_touch BEFORE UPDATE ON public.employee_incidents
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_benefits_touch BEFORE UPDATE ON public.employee_benefits
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_payroll_runs_touch BEFORE UPDATE ON public.payroll_runs
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_exits_touch BEFORE UPDATE ON public.employee_exits
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============ PHASE 2: POLICIES (all tables now exist) ============

-- tasks
CREATE POLICY "assignee reads task" ON public.tasks
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.task_assignments ta WHERE ta.task_id = id AND ta.assignee_id = auth.uid())
    OR created_by = auth.uid() OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "users insert tasks" ON public.tasks
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by OR public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "assignee updates task" ON public.tasks
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.task_assignments ta WHERE ta.task_id = id AND ta.assignee_id = auth.uid())
    OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

-- task_assignments
CREATE POLICY "assignee reads assignment" ON public.task_assignments
  FOR SELECT TO authenticated USING (auth.uid() = assignee_id);
CREATE POLICY "users insert assignments" ON public.task_assignments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = assignee_id OR public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "assignee completes assignment" ON public.task_assignments
  FOR UPDATE TO authenticated USING (auth.uid() = assignee_id) WITH CHECK (auth.uid() = assignee_id);

-- task_comments
CREATE POLICY "assignee reads task comment" ON public.task_comments
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.task_assignments ta WHERE ta.task_id = task_id AND ta.assignee_id = auth.uid())
  );
CREATE POLICY "author inserts task comment" ON public.task_comments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id);

-- notification_delivery_logs
CREATE POLICY "users read own delivery" ON public.notification_delivery_logs
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.notifications n WHERE n.id = notification_id AND n.user_id = auth.uid())
  );
CREATE POLICY "admins read all delivery" ON public.notification_delivery_logs
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "users insert delivery" ON public.notification_delivery_logs
  FOR INSERT TO authenticated WITH CHECK (true);

-- escalation_rules
CREATE POLICY "authenticated read escalation" ON public.escalation_rules
  FOR SELECT TO authenticated USING (active = true);
CREATE POLICY "admins manage escalation" ON public.escalation_rules
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin'));

-- escalation_history
CREATE POLICY "admins read escalation history" ON public.escalation_history
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'executive_director'));
CREATE POLICY "users insert escalation" ON public.escalation_history
  FOR INSERT TO authenticated WITH CHECK (true);

-- activity_logs
CREATE POLICY "users read own activity" ON public.activity_logs
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "admins read all activity" ON public.activity_logs
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "users insert activity" ON public.activity_logs
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- employee_contracts
CREATE POLICY "users read own contracts" ON public.employee_contracts
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "hr read all contracts" ON public.employee_contracts
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all contracts" ON public.employee_contracts
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "executive read all contracts" ON public.employee_contracts
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'executive_director'));
CREATE POLICY "hr manage contracts" ON public.employee_contracts
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "users acknowledge own contract" ON public.employee_contracts
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- contract_versions
CREATE POLICY "read via contract" ON public.contract_versions
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.employee_contracts c WHERE c.id = contract_id AND (
      c.user_id = auth.uid() OR public.has_role(auth.uid(), 'hr_admin') OR
      public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'executive_director')
    ))
  );
CREATE POLICY "hr insert contract version" ON public.contract_versions
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'));

-- employee_bank_details
CREATE POLICY "users read own bank" ON public.employee_bank_details
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "finance read bank details" ON public.employee_bank_details
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance')
  );
CREATE POLICY "hr read bank details" ON public.employee_bank_details
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read bank details" ON public.employee_bank_details
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "users insert own bank" ON public.employee_bank_details
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "finance verify bank" ON public.employee_bank_details
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

-- employee_attendance
CREATE POLICY "users read own attendance" ON public.employee_attendance
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "supervisors read team attendance" ON public.employee_attendance
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.employee_profiles ep WHERE ep.supervisor_id = auth.uid() AND ep.user_id = public.employee_attendance.user_id)
  );
CREATE POLICY "hr read all attendance" ON public.employee_attendance
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all attendance" ON public.employee_attendance
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "users insert own attendance" ON public.employee_attendance
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id OR auth.uid() = recorded_by);
CREATE POLICY "supervisors record attendance" ON public.employee_attendance
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.employee_profiles ep WHERE ep.supervisor_id = auth.uid() AND ep.user_id = public.employee_attendance.user_id)
  );
CREATE POLICY "hr manage attendance" ON public.employee_attendance
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (true);

-- leave_balances
CREATE POLICY "users read own balances" ON public.leave_balances
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "supervisors read team balances" ON public.leave_balances
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.employee_profiles ep WHERE ep.supervisor_id = auth.uid() AND ep.user_id = public.leave_balances.user_id)
  );
CREATE POLICY "hr read all balances" ON public.leave_balances
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all balances" ON public.leave_balances
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "hr manage balances" ON public.leave_balances
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'));

-- leave_register
CREATE POLICY "users read own register" ON public.leave_register
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "supervisors read team register" ON public.leave_register
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.employee_profiles ep WHERE ep.supervisor_id = auth.uid() AND ep.user_id = public.leave_register.user_id)
  );
CREATE POLICY "hr read all register" ON public.leave_register
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all register" ON public.leave_register
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "hr manage register" ON public.leave_register
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'));

-- leave_cover_assignments
CREATE POLICY "cover reads own" ON public.leave_cover_assignments
  FOR SELECT TO authenticated USING (auth.uid() = cover_user_id);
CREATE POLICY "hr read all cover" ON public.leave_cover_assignments
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "cover accepts" ON public.leave_cover_assignments
  FOR UPDATE TO authenticated USING (auth.uid() = cover_user_id) WITH CHECK (auth.uid() = cover_user_id);
CREATE POLICY "users insert cover" ON public.leave_cover_assignments
  FOR INSERT TO authenticated WITH CHECK (true);

-- overtime_records
CREATE POLICY "users read own overtime" ON public.overtime_records
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "supervisors read team overtime" ON public.overtime_records
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.employee_profiles ep WHERE ep.supervisor_id = auth.uid() AND ep.user_id = public.overtime_records.user_id)
  );
CREATE POLICY "hr read all overtime" ON public.overtime_records
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all overtime" ON public.overtime_records
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "users insert own overtime" ON public.overtime_records
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "supervisors authorize overtime" ON public.overtime_records
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.employee_profiles ep WHERE ep.supervisor_id = auth.uid() AND ep.user_id = public.overtime_records.user_id)
  ) WITH CHECK (true);
CREATE POLICY "hr manage overtime" ON public.overtime_records
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (true);

-- flexible_work_requests
CREATE POLICY "users read own flex" ON public.flexible_work_requests
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "supervisors read team flex" ON public.flexible_work_requests
  FOR SELECT TO authenticated USING (auth.uid() = supervisor_id);
CREATE POLICY "hr read all flex" ON public.flexible_work_requests
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all flex" ON public.flexible_work_requests
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "users insert own flex" ON public.flexible_work_requests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "supervisors decide flex" ON public.flexible_work_requests
  FOR UPDATE TO authenticated USING (auth.uid() = supervisor_id) WITH CHECK (true);
CREATE POLICY "hr manage flex" ON public.flexible_work_requests
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (true);

-- probation_reviews
CREATE POLICY "users read own probation" ON public.probation_reviews
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "supervisors read team probation" ON public.probation_reviews
  FOR SELECT TO authenticated USING (auth.uid() = supervisor_id);
CREATE POLICY "hr read all probation" ON public.probation_reviews
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all probation" ON public.probation_reviews
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "supervisors manage probation" ON public.probation_reviews
  FOR ALL TO authenticated USING (auth.uid() = supervisor_id) WITH CHECK (true);
CREATE POLICY "hr manage probation" ON public.probation_reviews
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (true);

-- performance_reviews
CREATE POLICY "users read own perf" ON public.performance_reviews
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "supervisors read team perf" ON public.performance_reviews
  FOR SELECT TO authenticated USING (auth.uid() = supervisor_id OR auth.uid() = next_manager_id);
CREATE POLICY "hr read all perf" ON public.performance_reviews
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all perf" ON public.performance_reviews
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "supervisors manage perf" ON public.performance_reviews
  FOR ALL TO authenticated USING (auth.uid() = supervisor_id OR auth.uid() = next_manager_id) WITH CHECK (true);
CREATE POLICY "hr manage perf" ON public.performance_reviews
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (true);

-- performance_improvement_plans
CREATE POLICY "users read own pip" ON public.performance_improvement_plans
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "supervisors read team pip" ON public.performance_improvement_plans
  FOR SELECT TO authenticated USING (auth.uid() = supervisor_id);
CREATE POLICY "hr read all pip" ON public.performance_improvement_plans
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all pip" ON public.performance_improvement_plans
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "supervisors manage pip" ON public.performance_improvement_plans
  FOR ALL TO authenticated USING (auth.uid() = supervisor_id) WITH CHECK (true);
CREATE POLICY "hr manage pip" ON public.performance_improvement_plans
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (true);

-- grievance_cases
CREATE POLICY "reporter reads own grievance" ON public.grievance_cases
  FOR SELECT TO authenticated USING (auth.uid() = reporting_user_id);
CREATE POLICY "hr read all grievances" ON public.grievance_cases
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "executive read grievances" ON public.grievance_cases
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'executive_director'));
CREATE POLICY "users insert grievance" ON public.grievance_cases
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = reporting_user_id);
CREATE POLICY "hr manage grievances" ON public.grievance_cases
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'executive_director'))
  WITH CHECK (true);

-- disciplinary_cases
CREATE POLICY "case participants read disciplinary" ON public.disciplinary_cases
  FOR SELECT TO authenticated USING (
    auth.uid() = subject_user_id OR auth.uid() = investigator_id OR auth.uid() = appointing_authority_id OR
    public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'executive_director')
  );
CREATE POLICY "hr manage disciplinary" ON public.disciplinary_cases
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'executive_director'))
  WITH CHECK (true);

-- disciplinary_evidence
CREATE POLICY "read via case" ON public.disciplinary_evidence
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.disciplinary_cases dc WHERE dc.id = case_id AND (
      auth.uid() = dc.investigator_id OR auth.uid() = dc.appointing_authority_id OR
      public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'executive_director')
    ))
  );
CREATE POLICY "case participants insert evidence" ON public.disciplinary_evidence
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.disciplinary_cases dc WHERE dc.id = case_id AND (
      auth.uid() = dc.investigator_id OR auth.uid() = dc.appointing_authority_id OR
      public.has_role(auth.uid(), 'hr_admin')
    ))
  );

-- disciplinary_appeals
CREATE POLICY "appeal participants read" ON public.disciplinary_appeals
  FOR SELECT TO authenticated USING (
    auth.uid() = appellant_id OR auth.uid() = appeal_authority_id OR
    public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'executive_director')
  );
CREATE POLICY "appellant inserts appeal" ON public.disciplinary_appeals
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = appellant_id);
CREATE POLICY "appeal authority decides" ON public.disciplinary_appeals
  FOR UPDATE TO authenticated USING (auth.uid() = appeal_authority_id) WITH CHECK (true);
CREATE POLICY "hr manage appeals" ON public.disciplinary_appeals
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'executive_director'))
  WITH CHECK (true);

-- employee_incidents
CREATE POLICY "reporter reads own incident" ON public.employee_incidents
  FOR SELECT TO authenticated USING (auth.uid() = reporting_user_id);
CREATE POLICY "hr read all incidents" ON public.employee_incidents
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all incidents" ON public.employee_incidents
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "executive read all incidents" ON public.employee_incidents
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'executive_director'));
CREATE POLICY "users insert incident" ON public.employee_incidents
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = reporting_user_id);
CREATE POLICY "hr manage incidents" ON public.employee_incidents
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (true);

-- employee_benefits
CREATE POLICY "users read own benefits" ON public.employee_benefits
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "hr read all benefits" ON public.employee_benefits
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "finance read benefits" ON public.employee_benefits
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance')
  );
CREATE POLICY "admins read all benefits" ON public.employee_benefits
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "users insert own benefits" ON public.employee_benefits
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "hr manage benefits" ON public.employee_benefits
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (true);

-- payroll_periods
CREATE POLICY "hr read payroll periods" ON public.payroll_periods
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "hr manage payroll periods" ON public.payroll_periods
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'admin_finance'))
  WITH CHECK (true);

-- payroll_runs
CREATE POLICY "finance hr read payroll runs" ON public.payroll_runs
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "hr prepare payroll" ON public.payroll_runs
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "finance hr update payroll" ON public.payroll_runs
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

-- payroll_items
CREATE POLICY "finance hr read payroll items" ON public.payroll_items
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "employees read own payslip" ON public.payroll_items
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "hr manage payroll items" ON public.payroll_items
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (true);

-- payslips
CREATE POLICY "users read own payslips" ON public.payslips
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "hr finance read payslips" ON public.payslips
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "hr finance insert payslips" ON public.payslips
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  );

-- employee_exits
CREATE POLICY "users read own exit" ON public.employee_exits
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "hr read all exits" ON public.employee_exits
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all exits" ON public.employee_exits
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "executive read all exits" ON public.employee_exits
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'executive_director'));
CREATE POLICY "hr manage exits" ON public.employee_exits
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (true);

-- exit_clearance_items
CREATE POLICY "read via exit" ON public.exit_clearance_items
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.employee_exits e WHERE e.id = exit_id AND (
      e.user_id = auth.uid() OR public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin')
    ))
  );
CREATE POLICY "hr manage clearance" ON public.exit_clearance_items
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'hr_admin') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (true);
CREATE POLICY "owner completes clearance" ON public.exit_clearance_items
  FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (true);

-- employee_handover_records
CREATE POLICY "users read own handover" ON public.employee_handover_records
  FOR SELECT TO authenticated USING (auth.uid() = user_id OR auth.uid() = receiver_id);
CREATE POLICY "hr read all handover" ON public.employee_handover_records
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all handover" ON public.employee_handover_records
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "users insert own handover" ON public.employee_handover_records
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- policy_versions
CREATE POLICY "authenticated read policy versions" ON public.policy_versions
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.policies p WHERE p.id = policy_id)
  );
CREATE POLICY "admins manage policy versions" ON public.policy_versions
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'hr_admin'));
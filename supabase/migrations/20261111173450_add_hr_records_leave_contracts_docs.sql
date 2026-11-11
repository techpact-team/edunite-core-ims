-- Edunite2Serve IMS — HR records: profile changes, leave, employee docs, contracts, policies

-- Policies library (read-only for employees; admins/HR manage)
CREATE TABLE public.policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  title text NOT NULL,
  category text NOT NULL,
  version text NOT NULL,
  document_owner text NOT NULL DEFAULT '',
  approved_by text NOT NULL DEFAULT '',
  approval_reference text NOT NULL DEFAULT '',
  approval_date date,
  effective_date date,
  review_date date,
  status text NOT NULL DEFAULT 'Approved & Active',
  is_proposed boolean NOT NULL DEFAULT false,
  summary text NOT NULL DEFAULT '',
  file_size text NOT NULL DEFAULT '',
  acknowledgement_required boolean NOT NULL DEFAULT false,
  storage_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.policies TO authenticated;
GRANT ALL ON public.policies TO service_role;
ALTER TABLE public.policies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated read policies" ON public.policies
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "admins manage policies" ON public.policies
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'hr_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'hr_admin'));
CREATE TRIGGER trg_policies_touch BEFORE UPDATE ON public.policies
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Policy acknowledgements (employee -> policy)
CREATE TABLE public.policy_acknowledgements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  policy_id uuid REFERENCES public.policies(id) ON DELETE CASCADE NOT NULL,
  acknowledged_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, policy_id)
);
GRANT SELECT, INSERT ON public.policy_acknowledgements TO authenticated;
GRANT ALL ON public.policy_acknowledgements TO service_role;
ALTER TABLE public.policy_acknowledgements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own acks" ON public.policy_acknowledgements
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "users insert own acks" ON public.policy_acknowledgements
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "hr read all acks" ON public.policy_acknowledgements
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all acks" ON public.policy_acknowledgements
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));

-- Leave types (configured by HR)
CREATE TABLE public.leave_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  is_paid boolean NOT NULL DEFAULT true,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.leave_types TO authenticated;
GRANT ALL ON public.leave_types TO service_role;
ALTER TABLE public.leave_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated read leave types" ON public.leave_types
  FOR SELECT TO authenticated USING (active = true);
CREATE POLICY "admins manage leave types" ON public.leave_types
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'hr_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'hr_admin'));

-- Leave requests
CREATE TABLE public.leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  leave_type text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  resumption_date date NOT NULL,
  days_requested numeric(6,1) NOT NULL,
  covering_colleague text NOT NULL DEFAULT '',
  handover_notes text NOT NULL DEFAULT '',
  reason text NOT NULL DEFAULT '',
  medical_doc_attached boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'Submitted',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.leave_requests TO authenticated;
GRANT ALL ON public.leave_requests TO service_role;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own leave" ON public.leave_requests
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "supervisors read reports leave" ON public.leave_requests
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.employee_profiles ep
    WHERE ep.user_id = auth.uid() AND ep.id = public.leave_requests.department_id
  ) OR EXISTS (
    SELECT 1 FROM public.employee_profiles ep
    WHERE ep.supervisor_id = auth.uid() AND ep.user_id = public.leave_requests.user_id
  ));
CREATE POLICY "hr read all leave" ON public.leave_requests
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all leave" ON public.leave_requests
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "executive read all leave" ON public.leave_requests
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'executive_director'));
CREATE POLICY "users insert own leave" ON public.leave_requests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users update own leave" ON public.leave_requests
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "hr update leave" ON public.leave_requests
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'hr_admin'));
CREATE TRIGGER trg_leave_requests_touch BEFORE UPDATE ON public.leave_requests
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Leave approval workflow history
CREATE TABLE public.leave_approval_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  leave_request_id uuid REFERENCES public.leave_requests(id) ON DELETE CASCADE NOT NULL,
  stage text NOT NULL,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  comments text NOT NULL DEFAULT '',
  action_date timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.leave_approval_steps TO authenticated;
GRANT ALL ON public.leave_approval_steps TO service_role;
ALTER TABLE public.leave_approval_steps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read via leave request" ON public.leave_approval_steps
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.leave_requests lr WHERE lr.id = leave_request_id AND (
      lr.user_id = auth.uid() OR
      public.has_role(auth.uid(), 'hr_admin') OR
      public.has_role(auth.uid(), 'system_admin') OR
      public.has_role(auth.uid(), 'executive_director') OR
      EXISTS (SELECT 1 FROM public.employee_profiles ep WHERE ep.supervisor_id = auth.uid() AND ep.user_id = lr.user_id)
    ))
  );
CREATE POLICY "actor inserts step" ON public.leave_approval_steps
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = actor_id OR actor_id IS NULL);

-- Profile change requests (employee proposes; HR reviews)
CREATE TABLE public.profile_change_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  field_name text NOT NULL,
  old_value text NOT NULL DEFAULT '',
  new_value text NOT NULL DEFAULT '',
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Pending HR Review',
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  review_notes text NOT NULL DEFAULT '',
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);
GRANT SELECT, INSERT, UPDATE ON public.profile_change_requests TO authenticated;
GRANT ALL ON public.profile_change_requests TO service_role;
ALTER TABLE public.profile_change_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own pcr" ON public.profile_change_requests
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "hr read all pcr" ON public.profile_change_requests
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all pcr" ON public.profile_change_requests
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "users insert own pcr" ON public.profile_change_requests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "hr update pcr" ON public.profile_change_requests
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'hr_admin'));

-- Employee documents (contracts, appointment letters, etc.)
CREATE TABLE public.employee_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  category text NOT NULL,
  version text NOT NULL DEFAULT '1.0',
  upload_date date NOT NULL DEFAULT CURRENT_DATE,
  expiry_date date,
  file_size text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Active',
  confidential boolean NOT NULL DEFAULT false,
  storage_path text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.employee_documents TO authenticated;
GRANT ALL ON public.employee_documents TO service_role;
ALTER TABLE public.employee_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own docs" ON public.employee_documents
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "hr read all docs" ON public.employee_documents
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all docs" ON public.employee_documents
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "users insert own docs" ON public.employee_documents
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "hr manage docs" ON public.employee_documents
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins manage docs" ON public.employee_documents
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin'));

-- Notifications
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  related_ref text NOT NULL DEFAULT '',
  module text NOT NULL DEFAULT 'HR',
  read boolean NOT NULL DEFAULT false,
  urgency text NOT NULL DEFAULT 'Normal',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own notifs" ON public.notifications
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "users update own notifs" ON public.notifications
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins read all notifs" ON public.notifications
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin') AND user_id IS NOT NULL);

-- Audit logs (append-only; read by admins/auditors)
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  record_type text NOT NULL,
  record_ref text NOT NULL DEFAULT '',
  details text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users insert own audit" ON public.audit_logs
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = actor_id OR actor_id IS NULL);
CREATE POLICY "admins read all audit" ON public.audit_logs
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "auditors read audit" ON public.audit_logs
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'auditor'));
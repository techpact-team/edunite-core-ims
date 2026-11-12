-- Edunite2Serve IMS — Chunk 05: Finance tables
-- financial_requests, financial_request_items, budget_lines, budget_allocations,
-- budget_commitments, budget_reallocations, expense_claims, expense_claim_items,
-- cash_advances, cash_advance_retirements, payment_vouchers, payment_transactions,
-- payment_evidence, bank_accounts, bank_signatories, bank_transactions,
-- bank_reconciliations, foreign_currency_rates, journal_entries, journal_lines,
-- accounting_periods, financial_schedules, monthly_close_checklists, trial_balances

-- financial_requests (links to business_records; stores F01 etc.)
CREATE TABLE public.financial_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_record_id uuid REFERENCES public.business_records(id) ON DELETE CASCADE UNIQUE NOT NULL,
  reference text NOT NULL UNIQUE,
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  project_id uuid,
  grant_id uuid,
  requester_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  payee text NOT NULL DEFAULT '',
  purpose text NOT NULL DEFAULT '',
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  budget_line_id uuid,
  required_date date,
  approved_amount numeric(14,2),
  status text NOT NULL DEFAULT 'Draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.financial_requests TO authenticated;
GRANT ALL ON public.financial_requests TO service_role;
ALTER TABLE public.financial_requests ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_finreq_status ON public.financial_requests (status);
CREATE INDEX idx_finreq_entity ON public.financial_requests (entity_id);

CREATE TABLE public.financial_request_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  financial_request_id uuid REFERENCES public.financial_requests(id) ON DELETE CASCADE NOT NULL,
  item text NOT NULL DEFAULT '',
  quantity numeric(12,2) NOT NULL DEFAULT 1,
  unit_cost numeric(14,2) NOT NULL DEFAULT 0,
  total numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK'
);
GRANT SELECT, INSERT, UPDATE ON public.financial_request_items TO authenticated;
GRANT ALL ON public.financial_request_items TO service_role;
ALTER TABLE public.financial_request_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.budget_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id uuid REFERENCES public.entities(id) ON DELETE CASCADE NOT NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  code text NOT NULL,
  description text NOT NULL DEFAULT '',
  fiscal_year int NOT NULL,
  allocated_amount numeric(14,2) NOT NULL DEFAULT 0,
  committed_amount numeric(14,2) NOT NULL DEFAULT 0,
  spent_amount numeric(14,2) NOT NULL DEFAULT 0,
  available_amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  grant_id uuid,
  donor_restricted boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (entity_id, code, fiscal_year)
);
GRANT SELECT, INSERT, UPDATE ON public.budget_lines TO authenticated;
GRANT ALL ON public.budget_lines TO service_role;
ALTER TABLE public.budget_lines ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_budgetlines_entity ON public.budget_lines (entity_id);

CREATE TABLE public.budget_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_line_id uuid REFERENCES public.budget_lines(id) ON DELETE CASCADE NOT NULL,
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  allocated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  allocated_at timestamptz NOT NULL DEFAULT now(),
  notes text DEFAULT ''
);
GRANT SELECT, INSERT ON public.budget_allocations TO authenticated;
GRANT ALL ON public.budget_allocations TO service_role;
ALTER TABLE public.budget_allocations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.budget_commitments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_line_id uuid REFERENCES public.budget_lines(id) ON DELETE CASCADE NOT NULL,
  financial_request_id uuid REFERENCES public.financial_requests(id) ON DELETE SET NULL,
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  committed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.budget_commitments TO authenticated;
GRANT ALL ON public.budget_commitments TO service_role;
ALTER TABLE public.budget_commitments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.budget_reallocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  from_budget_line_id uuid REFERENCES public.budget_lines(id) ON DELETE SET NULL NOT NULL,
  to_budget_line_id uuid REFERENCES public.budget_lines(id) ON DELETE SET NULL NOT NULL,
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  donor_approval_reference text DEFAULT '',
  status text NOT NULL DEFAULT 'Draft',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.budget_reallocations TO authenticated;
GRANT ALL ON public.budget_reallocations TO service_role;
ALTER TABLE public.budget_reallocations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.expense_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  claimant_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  purpose text NOT NULL DEFAULT '',
  total_amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  status text NOT NULL DEFAULT 'Draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.expense_claims TO authenticated;
GRANT ALL ON public.expense_claims TO service_role;
ALTER TABLE public.expense_claims ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.expense_claim_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_claim_id uuid REFERENCES public.expense_claims(id) ON DELETE CASCADE NOT NULL,
  date date,
  description text NOT NULL DEFAULT '',
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  receipt_attached boolean NOT NULL DEFAULT false,
  exception_approved boolean NOT NULL DEFAULT false,
  exception_reason text DEFAULT ''
);
GRANT SELECT, INSERT, UPDATE ON public.expense_claim_items TO authenticated;
GRANT ALL ON public.expense_claim_items TO service_role;
ALTER TABLE public.expense_claim_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.cash_advances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  recipient_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  amount_issued numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  issue_date date NOT NULL,
  retirement_deadline date NOT NULL,
  outstanding_balance numeric(14,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Issued',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.cash_advances TO authenticated;
GRANT ALL ON public.cash_advances TO service_role;
ALTER TABLE public.cash_advances ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.cash_advance_retirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cash_advance_id uuid REFERENCES public.cash_advances(id) ON DELETE CASCADE NOT NULL,
  supported_expenses numeric(14,2) NOT NULL DEFAULT 0,
  cash_returned numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  retired_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  retired_at timestamptz NOT NULL DEFAULT now(),
  notes text DEFAULT ''
);
GRANT SELECT, INSERT ON public.cash_advance_retirements TO authenticated;
GRANT ALL ON public.cash_advance_retirements TO service_role;
ALTER TABLE public.cash_advance_retirements ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.payment_vouchers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  source_financial_request_id uuid REFERENCES public.financial_requests(id) ON DELETE SET NULL,
  source_expense_claim_id uuid REFERENCES public.expense_claims(id) ON DELETE SET NULL,
  source_cash_advance_id uuid REFERENCES public.cash_advances(id) ON DELETE SET NULL,
  payee text NOT NULL DEFAULT '',
  bank_or_mobile_ref text DEFAULT '',
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  tax_treatment text DEFAULT '',
  account_code text DEFAULT '',
  grant_id uuid,
  status text NOT NULL DEFAULT 'Draft',
  prepared_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  released_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  released_at timestamptz,
  payment_reference text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.payment_vouchers TO authenticated;
GRANT ALL ON public.payment_vouchers TO service_role;
ALTER TABLE public.payment_vouchers ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_vouchers_status ON public.payment_vouchers (status);

CREATE TABLE public.payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_id uuid REFERENCES public.payment_vouchers(id) ON DELETE CASCADE NOT NULL,
  transaction_date date NOT NULL,
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  status text NOT NULL DEFAULT 'Released',
  confirmed_at timestamptz,
  failed_at timestamptz,
  reversed_at timestamptz,
  notes text DEFAULT ''
);
GRANT SELECT, INSERT, UPDATE ON public.payment_transactions TO authenticated;
GRANT ALL ON public.payment_transactions TO service_role;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.payment_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_id uuid REFERENCES public.payment_vouchers(id) ON DELETE CASCADE NOT NULL,
  evidence_type text NOT NULL DEFAULT '',
  storage_path text NOT NULL,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.payment_evidence TO authenticated;
GRANT ALL ON public.payment_evidence TO service_role;
ALTER TABLE public.payment_evidence ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.bank_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id uuid REFERENCES public.entities(id) ON DELETE CASCADE NOT NULL,
  account_name text NOT NULL,
  bank_name text NOT NULL,
  account_number_masked text NOT NULL DEFAULT '',
  account_number_full_encrypted text DEFAULT '',
  currency text NOT NULL DEFAULT 'MWK',
  account_type text NOT NULL DEFAULT 'Bank',
  status text NOT NULL DEFAULT 'Active',
  auditor_confirmation_contact text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.bank_accounts TO authenticated;
GRANT ALL ON public.bank_accounts TO service_role;
ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.bank_signatories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_account_id uuid REFERENCES public.bank_accounts(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'Signatory',
  board_approved boolean NOT NULL DEFAULT false,
  board_approval_reference text DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.bank_signatories TO authenticated;
GRANT ALL ON public.bank_signatories TO service_role;
ALTER TABLE public.bank_signatories ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.bank_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_account_id uuid REFERENCES public.bank_accounts(id) ON DELETE CASCADE NOT NULL,
  transaction_date date NOT NULL,
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  direction text NOT NULL DEFAULT 'Debit',
  reference text DEFAULT '',
  matched boolean NOT NULL DEFAULT false,
  reconciled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.bank_transactions TO authenticated;
GRANT ALL ON public.bank_transactions TO service_role;
ALTER TABLE public.bank_transactions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.bank_reconciliations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  bank_account_id uuid REFERENCES public.bank_accounts(id) ON DELETE CASCADE NOT NULL,
  period_month int NOT NULL,
  period_year int NOT NULL,
  statement_balance numeric(14,2) NOT NULL DEFAULT 0,
  deposits_in_transit numeric(14,2) NOT NULL DEFAULT 0,
  outstanding_payments numeric(14,2) NOT NULL DEFAULT 0,
  adjustments numeric(14,2) NOT NULL DEFAULT 0,
  ledger_balance numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  statement_storage_path text,
  prepared_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (bank_account_id, period_month, period_year)
);
GRANT SELECT, INSERT, UPDATE ON public.bank_reconciliations TO authenticated;
GRANT ALL ON public.bank_reconciliations TO service_role;
ALTER TABLE public.bank_reconciliations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.foreign_currency_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  currency_pair text NOT NULL,
  rate_date date NOT NULL,
  rate numeric(12,6) NOT NULL DEFAULT 0,
  rate_source text NOT NULL DEFAULT '',
  rate_direction text NOT NULL DEFAULT 'Direct',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.foreign_currency_rates TO authenticated;
GRANT ALL ON public.foreign_currency_rates TO service_role;
ALTER TABLE public.foreign_currency_rates ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  purpose text NOT NULL DEFAULT '',
  currency text NOT NULL DEFAULT 'MWK',
  period text NOT NULL DEFAULT '',
  grant_id uuid,
  status text NOT NULL DEFAULT 'Draft',
  prepared_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  posted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  posted_at timestamptz,
  unusual_flag text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.journal_entries TO authenticated;
GRANT ALL ON public.journal_entries TO service_role;
ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.journal_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  journal_entry_id uuid REFERENCES public.journal_entries(id) ON DELETE CASCADE NOT NULL,
  account_code text NOT NULL DEFAULT '',
  debit numeric(14,2) NOT NULL DEFAULT 0,
  credit numeric(14,2) NOT NULL DEFAULT 0,
  description text DEFAULT ''
);
GRANT SELECT, INSERT ON public.journal_lines TO authenticated;
GRANT ALL ON public.journal_lines TO service_role;
ALTER TABLE public.journal_lines ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.accounting_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id uuid REFERENCES public.entities(id) ON DELETE CASCADE NOT NULL,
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
GRANT SELECT, INSERT, UPDATE ON public.accounting_periods TO authenticated;
GRANT ALL ON public.accounting_periods TO service_role;
ALTER TABLE public.accounting_periods ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.financial_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  schedule_type text NOT NULL DEFAULT 'payables',
  period text NOT NULL DEFAULT '',
  opening_balance numeric(14,2) NOT NULL DEFAULT 0,
  additions numeric(14,2) NOT NULL DEFAULT 0,
  settlements numeric(14,2) NOT NULL DEFAULT 0,
  closing_balance numeric(14,2) NOT NULL DEFAULT 0,
  ledger_balance numeric(14,2),
  currency text NOT NULL DEFAULT 'MWK',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.financial_schedules TO authenticated;
GRANT ALL ON public.financial_schedules TO service_role;
ALTER TABLE public.financial_schedules ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.monthly_close_checklists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id uuid REFERENCES public.entities(id) ON DELETE CASCADE NOT NULL,
  period_month int NOT NULL,
  period_year int NOT NULL,
  item text NOT NULL,
  owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  due_date date,
  status text NOT NULL DEFAULT 'Open',
  evidence_storage_path text,
  reviewer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (entity_id, period_month, period_year, item)
);
GRANT SELECT, INSERT, UPDATE ON public.monthly_close_checklists TO authenticated;
GRANT ALL ON public.monthly_close_checklists TO service_role;
ALTER TABLE public.monthly_close_checklists ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.trial_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id uuid REFERENCES public.entities(id) ON DELETE CASCADE NOT NULL,
  period_year int NOT NULL,
  version text NOT NULL DEFAULT 'Original',
  account_code text NOT NULL DEFAULT '',
  statement_line text NOT NULL DEFAULT '',
  debit numeric(14,2) NOT NULL DEFAULT 0,
  credit numeric(14,2) NOT NULL DEFAULT 0,
  locked boolean NOT NULL DEFAULT false,
  locked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.trial_balances TO authenticated;
GRANT ALL ON public.trial_balances TO service_role;
ALTER TABLE public.trial_balances ENABLE ROW LEVEL SECURITY;

-- triggers for updated_at
CREATE TRIGGER trg_finreq_touch BEFORE UPDATE ON public.financial_requests
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_budgetlines_touch BEFORE UPDATE ON public.budget_lines
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_realloc_touch BEFORE UPDATE ON public.budget_reallocations
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_expclaim_touch BEFORE UPDATE ON public.expense_claims
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_cashadv_touch BEFORE UPDATE ON public.cash_advances
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_voucher_touch BEFORE UPDATE ON public.payment_vouchers
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_bankacct_touch BEFORE UPDATE ON public.bank_accounts
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_bankrec_touch BEFORE UPDATE ON public.bank_reconciliations
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_journal_touch BEFORE UPDATE ON public.journal_entries
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_acctperiod_touch BEFORE UPDATE ON public.accounting_periods
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- RLS policies (role-scoped)
-- financial_requests: creator reads own; finance roles read all; exec reads all; auditor reads all
CREATE POLICY "creator reads own finreq" ON public.financial_requests
  FOR SELECT TO authenticated USING (requester_id = auth.uid());
CREATE POLICY "finance read finreq" ON public.financial_requests
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "users insert finreq" ON public.financial_requests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = requester_id OR public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "finance manage finreq" ON public.financial_requests
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

-- items/schedules/close/trial-balance: read by finance+exec+auditor+admin; insert by finance+admin
CREATE POLICY "finreqitems via parent" ON public.financial_request_items
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.financial_requests fr WHERE fr.id = financial_request_id AND (
      fr.requester_id = auth.uid() OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
      public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
      public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
    ))
  );
CREATE POLICY "finance insert finreqitems" ON public.financial_request_items
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'system_admin'));

-- budget_lines: read by authenticated; manage by finance+admin
CREATE POLICY "authenticated read budgetlines" ON public.budget_lines
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "finance manage budgetlines" ON public.budget_lines
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'system_admin')
  );

-- budget_allocations / budget_commitments: read+insert by finance+admin
CREATE POLICY "finance read allocations" ON public.budget_allocations
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "finance insert allocations" ON public.budget_allocations
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin'));

CREATE POLICY "finance read commitments" ON public.budget_commitments
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "finance insert commitments" ON public.budget_commitments
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'system_admin'));

-- budget_reallocations: read+insert+update by finance+admin
CREATE POLICY "finance manage realloc" ON public.budget_reallocations
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'system_admin')
  );

-- expense_claims: claimant reads own; finance reads all
CREATE POLICY "claimant reads own claim" ON public.expense_claims
  FOR SELECT TO authenticated USING (claimant_id = auth.uid());
CREATE POLICY "finance read claims" ON public.expense_claims
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "users insert claims" ON public.expense_claims
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = claimant_id);
CREATE POLICY "finance manage claims" ON public.expense_claims
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "claimant reads own claim items" ON public.expense_claim_items
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.expense_claims ec WHERE ec.id = expense_claim_id AND ec.claimant_id = auth.uid())
  );
CREATE POLICY "finance read claim items" ON public.expense_claim_items
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "claimant insert claim items" ON public.expense_claim_items
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.expense_claims ec WHERE ec.id = expense_claim_id AND ec.claimant_id = auth.uid())
  );

-- cash_advances: recipient reads own; finance reads all
CREATE POLICY "recipient reads own advance" ON public.cash_advances
  FOR SELECT TO authenticated USING (recipient_id = auth.uid());
CREATE POLICY "finance read advances" ON public.cash_advances
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "finance manage advances" ON public.cash_advances
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "advance owner reads retirement" ON public.cash_advance_retirements
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.cash_advances ca WHERE ca.id = cash_advance_id AND ca.recipient_id = auth.uid())
  );
CREATE POLICY "finance read retirements" ON public.cash_advance_retirements
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "finance insert retirements" ON public.cash_advance_retirements
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'system_admin'));

-- payment_vouchers: finance read all; insert by finance staff; update by finance mgmt/admin/exec
CREATE POLICY "finance read vouchers" ON public.payment_vouchers
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "staff insert vouchers" ON public.payment_vouchers
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "finance manage vouchers" ON public.payment_vouchers
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

-- payment_transactions / payment_evidence: finance only
CREATE POLICY "finance read paytx" ON public.payment_transactions
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "finance manage paytx" ON public.payment_transactions
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "finance read evidence" ON public.payment_evidence
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "finance insert evidence" ON public.payment_evidence
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'system_admin'));

-- bank_accounts: finance+exec+admin+auditor read; finance+admin manage
CREATE POLICY "finance read bank accts" ON public.bank_accounts
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "finance manage bank accts" ON public.bank_accounts
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "finance read signatories" ON public.bank_signatories
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "admin manage signatories" ON public.bank_signatories
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'admin_finance'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'admin_finance'));

CREATE POLICY "finance read bank tx" ON public.bank_transactions
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "finance manage bank tx" ON public.bank_transactions
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "finance read bank rec" ON public.bank_reconciliations
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "finance manage bank rec" ON public.bank_reconciliations
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

-- foreign_currency_rates: read authenticated; insert finance+admin
CREATE POLICY "authenticated read fx rates" ON public.foreign_currency_rates
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "finance insert fx rates" ON public.foreign_currency_rates
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'system_admin'));

-- journal_entries: finance read all; staff insert; mgmt/admin approve; admin/exec post
CREATE POLICY "finance read journals" ON public.journal_entries
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "staff insert journals" ON public.journal_entries
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "finance manage journals" ON public.journal_entries
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "finance read jlines" ON public.journal_lines
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "finance insert jlines" ON public.journal_lines
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin'));

-- accounting_periods: finance read; admin/finance manage
CREATE POLICY "finance read periods" ON public.accounting_periods
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "finance manage periods" ON public.accounting_periods
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

-- schedules, close checklists, trial balances: finance read; finance+admin manage
CREATE POLICY "finance read schedules" ON public.financial_schedules
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "finance manage schedules" ON public.financial_schedules
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (true);

CREATE POLICY "finance read close" ON public.monthly_close_checklists
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "finance manage close" ON public.monthly_close_checklists
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "finance read tb" ON public.trial_balances
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "finance manage tb" ON public.trial_balances
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (true);
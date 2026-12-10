-- Finance Workspace expansion: organisational budgets, budget tracking,
-- expenditure management, payment management, income management, financial
-- reconciliation, financial reporting and financial period management.
-- All new tables live in the public schema with grants + RLS, following the
-- established EMIS pattern (emis_staff / emis_departments / emis_has_permission)
-- and the HR workspace expansion. Existing requisitions, invoices, finance
-- approvals and Executive reporting are preserved and linked — no duplicate
-- accounting system is introduced. Only additive.

-- ===========================================================================
-- 1. ORGANISATIONAL BUDGET MANAGEMENT
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.emis_budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fiscal_year text NOT NULL,
  title text NOT NULL DEFAULT '',
  department_code text,
  project_code text,
  category text NOT NULL DEFAULT '',
  approved_limit numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','approved','revised','closed')),
  approved_by_staff_id text REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  approved_at timestamptz,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emis_budgets_year_idx ON public.emis_budgets(fiscal_year);
CREATE INDEX IF NOT EXISTS emis_budgets_dept_idx ON public.emis_budgets(department_code);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_budgets TO authenticated;
GRANT ALL ON public.emis_budgets TO service_role;
ALTER TABLE public.emis_budgets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Finance read budgets" ON public.emis_budgets
  FOR SELECT TO authenticated
  USING (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('finance.view')
    OR public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('executive.view'));
CREATE POLICY "Finance manage budgets" ON public.emis_budgets
  FOR ALL TO authenticated
  USING (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('system.super_admin.access'));

-- Budget revisions preserve the prior approved limit.
CREATE TABLE IF NOT EXISTS public.emis_budget_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id uuid NOT NULL REFERENCES public.emis_budgets(id) ON DELETE CASCADE,
  previous_limit numeric(14,2) NOT NULL DEFAULT 0,
  new_limit numeric(14,2) NOT NULL DEFAULT 0,
  reason text NOT NULL DEFAULT '',
  revised_by_staff_id text REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  revised_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emis_budget_revisions_budget_idx ON public.emis_budget_revisions(budget_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_budget_revisions TO authenticated;
GRANT ALL ON public.emis_budget_revisions TO service_role;
ALTER TABLE public.emis_budget_revisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Finance read budget revisions" ON public.emis_budget_revisions
  FOR SELECT TO authenticated
  USING (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('finance.view')
    OR public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('executive.view'));
CREATE POLICY "Finance manage budget revisions" ON public.emis_budget_revisions
  FOR ALL TO authenticated
  USING (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('system.super_admin.access'));

-- ===========================================================================
-- 2. EXPENDITURE MANAGEMENT
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.emis_expenditures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_ref text NOT NULL,
  transaction_date date NOT NULL DEFAULT CURRENT_DATE,
  department_code text,
  project_code text,
  expense_category text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  payment_method text NOT NULL DEFAULT '',
  payment_reference text NOT NULL DEFAULT '',
  responsible_staff_id text REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  supporting_documents jsonb NOT NULL DEFAULT '[]'::jsonb,
  linked_requisition_id uuid,
  status text NOT NULL DEFAULT 'recorded'
    CHECK (status IN ('recorded','pending','reversed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emis_expenditures_date_idx ON public.emis_expenditures(transaction_date);
CREATE INDEX IF NOT EXISTS emis_expenditures_dept_idx ON public.emis_expenditures(department_code);
CREATE INDEX IF NOT EXISTS emis_expenditures_project_idx ON public.emis_expenditures(project_code);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_expenditures TO authenticated;
GRANT ALL ON public.emis_expenditures TO service_role;
ALTER TABLE public.emis_expenditures ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Finance read expenditures" ON public.emis_expenditures
  FOR SELECT TO authenticated
  USING (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('finance.view')
    OR public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('executive.view')
    OR responsible_staff_id = public.emis_current_staff_id());
CREATE POLICY "Finance manage expenditures" ON public.emis_expenditures
  FOR ALL TO authenticated
  USING (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('system.super_admin.access'));

-- ===========================================================================
-- 3. PAYMENT MANAGEMENT (links to existing requisitions/invoices)
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.emis_finance_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_ref text NOT NULL,
  requisition_id uuid,
  voucher_ref text NOT NULL DEFAULT '',
  payee text NOT NULL DEFAULT '',
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  payment_method text NOT NULL DEFAULT '',
  payment_reference text NOT NULL DEFAULT '',
  payment_date date,
  confirmed_at timestamptz,
  confirmed_by_staff_id text REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  receipt_storage_path text,
  receipt_name text,
  status text NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested','voucher_prepared','processed','confirmed','failed','reversed')),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emis_finance_payments_req_idx ON public.emis_finance_payments(requisition_id);
CREATE INDEX IF NOT EXISTS emis_finance_payments_status_idx ON public.emis_finance_payments(status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_finance_payments TO authenticated;
GRANT ALL ON public.emis_finance_payments TO service_role;
ALTER TABLE public.emis_finance_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Finance read payments" ON public.emis_finance_payments
  FOR SELECT TO authenticated
  USING (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('finance.view')
    OR public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('executive.view'));
CREATE POLICY "Finance manage payments" ON public.emis_finance_payments
  FOR ALL TO authenticated
  USING (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('system.super_admin.access'));

-- ===========================================================================
-- 4. INCOME MANAGEMENT
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.emis_income_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  income_ref text NOT NULL,
  income_source text NOT NULL DEFAULT '',
  funding_organisation text NOT NULL DEFAULT '',
  amount_received numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  date_received date NOT NULL DEFAULT CURRENT_DATE,
  project_code text,
  funding_period text NOT NULL DEFAULT '',
  supporting_documents jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emis_income_date_idx ON public.emis_income_records(date_received);
CREATE INDEX IF NOT EXISTS emis_income_project_idx ON public.emis_income_records(project_code);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_income_records TO authenticated;
GRANT ALL ON public.emis_income_records TO service_role;
ALTER TABLE public.emis_income_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Finance read income" ON public.emis_income_records
  FOR SELECT TO authenticated
  USING (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('finance.view')
    OR public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('executive.view'));
CREATE POLICY "Finance manage income" ON public.emis_income_records
  FOR ALL TO authenticated
  USING (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('system.super_admin.access'));

-- ===========================================================================
-- 5. FINANCIAL RECONCILIATION
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.emis_reconciliations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reconciliation_ref text NOT NULL,
  period_label text NOT NULL DEFAULT '',
  account_label text NOT NULL DEFAULT '',
  statement_balance numeric(14,2) NOT NULL DEFAULT 0,
  recorded_balance numeric(14,2) NOT NULL DEFAULT 0,
  deposits_in_transit numeric(14,2) NOT NULL DEFAULT 0,
  outstanding_payments numeric(14,2) NOT NULL DEFAULT 0,
  adjustments numeric(14,2) NOT NULL DEFAULT 0,
  difference numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  statement_storage_path text,
  statement_name text,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','in_review','reconciled','variance')),
  prepared_by_staff_id text REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  reviewed_by_staff_id text REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emis_reconciliations_period_idx ON public.emis_reconciliations(period_label);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_reconciliations TO authenticated;
GRANT ALL ON public.emis_reconciliations TO service_role;
ALTER TABLE public.emis_reconciliations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Finance read reconciliations" ON public.emis_reconciliations
  FOR SELECT TO authenticated
  USING (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('finance.view')
    OR public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('executive.view'));
CREATE POLICY "Finance manage reconciliations" ON public.emis_reconciliations
  FOR ALL TO authenticated
  USING (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('system.super_admin.access'));

-- ===========================================================================
-- 6. FINANCIAL PERIOD MANAGEMENT
-- ===========================================================================
CREATE TABLE IF NOT EXISTS public.emis_financial_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_label text NOT NULL,
  period_type text NOT NULL DEFAULT 'monthly'
    CHECK (period_type IN ('monthly','quarterly','annual')),
  period_year integer NOT NULL,
  period_index integer NOT NULL DEFAULT 1,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open','locked','closed')),
  locked_by_staff_id text REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL,
  locked_at timestamptz,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (period_type, period_year, period_index)
);
CREATE INDEX IF NOT EXISTS emis_financial_periods_year_idx ON public.emis_financial_periods(period_year);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_financial_periods TO authenticated;
GRANT ALL ON public.emis_financial_periods TO service_role;
ALTER TABLE public.emis_financial_periods ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Finance read periods" ON public.emis_financial_periods
  FOR SELECT TO authenticated
  USING (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('finance.view')
    OR public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('executive.view'));
CREATE POLICY "Finance manage periods" ON public.emis_financial_periods
  FOR ALL TO authenticated
  USING (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('finance.manage')
    OR public.emis_has_permission('system.super_admin.access'));

-- ===========================================================================
-- Shared updated_at trigger for all new tables
-- ===========================================================================
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'emis_budgets','emis_budget_revisions','emis_expenditures',
    'emis_finance_payments','emis_income_records','emis_reconciliations',
    'emis_financial_periods'
  ]
  LOOP
    EXECUTE format(
      'DROP TRIGGER IF EXISTS %I ON public.%I; CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.emis_touch_updated_at();',
      t || '_touch_updated', t, t || '_touch_updated', t
    );
  END LOOP;
END $$;
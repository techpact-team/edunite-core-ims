-- Edunite2Serve IMS — Chunk 05: Procurement tables (corrected)

CREATE TABLE public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  name text NOT NULL,
  contact_person text DEFAULT '',
  email text DEFAULT '',
  phone text DEFAULT '',
  address text DEFAULT '',
  tax_id text DEFAULT '',
  status text NOT NULL DEFAULT 'Pending',
  verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.suppliers TO authenticated;
GRANT ALL ON public.suppliers TO service_role;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_suppliers_status ON public.suppliers (status);
CREATE INDEX idx_suppliers_entity ON public.suppliers (entity_id);

CREATE TABLE public.supplier_bank_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE CASCADE NOT NULL,
  account_name text NOT NULL DEFAULT '',
  bank_name text NOT NULL DEFAULT '',
  account_number_encrypted text NOT NULL DEFAULT '',
  account_number_masked text NOT NULL DEFAULT '',
  currency text NOT NULL DEFAULT 'MWK',
  verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at timestamptz,
  matches_staff_account boolean NOT NULL DEFAULT false,
  matches_other_supplier boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.supplier_bank_accounts TO authenticated;
GRANT ALL ON public.supplier_bank_accounts TO service_role;
ALTER TABLE public.supplier_bank_accounts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.purchase_requisitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  title text NOT NULL DEFAULT '',
  specification text NOT NULL DEFAULT '',
  estimated_total numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  budget_line_id uuid,
  procurement_method text NOT NULL DEFAULT 'one_quote',
  requester_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  status text NOT NULL DEFAULT 'Draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.purchase_requisitions TO authenticated;
GRANT ALL ON public.purchase_requisitions TO service_role;
ALTER TABLE public.purchase_requisitions ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_pr_status ON public.purchase_requisitions (status);

CREATE TABLE public.purchase_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  entity_id uuid REFERENCES public.entities(id) ON DELETE SET NULL,
  requisition_id uuid REFERENCES public.purchase_requisitions(id) ON DELETE SET NULL,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  total_amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  status text NOT NULL DEFAULT 'Draft',
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.purchase_orders TO authenticated;
GRANT ALL ON public.purchase_orders TO service_role;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.supplier_quotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requisition_id uuid REFERENCES public.purchase_requisitions(id) ON DELETE CASCADE NOT NULL,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  compliant boolean NOT NULL DEFAULT true,
  storage_path text DEFAULT '',
  submitted_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.supplier_quotations TO authenticated;
GRANT ALL ON public.supplier_quotations TO service_role;
ALTER TABLE public.supplier_quotations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.quotation_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requisition_id uuid REFERENCES public.purchase_requisitions(id) ON DELETE CASCADE NOT NULL,
  selected_supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  scoring_criteria text NOT NULL DEFAULT '',
  scores text NOT NULL DEFAULT '',
  not_lowest_compliant boolean NOT NULL DEFAULT false,
  justification text DEFAULT '',
  evaluated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  evaluated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.quotation_evaluations TO authenticated;
GRANT ALL ON public.quotation_evaluations TO service_role;
ALTER TABLE public.quotation_evaluations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.procurement_conflict_declarations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requisition_id uuid REFERENCES public.purchase_requisitions(id) ON DELETE CASCADE NOT NULL,
  declarer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  has_conflict boolean NOT NULL DEFAULT false,
  details text DEFAULT '',
  declared_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.procurement_conflict_declarations TO authenticated;
GRANT ALL ON public.procurement_conflict_declarations TO service_role;
ALTER TABLE public.procurement_conflict_declarations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.single_source_justifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  requisition_id uuid REFERENCES public.purchase_requisitions(id) ON DELETE SET NULL,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  justification text NOT NULL DEFAULT '',
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Draft',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.single_source_justifications TO authenticated;
GRANT ALL ON public.single_source_justifications TO service_role;
ALTER TABLE public.single_source_justifications ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.goods_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  purchase_order_id uuid REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
  received_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  received_date date NOT NULL,
  quantity_received numeric(12,2) NOT NULL DEFAULT 0,
  quantity_accepted numeric(12,2) NOT NULL DEFAULT 0,
  quality_ok boolean NOT NULL DEFAULT false,
  partial boolean NOT NULL DEFAULT false,
  notes text DEFAULT '',
  status text NOT NULL DEFAULT 'Received',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.goods_receipts TO authenticated;
GRANT ALL ON public.goods_receipts TO service_role;
ALTER TABLE public.goods_receipts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.supplier_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  purchase_order_id uuid REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
  goods_receipt_id uuid REFERENCES public.goods_receipts(id) ON DELETE SET NULL,
  invoice_number text NOT NULL DEFAULT '',
  invoice_date date,
  amount numeric(14,2) NOT NULL DEFAULT 0,
  tax_amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'MWK',
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.supplier_invoices TO authenticated;
GRANT ALL ON public.supplier_invoices TO service_role;
ALTER TABLE public.supplier_invoices ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.invoice_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid REFERENCES public.supplier_invoices(id) ON DELETE CASCADE NOT NULL,
  price_match boolean NOT NULL DEFAULT false,
  quantity_match boolean NOT NULL DEFAULT false,
  tax_match boolean NOT NULL DEFAULT false,
  matched boolean NOT NULL DEFAULT false,
  mismatch_reason text DEFAULT '',
  mismatch_owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  matched_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  matched_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.invoice_matches TO authenticated;
GRANT ALL ON public.invoice_matches TO service_role;
ALTER TABLE public.invoice_matches ENABLE ROW LEVEL SECURITY;

-- triggers
CREATE TRIGGER trg_suppliers_touch BEFORE UPDATE ON public.suppliers
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_pr_touch BEFORE UPDATE ON public.purchase_requisitions
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_po_touch BEFORE UPDATE ON public.purchase_orders
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- RLS policies
CREATE POLICY "auth read suppliers" ON public.suppliers
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "procurement manage suppliers" ON public.suppliers
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "procurement verify suppliers" ON public.suppliers
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "finance read supplier banks" ON public.supplier_bank_accounts
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'procurement_officer') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "procurement insert supplier banks" ON public.supplier_bank_accounts
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "verify supplier banks" ON public.supplier_bank_accounts
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "requester reads own pr" ON public.purchase_requisitions
  FOR SELECT TO authenticated USING (requester_id = auth.uid());
CREATE POLICY "procurement read pr" ON public.purchase_requisitions
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "users insert pr" ON public.purchase_requisitions
  FOR INSERT TO authenticated WITH CHECK (requester_id = auth.uid() OR public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "procurement manage pr" ON public.purchase_requisitions
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read po" ON public.purchase_orders
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.purchase_requisitions pr WHERE pr.id = requisition_id AND (pr.requester_id = auth.uid() OR
      public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
      public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'management_finance') OR
      public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
    ))
  );
CREATE POLICY "procurement insert po" ON public.purchase_orders
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "procurement manage po" ON public.purchase_orders
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read quotations" ON public.supplier_quotations
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.purchase_requisitions pr WHERE pr.id = requisition_id AND (pr.requester_id = auth.uid() OR
      public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
      public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
    ))
  );
CREATE POLICY "procurement insert quotations" ON public.supplier_quotations
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'system_admin')
  );

CREATE POLICY "auth read evaluations" ON public.quotation_evaluations
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "procurement insert evaluations" ON public.quotation_evaluations
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "procurement update evaluations" ON public.quotation_evaluations
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read coi" ON public.procurement_conflict_declarations
  FOR SELECT TO authenticated USING (
    declarer_id = auth.uid() OR public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "auth insert coi" ON public.procurement_conflict_declarations
  FOR INSERT TO authenticated WITH CHECK (declarer_id = auth.uid());

CREATE POLICY "auth read ssj" ON public.single_source_justifications
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "procurement insert ssj" ON public.single_source_justifications
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "procurement manage ssj" ON public.single_source_justifications
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'executive_director') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read gr" ON public.goods_receipts
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "procurement insert gr" ON public.goods_receipts
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "procurement manage gr" ON public.goods_receipts
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read invoices" ON public.supplier_invoices
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "procurement insert invoices" ON public.supplier_invoices
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "finance manage invoices" ON public.supplier_invoices
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);

CREATE POLICY "auth read matches" ON public.invoice_matches
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'admin_finance') OR
    public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'management_finance') OR
    public.has_role(auth.uid(), 'system_admin') OR public.has_role(auth.uid(), 'auditor')
  );
CREATE POLICY "procurement insert matches" ON public.invoice_matches
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'procurement_officer') OR public.has_role(auth.uid(), 'staff_finance') OR public.has_role(auth.uid(), 'system_admin')
  );
CREATE POLICY "finance manage matches" ON public.invoice_matches
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'admin_finance') OR public.has_role(auth.uid(), 'staff_finance') OR
    public.has_role(auth.uid(), 'management_finance') OR public.has_role(auth.uid(), 'system_admin')
  ) WITH CHECK (true);
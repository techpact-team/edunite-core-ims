-- Procurement -> Finance linkage, no duplicate financial ledgers.
-- This migration requires IMS authorization hardening and existing Finance tables.
-- Apply only to a restored staging database after role and data reconciliation.
BEGIN;

ALTER TABLE public.ops_procurement_requests
  ADD COLUMN IF NOT EXISTS budget_id uuid REFERENCES public.emis_budgets(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS payment_id uuid REFERENCES public.emis_finance_payments(id) ON DELETE RESTRICT;
ALTER TABLE public.emis_finance_payments
  ADD COLUMN IF NOT EXISTS procurement_request_id uuid
  REFERENCES public.ops_procurement_requests(id) ON DELETE RESTRICT;
CREATE UNIQUE INDEX IF NOT EXISTS ims_finance_one_payment_per_procurement
  ON public.emis_finance_payments(procurement_request_id)
  WHERE procurement_request_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.finance_eligible_procurements()
RETURNS TABLE(id uuid, reference text, title text, department_code text,
  invoice_amount numeric, currency text)
LANGUAGE sql SECURITY DEFINER STABLE SET search_path=public,pg_temp AS $$
  SELECT o.id,o.reference,o.title,o.department_code,o.invoice_amount,o.currency
  FROM public.ops_procurement_requests o
  WHERE public.emis_finance_can_manage('emis_finance_payments')
    AND o.stage IN ('invoice_submitted','payment_processing')
    AND o.invoice_amount > 0
    AND NOT EXISTS (
      SELECT 1 FROM public.emis_finance_payments p
      WHERE p.procurement_request_id=o.id
    )
  ORDER BY o.created_at DESC;
$$;
REVOKE ALL ON FUNCTION public.finance_eligible_procurements() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.finance_eligible_procurements() TO authenticated,service_role;

CREATE UNIQUE INDEX IF NOT EXISTS ims_procurement_one_payment_per_request
  ON public.ops_procurement_requests(payment_id) WHERE payment_id IS NOT NULL;

-- Minimal, read-only pickers; Procurement Officers must never receive blanket
-- Finance table access just to choose an approved budget or confirmed payment.
CREATE OR REPLACE FUNCTION public.ops_approved_budget_choices()
RETURNS TABLE(
  id uuid, title text, fiscal_year text, department_code text,
  approved_limit numeric, currency text
)
LANGUAGE sql SECURITY DEFINER STABLE
SET search_path=public,pg_temp AS $$
  SELECT b.id,b.title,b.fiscal_year,b.department_code,b.approved_limit,b.currency
  FROM public.emis_budgets b
  WHERE public.ops_can_manage_procurement()
    AND b.status IN ('approved','revised')
    AND b.approved_limit > 0
  ORDER BY b.fiscal_year DESC,b.title;
$$;
CREATE OR REPLACE FUNCTION public.ops_confirmed_payment_choices()
RETURNS TABLE(
  id uuid, payment_ref text, payment_reference text,
  amount numeric, currency text, payment_date date
)
LANGUAGE sql SECURITY DEFINER STABLE
SET search_path=public,pg_temp AS $$
  SELECT p.id,p.payment_ref,p.payment_reference,p.amount,p.currency,p.payment_date
  FROM public.emis_finance_payments p
  JOIN public.ops_procurement_requests o
    ON o.id=p.procurement_request_id
  WHERE public.ops_can_manage_procurement()
    AND o.stage='payment_processing'
    AND p.status='confirmed'
    AND nullif(btrim(p.payment_reference),'') IS NOT NULL
    AND o.currency=p.currency
    AND p.amount>=coalesce(o.invoice_amount,0)
    AND o.payment_id IS NULL
  ORDER BY p.payment_date DESC NULLS LAST,p.payment_ref;
$$;
REVOKE ALL ON FUNCTION public.ops_approved_budget_choices() FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.ops_confirmed_payment_choices() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ops_approved_budget_choices() TO authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.ops_confirmed_payment_choices() TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.ops_validate_procurement_finance()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path=public,pg_temp AS $$
DECLARE b public.emis_budgets%ROWTYPE; p public.emis_finance_payments%ROWTYPE;
BEGIN
  IF auth.role()='service_role' THEN RETURN NEW; END IF;
  IF NEW.stage IS NOT DISTINCT FROM OLD.stage THEN
    IF NEW.budget_id IS DISTINCT FROM OLD.budget_id OR
       NEW.payment_id IS DISTINCT FROM OLD.payment_id THEN
      RAISE EXCEPTION 'Finance links can only be set during the corresponding stage transition';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.stage='approval' THEN
    IF NEW.budget_id IS NULL THEN
      RAISE EXCEPTION 'Select an approved Finance budget before confirming procurement budget';
    END IF;
    SELECT * INTO b FROM public.emis_budgets WHERE id=NEW.budget_id;
    IF NOT FOUND OR b.status NOT IN ('approved','revised') THEN
      RAISE EXCEPTION 'The selected Finance budget is not approved';
    END IF;
    IF b.currency IS DISTINCT FROM NEW.currency OR
      (b.department_code IS NOT NULL AND b.department_code IS DISTINCT FROM NEW.department_code) OR
      coalesce(NEW.budget_confirmed_amount,0)<=0 OR
      NEW.budget_confirmed_amount>b.approved_limit OR
      NEW.estimated_cost>NEW.budget_confirmed_amount THEN
      RAISE EXCEPTION 'Procurement budget amount, department and currency must match an approved Finance allocation';
    END IF;
    NEW.budget_reference:=b.id::text;
  ELSIF NEW.stage='paid' THEN
    IF NEW.payment_id IS NULL THEN
      RAISE EXCEPTION 'Select a confirmed Finance payment before closing procurement';
    END IF;
    SELECT * INTO p FROM public.emis_finance_payments WHERE id=NEW.payment_id;
    IF NOT FOUND OR p.status <> 'confirmed' THEN
      RAISE EXCEPTION 'A confirmed Finance payment is required before marking procurement paid';
    END IF;
    IF p.procurement_request_id IS DISTINCT FROM NEW.id OR
      p.currency IS DISTINCT FROM NEW.currency OR
      nullif(btrim(p.payment_reference),'') IS NULL OR
      coalesce(NEW.invoice_amount,0)<=0 OR p.amount<NEW.invoice_amount THEN
      RAISE EXCEPTION 'Confirmed payment must cover the invoice amount in the matching currency';
    END IF;
    NEW.payment_reference:=p.payment_reference;
    NEW.payment_date:=coalesce(p.payment_date,current_date);
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS zz_ims_validate_procurement_finance ON public.ops_procurement_requests;
CREATE TRIGGER zz_ims_validate_procurement_finance
  BEFORE UPDATE ON public.ops_procurement_requests FOR EACH ROW
  EXECUTE FUNCTION public.ops_validate_procurement_finance();

COMMIT;

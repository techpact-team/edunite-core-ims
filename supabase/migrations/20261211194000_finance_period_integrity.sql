-- Finance reporting-period integrity (staging first).
-- Prevent recording backdated transactions in locked/closed periods and
-- preserve an append-only audit of period status changes.
BEGIN;

CREATE TABLE IF NOT EXISTS public.emis_financial_period_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_id uuid NOT NULL REFERENCES public.emis_financial_periods(id) ON DELETE RESTRICT,
  from_status text NOT NULL,
  to_status text NOT NULL,
  changed_by_staff_id text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.emis_financial_period_events ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.emis_financial_period_events TO authenticated;
GRANT ALL ON public.emis_financial_period_events TO service_role;
CREATE POLICY ims_financial_period_events_read
  ON public.emis_financial_period_events FOR SELECT TO authenticated
  USING (public.emis_finance_can_read());

CREATE OR REPLACE FUNCTION public.emis_guard_financial_period()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
  IF NOT (
    (OLD.status='open' AND NEW.status='locked') OR
    (OLD.status='locked' AND NEW.status IN ('open','closed'))
  ) THEN
    RAISE EXCEPTION 'Financial period status must follow open -> locked -> closed';
  END IF;
  IF OLD.status='locked' AND NEW.status='open' AND
    (nullif(btrim(coalesce(NEW.notes,'')),'') IS NULL OR NEW.notes IS NOT DISTINCT FROM OLD.notes)
  THEN
    RAISE EXCEPTION 'Reopening a locked financial period requires a new documented reason';
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.emis_log_financial_period()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.emis_financial_period_events
      (period_id,from_status,to_status,changed_by_staff_id,notes)
    VALUES (NEW.id,OLD.status,NEW.status,public.emis_current_staff_id(),NEW.notes);
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS ims_financial_period_guard_trg ON public.emis_financial_periods;
CREATE TRIGGER ims_financial_period_guard_trg BEFORE UPDATE ON public.emis_financial_periods
FOR EACH ROW EXECUTE FUNCTION public.emis_guard_financial_period();
DROP TRIGGER IF EXISTS ims_financial_period_audit_trg ON public.emis_financial_periods;
CREATE TRIGGER ims_financial_period_audit_trg AFTER UPDATE ON public.emis_financial_periods
FOR EACH ROW EXECUTE FUNCTION public.emis_log_financial_period();

CREATE OR REPLACE FUNCTION public.emis_guard_locked_transaction_period()
RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE p_date date; old_date date;
BEGIN
  IF TG_TABLE_NAME='emis_expenditures' THEN
    p_date:=NEW.transaction_date;
    IF TG_OP='UPDATE' THEN old_date:=OLD.transaction_date; END IF;
  ELSIF TG_TABLE_NAME='emis_income_records' THEN
    p_date:=NEW.date_received;
    IF TG_OP='UPDATE' THEN old_date:=OLD.date_received; END IF;
  ELSIF TG_TABLE_NAME='emis_finance_payments' THEN
    IF NEW.status='confirmed' AND NEW.payment_date IS NULL THEN NEW.payment_date:=current_date; END IF;
    p_date:=NEW.payment_date;
    IF TG_OP='UPDATE' THEN old_date:=OLD.payment_date; END IF;
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.emis_financial_periods f
    WHERE f.status IN ('locked','closed')
    AND ((p_date IS NOT NULL AND p_date BETWEEN f.start_date AND f.end_date)
      OR (old_date IS NOT NULL AND old_date BETWEEN f.start_date AND f.end_date))
  ) THEN
    RAISE EXCEPTION 'This transaction belongs to a locked/closed reporting period';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS ims_expenditure_period_guard ON public.emis_expenditures;
CREATE TRIGGER ims_expenditure_period_guard BEFORE INSERT OR UPDATE ON public.emis_expenditures
FOR EACH ROW EXECUTE FUNCTION public.emis_guard_locked_transaction_period();
DROP TRIGGER IF EXISTS ims_income_period_guard ON public.emis_income_records;
CREATE TRIGGER ims_income_period_guard BEFORE INSERT OR UPDATE ON public.emis_income_records
FOR EACH ROW EXECUTE FUNCTION public.emis_guard_locked_transaction_period();
DROP TRIGGER IF EXISTS ims_payment_period_guard ON public.emis_finance_payments;
CREATE TRIGGER ims_payment_period_guard BEFORE INSERT OR UPDATE ON public.emis_finance_payments
FOR EACH ROW EXECUTE FUNCTION public.emis_guard_locked_transaction_period();
COMMIT;

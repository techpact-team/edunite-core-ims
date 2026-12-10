-- ===== Access helpers (SECURITY DEFINER avoids emis_staff RLS recursion) =====
CREATE OR REPLACE FUNCTION public.ops_is_staff()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.emis_staff_auth_bindings b
    JOIN public.emis_staff s ON s.staff_id::text = b.staff_id::text
    WHERE b.auth_user_id = auth.uid() AND b.is_active = true AND s.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.ops_is_manager()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.emis_staff_auth_bindings b
    JOIN public.emis_staff s ON s.staff_id::text = b.staff_id::text
    WHERE b.auth_user_id = auth.uid() AND b.is_active = true AND s.status = 'active'
      AND s.position ~* '(lead|manager|director|head|coordinator)'
  );
$$;

CREATE OR REPLACE FUNCTION public.ops_my_staff_id()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.staff_id::text FROM public.emis_staff_auth_bindings b
  JOIN public.emis_staff s ON s.staff_id::text = b.staff_id::text
  WHERE b.auth_user_id = auth.uid() AND b.is_active = true AND s.status = 'active'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.ops_my_name()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.full_name FROM public.emis_staff_auth_bindings b
  JOIN public.emis_staff s ON s.staff_id::text = b.staff_id::text
  WHERE b.auth_user_id = auth.uid() AND b.is_active = true
  LIMIT 1;
$$;

REVOKE EXECUTE ON FUNCTION public.ops_is_staff() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.ops_is_manager() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.ops_my_staff_id() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.ops_my_name() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ops_is_staff() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.ops_is_manager() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.ops_my_staff_id() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.ops_my_name() TO authenticated, service_role;

-- ===== Shared trigger helpers =====
CREATE OR REPLACE FUNCTION public.ops_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END;
$$;

-- Reference numbers are permanent once issued (TG_ARGV[0] = column name).
CREATE OR REPLACE FUNCTION public.ops_lock_reference()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  col text := TG_ARGV[0];
BEGIN
  IF to_jsonb(OLD) ->> col IS DISTINCT FROM to_jsonb(NEW) ->> col THEN
    RAISE EXCEPTION 'Reference numbers are permanent and cannot be changed (%)', col USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.ops_touch_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.ops_lock_reference() FROM PUBLIC, anon, authenticated;

-- ===== 1. Asset register =====
CREATE TABLE public.ops_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_tag text NOT NULL UNIQUE
    DEFAULT ('AST-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6))),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  category text NOT NULL,
  description text,
  purchase_date date,
  purchase_cost numeric(14,2) NOT NULL DEFAULT 0 CHECK (purchase_cost >= 0),
  currency text NOT NULL DEFAULT 'USD',
  condition text NOT NULL DEFAULT 'good' CHECK (condition IN ('new','good','fair','poor','defective')),
  location text,
  assigned_staff_id text,
  assigned_name text,
  department_code text,
  warranty_provider text,
  warranty_expiry date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','in_maintenance','disposed','lost')),
  disposal_date date,
  disposal_method text,
  disposal_value numeric(14,2) CHECK (disposal_value IS NULL OR disposal_value >= 0),
  finance_reference text,
  created_by uuid DEFAULT auth.uid(),
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ops_asset_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid NOT NULL REFERENCES public.ops_assets(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('allocation','transfer','maintenance','condition_check','disposal')),
  event_date date NOT NULL DEFAULT current_date,
  from_holder text,
  to_staff_id text,
  to_holder_name text,
  to_location text,
  condition text CHECK (condition IS NULL OR condition IN ('new','good','fair','poor','defective')),
  cost numeric(14,2) NOT NULL DEFAULT 0 CHECK (cost >= 0),
  details text,
  document jsonb NOT NULL DEFAULT '[]'::jsonb,
  recorded_by_name text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.ops_apply_asset_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_asset public.ops_assets%ROWTYPE;
BEGIN
  SELECT * INTO v_asset FROM public.ops_assets WHERE id = NEW.asset_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Asset not found'; END IF;
  IF v_asset.status = 'disposed' THEN
    RAISE EXCEPTION 'A disposed asset cannot receive new records' USING ERRCODE = 'check_violation';
  END IF;
  NEW.from_holder := COALESCE(NEW.from_holder, v_asset.assigned_name);

  IF NEW.event_type IN ('allocation','transfer') THEN
    UPDATE public.ops_assets SET
      assigned_staff_id = NEW.to_staff_id,
      assigned_name = NEW.to_holder_name,
      location = COALESCE(NEW.to_location, location),
      condition = COALESCE(NEW.condition, condition)
    WHERE id = NEW.asset_id;
  ELSIF NEW.event_type = 'maintenance' THEN
    UPDATE public.ops_assets SET status = 'in_maintenance', condition = COALESCE(NEW.condition, condition)
    WHERE id = NEW.asset_id;
  ELSIF NEW.event_type = 'condition_check' THEN
    UPDATE public.ops_assets SET condition = COALESCE(NEW.condition, condition) WHERE id = NEW.asset_id;
  ELSIF NEW.event_type = 'disposal' THEN
    UPDATE public.ops_assets SET
      status = 'disposed',
      disposal_date = NEW.event_date,
      disposal_method = COALESCE(NEW.details, 'Disposed'),
      disposal_value = NULLIF(NEW.cost, 0),
      assigned_staff_id = NULL,
      assigned_name = NULL
    WHERE id = NEW.asset_id;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.ops_apply_asset_event() FROM PUBLIC, anon, authenticated;

-- ===== 2. Inventory =====
CREATE TABLE public.ops_inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_code text NOT NULL UNIQUE
    DEFAULT ('INV-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6))),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  category text NOT NULL CHECK (category IN ('office_supplies','equipment','consumables')),
  unit text NOT NULL DEFAULT 'pcs',
  location text,
  quantity_on_hand numeric NOT NULL DEFAULT 0 CHECK (quantity_on_hand >= 0),
  minimum_stock numeric NOT NULL DEFAULT 0 CHECK (minimum_stock >= 0),
  unit_cost numeric(14,2) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
  reorder_alert boolean NOT NULL DEFAULT false,
  reorder_alerted_at timestamptz,
  created_by uuid DEFAULT auth.uid(),
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ops_inventory_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.ops_inventory_items(id) ON DELETE CASCADE,
  movement_type text NOT NULL CHECK (movement_type IN ('received','issued','adjustment')),
  quantity numeric NOT NULL CHECK (quantity <> 0),
  balance_after numeric,
  movement_date date NOT NULL DEFAULT current_date,
  counterparty text,
  reference text,
  reason text,
  recipient_staff_id text,
  recorded_by_name text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (movement_type <> 'adjustment' OR (reason IS NOT NULL AND char_length(btrim(reason)) > 0)),
  CHECK (movement_type = 'adjustment' OR quantity > 0)
);

CREATE OR REPLACE FUNCTION public.ops_apply_inventory_movement()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_item public.ops_inventory_items%ROWTYPE;
  v_delta numeric;
BEGIN
  SELECT * INTO v_item FROM public.ops_inventory_items WHERE id = NEW.item_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Inventory item not found'; END IF;

  v_delta := CASE NEW.movement_type
    WHEN 'received' THEN abs(NEW.quantity)
    WHEN 'issued' THEN -abs(NEW.quantity)
    ELSE NEW.quantity
  END;

  IF v_item.quantity_on_hand + v_delta < 0 THEN
    RAISE EXCEPTION 'Insufficient stock: % on hand, % requested', v_item.quantity_on_hand, abs(NEW.quantity)
      USING ERRCODE = 'check_violation';
  END IF;

  NEW.balance_after := v_item.quantity_on_hand + v_delta;

  UPDATE public.ops_inventory_items SET
    quantity_on_hand = NEW.balance_after,
    reorder_alert = (minimum_stock > 0 AND NEW.balance_after <= minimum_stock),
    reorder_alerted_at = CASE
      WHEN minimum_stock > 0 AND NEW.balance_after <= minimum_stock AND NOT reorder_alert THEN now()
      ELSE reorder_alerted_at
    END
  WHERE id = NEW.item_id;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.ops_apply_inventory_movement() FROM PUBLIC, anon, authenticated;

-- ===== 3. Suppliers =====
CREATE TABLE public.ops_suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE
    DEFAULT ('SUP-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6))),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  contact_person text,
  email text,
  phone text,
  address text,
  services text NOT NULL DEFAULT '',
  registration_number text,
  registration_body text,
  tax_number text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','inactive','blacklisted')),
  performance_rating numeric CHECK (performance_rating IS NULL OR performance_rating BETWEEN 1 AND 5),
  performance_notes text,
  documents jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by uuid DEFAULT auth.uid(),
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ===== 4. Procurement workflow =====
CREATE TABLE public.ops_procurement_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE
    DEFAULT ('PRC-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6))),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 250),
  description text,
  department_code text,
  requested_by_staff_id text,
  requested_by_name text,
  estimated_cost numeric(14,2) NOT NULL CHECK (estimated_cost > 0),
  currency text NOT NULL DEFAULT 'USD',
  stage text NOT NULL DEFAULT 'departmental_request' CHECK (stage IN (
    'departmental_request','operations_review','budget_confirmation','approval','supplier_selection',
    'purchase_order','goods_received','invoice_submitted','payment_processing','paid','rejected')),
  operations_comment text,
  budget_reference text,
  budget_confirmed_amount numeric(14,2),
  approval_reference text,
  supplier_id uuid REFERENCES public.ops_suppliers(id) ON DELETE SET NULL,
  supplier_name text,
  purchase_order_no text,
  purchase_order_value numeric(14,2),
  goods_received_at timestamptz,
  goods_received_note text,
  invoice_number text,
  invoice_amount numeric(14,2),
  invoice_date date,
  payment_reference text,
  payment_date date,
  rejection_reason text,
  documents jsonb NOT NULL DEFAULT '[]'::jsonb,
  history jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by uuid DEFAULT auth.uid(),
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.ops_procurement_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  flow text[] := ARRAY['departmental_request','operations_review','budget_confirmation','approval',
    'supplier_selection','purchase_order','goods_received','invoice_submitted','payment_processing','paid'];
  v_from_idx int;
  v_to_idx int;
  v_actor text := COALESCE(public.ops_my_name(), 'Officer');
  v_supplier_name text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.stage <> 'departmental_request' THEN
      RAISE EXCEPTION 'New procurement requests must start at the departmental request stage';
    END IF;
    NEW.history := jsonb_build_array(jsonb_build_object('to', NEW.stage, 'at', now(), 'by', v_actor));
    RETURN NEW;
  END IF;

  -- Closed requests are read-only
  IF OLD.stage IN ('paid','rejected') AND (NEW.stage IS DISTINCT FROM OLD.stage) THEN
    RAISE EXCEPTION 'This request is closed and cannot change stage';
  END IF;

  IF NEW.stage = OLD.stage THEN
    RETURN NEW;
  END IF;

  IF NEW.stage = 'rejected' THEN
    IF NEW.rejection_reason IS NULL OR char_length(btrim(NEW.rejection_reason)) = 0 THEN
      RAISE EXCEPTION 'A rejection reason is required';
    END IF;
  ELSE
    v_from_idx := array_position(flow, OLD.stage);
    v_to_idx := array_position(flow, NEW.stage);
    IF v_from_idx IS NULL OR v_to_idx IS NULL OR v_to_idx <> v_from_idx + 1 THEN
      RAISE EXCEPTION 'Procurement must move one stage at a time (% to %)', OLD.stage, NEW.stage;
    END IF;

    -- Stage gates: evidence required before entering each stage
    IF NEW.stage = 'approval' THEN
      IF NEW.budget_confirmed_amount IS NULL OR NEW.budget_reference IS NULL THEN
        RAISE EXCEPTION 'Budget confirmation needs a confirmed amount and budget reference';
      END IF;
    ELSIF NEW.stage = 'supplier_selection' THEN
      IF NEW.approval_reference IS NULL THEN
        RAISE EXCEPTION 'Approval needs an approval reference';
      END IF;
    ELSIF NEW.stage = 'purchase_order' THEN
      IF NEW.supplier_id IS NULL THEN
        RAISE EXCEPTION 'Select a supplier before raising the purchase order';
      END IF;
      SELECT name INTO v_supplier_name FROM public.ops_suppliers WHERE id = NEW.supplier_id;
      NEW.supplier_name := COALESCE(v_supplier_name, NEW.supplier_name);
    ELSIF NEW.stage = 'goods_received' THEN
      IF NEW.purchase_order_no IS NULL THEN
        RAISE EXCEPTION 'A purchase order number is required before goods are received';
      END IF;
      IF NEW.goods_received_note IS NULL THEN
        RAISE EXCEPTION 'Record a goods received note';
      END IF;
      NEW.goods_received_at := COALESCE(NEW.goods_received_at, now());
    ELSIF NEW.stage = 'invoice_submitted' THEN
      IF NEW.invoice_number IS NULL OR NEW.invoice_amount IS NULL THEN
        RAISE EXCEPTION 'Record the invoice number and amount';
      END IF;
      NEW.invoice_date := COALESCE(NEW.invoice_date, current_date);
    ELSIF NEW.stage = 'paid' THEN
      IF NEW.payment_reference IS NULL THEN
        RAISE EXCEPTION 'A payment reference is required to close the request';
      END IF;
      NEW.payment_date := COALESCE(NEW.payment_date, current_date);
    END IF;
  END IF;

  NEW.history := COALESCE(OLD.history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
    'from', OLD.stage, 'to', NEW.stage, 'at', now(), 'by', v_actor,
    'note', COALESCE(NEW.operations_comment, NEW.rejection_reason)));
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.ops_procurement_guard() FROM PUBLIC, anon, authenticated;

-- ===== Triggers =====
CREATE TRIGGER ops_assets_touch BEFORE UPDATE ON public.ops_assets FOR EACH ROW EXECUTE FUNCTION public.ops_touch_updated_at();
CREATE TRIGGER ops_assets_ref BEFORE UPDATE ON public.ops_assets FOR EACH ROW EXECUTE FUNCTION public.ops_lock_reference('asset_tag');
CREATE TRIGGER ops_asset_events_apply BEFORE INSERT ON public.ops_asset_events FOR EACH ROW EXECUTE FUNCTION public.ops_apply_asset_event();
CREATE TRIGGER ops_inventory_items_touch BEFORE UPDATE ON public.ops_inventory_items FOR EACH ROW EXECUTE FUNCTION public.ops_touch_updated_at();
CREATE TRIGGER ops_inventory_items_ref BEFORE UPDATE ON public.ops_inventory_items FOR EACH ROW EXECUTE FUNCTION public.ops_lock_reference('item_code');
CREATE TRIGGER ops_inventory_movements_apply BEFORE INSERT ON public.ops_inventory_movements FOR EACH ROW EXECUTE FUNCTION public.ops_apply_inventory_movement();
CREATE TRIGGER ops_suppliers_touch BEFORE UPDATE ON public.ops_suppliers FOR EACH ROW EXECUTE FUNCTION public.ops_touch_updated_at();
CREATE TRIGGER ops_suppliers_ref BEFORE UPDATE ON public.ops_suppliers FOR EACH ROW EXECUTE FUNCTION public.ops_lock_reference('reference');
CREATE TRIGGER ops_procurement_touch BEFORE UPDATE ON public.ops_procurement_requests FOR EACH ROW EXECUTE FUNCTION public.ops_touch_updated_at();
CREATE TRIGGER ops_procurement_ref BEFORE UPDATE ON public.ops_procurement_requests FOR EACH ROW EXECUTE FUNCTION public.ops_lock_reference('reference');
CREATE TRIGGER ops_procurement_guard_trg BEFORE INSERT OR UPDATE ON public.ops_procurement_requests FOR EACH ROW EXECUTE FUNCTION public.ops_procurement_guard();

-- ===== RLS =====
ALTER TABLE public.ops_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_asset_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_procurement_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ops assets read" ON public.ops_assets FOR SELECT TO authenticated USING (public.ops_is_staff());
CREATE POLICY "ops assets manager insert" ON public.ops_assets FOR INSERT TO authenticated WITH CHECK (public.ops_is_manager());
CREATE POLICY "ops assets manager update" ON public.ops_assets FOR UPDATE TO authenticated USING (public.ops_is_manager()) WITH CHECK (public.ops_is_manager());
CREATE POLICY "ops assets manager delete" ON public.ops_assets FOR DELETE TO authenticated USING (public.ops_is_manager());

CREATE POLICY "ops asset events read" ON public.ops_asset_events FOR SELECT TO authenticated USING (public.ops_is_staff());
CREATE POLICY "ops asset events manager insert" ON public.ops_asset_events FOR INSERT TO authenticated WITH CHECK (public.ops_is_manager());

CREATE POLICY "ops inventory items read" ON public.ops_inventory_items FOR SELECT TO authenticated USING (public.ops_is_staff());
CREATE POLICY "ops inventory items manager insert" ON public.ops_inventory_items FOR INSERT TO authenticated WITH CHECK (public.ops_is_manager());
CREATE POLICY "ops inventory items manager update" ON public.ops_inventory_items FOR UPDATE TO authenticated USING (public.ops_is_manager()) WITH CHECK (public.ops_is_manager());
CREATE POLICY "ops inventory items manager delete" ON public.ops_inventory_items FOR DELETE TO authenticated USING (public.ops_is_manager());

CREATE POLICY "ops inventory movements read" ON public.ops_inventory_movements FOR SELECT TO authenticated USING (public.ops_is_staff());
CREATE POLICY "ops inventory movements manager insert" ON public.ops_inventory_movements FOR INSERT TO authenticated WITH CHECK (public.ops_is_manager());

CREATE POLICY "ops suppliers read" ON public.ops_suppliers FOR SELECT TO authenticated USING (public.ops_is_staff());
CREATE POLICY "ops suppliers manager insert" ON public.ops_suppliers FOR INSERT TO authenticated WITH CHECK (public.ops_is_manager());
CREATE POLICY "ops suppliers manager update" ON public.ops_suppliers FOR UPDATE TO authenticated USING (public.ops_is_manager()) WITH CHECK (public.ops_is_manager());
CREATE POLICY "ops suppliers manager delete" ON public.ops_suppliers FOR DELETE TO authenticated USING (public.ops_is_manager());

-- Requesters see their own requests; managers see all. Any active staff can raise a request for themselves.
CREATE POLICY "ops procurement read" ON public.ops_procurement_requests FOR SELECT TO authenticated
  USING (public.ops_is_manager() OR requested_by_staff_id = public.ops_my_staff_id());
CREATE POLICY "ops procurement staff insert" ON public.ops_procurement_requests FOR INSERT TO authenticated
  WITH CHECK (public.ops_is_staff() AND requested_by_staff_id = public.ops_my_staff_id() AND stage = 'departmental_request');
CREATE POLICY "ops procurement manager update" ON public.ops_procurement_requests FOR UPDATE TO authenticated
  USING (public.ops_is_manager()) WITH CHECK (public.ops_is_manager());
CREATE POLICY "ops procurement manager delete" ON public.ops_procurement_requests FOR DELETE TO authenticated
  USING (public.ops_is_manager() AND stage IN ('departmental_request','rejected'));

-- ===== Grants (authenticated + service role; no anonymous access) =====
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ops_assets TO authenticated;
GRANT SELECT, INSERT ON public.ops_asset_events TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ops_inventory_items TO authenticated;
GRANT SELECT, INSERT ON public.ops_inventory_movements TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ops_suppliers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ops_procurement_requests TO authenticated;
GRANT ALL ON public.ops_assets, public.ops_asset_events, public.ops_inventory_items, public.ops_inventory_movements, public.ops_suppliers, public.ops_procurement_requests TO service_role;

CREATE INDEX ops_asset_events_asset_idx ON public.ops_asset_events(asset_id);
CREATE INDEX ops_inventory_movements_item_idx ON public.ops_inventory_movements(item_id);
CREATE INDEX ops_procurement_stage_idx ON public.ops_procurement_requests(stage);
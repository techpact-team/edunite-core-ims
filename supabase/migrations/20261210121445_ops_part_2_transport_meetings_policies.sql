-- ===== 5. Vehicles & transport =====
CREATE TABLE public.ops_drivers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE DEFAULT ('DRV-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6))),
  full_name text NOT NULL,
  staff_id text,
  phone text,
  license_number text NOT NULL,
  license_class text,
  license_expiry date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','on_leave','suspended')),
  notes text,
  created_by uuid DEFAULT auth.uid(),
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ops_vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE DEFAULT ('VEH-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6))),
  registration_number text NOT NULL UNIQUE,
  make_model text NOT NULL,
  vehicle_type text NOT NULL DEFAULT 'sedan',
  fuel_type text NOT NULL DEFAULT 'petrol' CHECK (fuel_type IN ('petrol','diesel','hybrid','electric')),
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available','allocated','in_maintenance','out_of_service')),
  allocated_department text,
  allocated_to_name text,
  driver_id uuid REFERENCES public.ops_drivers(id) ON DELETE SET NULL,
  odometer_km numeric NOT NULL DEFAULT 0 CHECK (odometer_km >= 0),
  insurance_expiry date,
  next_service_date date,
  next_service_km numeric,
  created_by uuid DEFAULT auth.uid(),
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ops_trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE DEFAULT ('TRP-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6))),
  vehicle_id uuid REFERENCES public.ops_vehicles(id) ON DELETE SET NULL,
  driver_id uuid REFERENCES public.ops_drivers(id) ON DELETE SET NULL,
  requested_by_staff_id text,
  requested_by_name text,
  department_code text,
  purpose text NOT NULL,
  destination text NOT NULL,
  departure_at timestamptz NOT NULL,
  return_at timestamptz,
  passengers integer NOT NULL DEFAULT 1 CHECK (passengers >= 1),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','approved','in_progress','completed','rejected','cancelled')),
  decision_note text,
  approved_by_name text,
  start_km numeric,
  end_km numeric,
  distance_km numeric,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (return_at IS NULL OR return_at >= departure_at)
);

CREATE TABLE public.ops_fuel_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES public.ops_vehicles(id) ON DELETE CASCADE,
  trip_id uuid REFERENCES public.ops_trips(id) ON DELETE SET NULL,
  fuel_date date NOT NULL DEFAULT current_date,
  litres numeric NOT NULL CHECK (litres > 0),
  cost numeric(14,2) NOT NULL DEFAULT 0 CHECK (cost >= 0),
  odometer_km numeric CHECK (odometer_km IS NULL OR odometer_km >= 0),
  station text,
  recorded_by_name text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ops_vehicle_maintenance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE DEFAULT ('VMN-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6))),
  vehicle_id uuid NOT NULL REFERENCES public.ops_vehicles(id) ON DELETE CASCADE,
  service_date date NOT NULL DEFAULT current_date,
  maintenance_type text NOT NULL DEFAULT 'routine_service',
  description text,
  provider text,
  cost numeric(14,2) NOT NULL DEFAULT 0 CHECK (cost >= 0),
  odometer_km numeric CHECK (odometer_km IS NULL OR odometer_km >= 0),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','in_progress','completed')),
  next_service_date date,
  next_service_km numeric,
  created_by uuid DEFAULT auth.uid(),
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.ops_trip_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_veh public.ops_vehicles%ROWTYPE;
  v_end timestamptz;
BEGIN
  v_end := COALESCE(NEW.return_at, NEW.departure_at + interval '1 day');

  IF NEW.status IN ('approved','in_progress') THEN
    IF NEW.vehicle_id IS NOT NULL THEN
      SELECT * INTO v_veh FROM public.ops_vehicles WHERE id = NEW.vehicle_id;
      IF v_veh.status = 'out_of_service' THEN
        RAISE EXCEPTION 'This vehicle is out of service';
      END IF;
      IF EXISTS (
        SELECT 1 FROM public.ops_trips t
        WHERE t.vehicle_id = NEW.vehicle_id AND t.id IS DISTINCT FROM NEW.id
          AND t.status IN ('approved','in_progress')
          AND tstzrange(t.departure_at, COALESCE(t.return_at, t.departure_at + interval '1 day'), '[)')
              && tstzrange(NEW.departure_at, v_end, '[)')
      ) THEN
        RAISE EXCEPTION 'Vehicle is already booked for an overlapping trip' USING ERRCODE = 'check_violation';
      END IF;
    END IF;

    IF NEW.driver_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.ops_trips t
        WHERE t.driver_id = NEW.driver_id AND t.id IS DISTINCT FROM NEW.id
          AND t.status IN ('approved','in_progress')
          AND tstzrange(t.departure_at, COALESCE(t.return_at, t.departure_at + interval '1 day'), '[)')
              && tstzrange(NEW.departure_at, v_end, '[)')
    ) THEN
      RAISE EXCEPTION 'Driver is already assigned to an overlapping trip' USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  IF NEW.status = 'in_progress' AND NEW.vehicle_id IS NOT NULL AND NEW.start_km IS NULL THEN
    SELECT odometer_km INTO NEW.start_km FROM public.ops_vehicles WHERE id = NEW.vehicle_id;
  END IF;

  IF NEW.status = 'completed' THEN
    IF NEW.vehicle_id IS NULL THEN
      RAISE EXCEPTION 'A completed trip needs a vehicle';
    END IF;
    IF NEW.end_km IS NULL THEN
      RAISE EXCEPTION 'Record the closing odometer reading to complete the trip';
    END IF;
    IF NEW.start_km IS NOT NULL AND NEW.end_km < NEW.start_km THEN
      RAISE EXCEPTION 'Closing odometer cannot be lower than the opening reading';
    END IF;
    NEW.distance_km := NEW.end_km - COALESCE(NEW.start_km, NEW.end_km);
    NEW.return_at := COALESCE(NEW.return_at, now());
    UPDATE public.ops_vehicles SET
      odometer_km = GREATEST(odometer_km, NEW.end_km),
      status = CASE WHEN status = 'allocated' THEN 'available' ELSE status END,
      driver_id = CASE WHEN driver_id = NEW.driver_id THEN driver_id ELSE driver_id END
    WHERE id = NEW.vehicle_id;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.ops_fuel_sync_odometer()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.odometer_km IS NOT NULL THEN
    UPDATE public.ops_vehicles SET odometer_km = GREATEST(odometer_km, NEW.odometer_km) WHERE id = NEW.vehicle_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.ops_maintenance_sync()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'completed' THEN
    UPDATE public.ops_vehicles SET
      status = CASE WHEN status = 'in_maintenance' THEN 'available' ELSE status END,
      odometer_km = GREATEST(odometer_km, COALESCE(NEW.odometer_km, odometer_km)),
      next_service_date = COALESCE(NEW.next_service_date, next_service_date),
      next_service_km = COALESCE(NEW.next_service_km, next_service_km)
    WHERE id = NEW.vehicle_id;
  ELSE
    UPDATE public.ops_vehicles SET status = 'in_maintenance' WHERE id = NEW.vehicle_id AND status <> 'out_of_service';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.ops_trip_guard() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.ops_fuel_sync_odometer() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.ops_maintenance_sync() FROM PUBLIC, anon, authenticated;

-- ===== 6. Meetings =====
CREATE TABLE public.ops_meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE DEFAULT ('MTG-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6))),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 250),
  meeting_type text NOT NULL DEFAULT 'departmental',
  department_code text,
  meeting_date date NOT NULL,
  start_time time,
  end_time time,
  location text,
  chair_name text,
  secretary_name text,
  agenda text,
  participants jsonb NOT NULL DEFAULT '[]'::jsonb,
  invitations_sent_at timestamptz,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','held','minuted','cancelled')),
  minutes text,
  decisions text,
  minuted_at timestamptz,
  created_by uuid DEFAULT auth.uid(),
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ops_meeting_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE DEFAULT ('ACT-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6))),
  meeting_id uuid REFERENCES public.ops_meetings(id) ON DELETE SET NULL,
  description text NOT NULL,
  owner_staff_id text,
  owner_name text NOT NULL,
  due_date date NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','done','cancelled')),
  completion_note text,
  completed_at timestamptz,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Action owners may only change progress fields; managers may change anything.
CREATE OR REPLACE FUNCTION public.ops_action_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.ops_is_manager() THEN
    IF NEW.description IS DISTINCT FROM OLD.description OR NEW.owner_staff_id IS DISTINCT FROM OLD.owner_staff_id
       OR NEW.owner_name IS DISTINCT FROM OLD.owner_name OR NEW.due_date IS DISTINCT FROM OLD.due_date
       OR NEW.meeting_id IS DISTINCT FROM OLD.meeting_id THEN
      RAISE EXCEPTION 'Only operations managers can change the action details';
    END IF;
  END IF;
  IF NEW.status = 'done' AND OLD.status <> 'done' THEN
    NEW.completed_at := now();
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.ops_meeting_minutes_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'minuted' AND (NEW.minutes IS NULL OR char_length(btrim(NEW.minutes)) = 0) THEN
    RAISE EXCEPTION 'Minutes are required before a meeting can be marked as minuted';
  END IF;
  IF NEW.status = 'minuted' AND OLD.status <> 'minuted' THEN
    NEW.minuted_at := now();
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.ops_action_guard() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.ops_meeting_minutes_guard() FROM PUBLIC, anon, authenticated;

-- ===== 7. Policies (versioned) =====
CREATE TABLE public.ops_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE DEFAULT ('POL-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6))),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 250),
  category text NOT NULL DEFAULT 'Other',
  responsible_department text NOT NULL,
  owner_name text,
  version text NOT NULL DEFAULT '1.0',
  summary text,
  content text,
  approval_status text NOT NULL DEFAULT 'draft' CHECK (approval_status IN ('draft','pending_approval','approved','retired')),
  approved_by_name text,
  approved_at timestamptz,
  effective_date date,
  review_date date,
  requires_acknowledgement boolean NOT NULL DEFAULT true,
  change_note text,
  created_by uuid DEFAULT auth.uid(),
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ops_policy_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_id uuid NOT NULL REFERENCES public.ops_policies(id) ON DELETE CASCADE,
  version text NOT NULL,
  content text,
  approval_status text NOT NULL,
  change_note text,
  recorded_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (policy_id, version)
);

CREATE TABLE public.ops_policy_acknowledgements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_id uuid NOT NULL REFERENCES public.ops_policies(id) ON DELETE CASCADE,
  policy_version text NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  staff_id text,
  staff_name text,
  acknowledged_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (policy_id, policy_version, user_id)
);

CREATE OR REPLACE FUNCTION public.ops_policy_before()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.content IS DISTINCT FROM OLD.content OR NEW.summary IS DISTINCT FROM OLD.summary THEN
      IF NEW.version = OLD.version THEN
        RAISE EXCEPTION 'Change the version number when policy content changes';
      END IF;
    END IF;
    IF NEW.approval_status = 'approved' AND OLD.approval_status <> 'approved' THEN
      NEW.approved_at := now();
      NEW.approved_by_name := COALESCE(public.ops_my_name(), 'Officer');
      NEW.effective_date := COALESCE(NEW.effective_date, current_date);
    END IF;
    IF NEW.approval_status = 'approved' AND NEW.version <> OLD.version AND OLD.approval_status = 'approved' THEN
      NEW.approval_status := 'pending_approval';
      NEW.approved_at := NULL;
      NEW.approved_by_name := NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.ops_policy_after()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.version IS DISTINCT FROM OLD.version
     OR NEW.content IS DISTINCT FROM OLD.content
     OR NEW.approval_status IS DISTINCT FROM OLD.approval_status THEN
    INSERT INTO public.ops_policy_versions (policy_id, version, content, approval_status, change_note, recorded_by_name)
    VALUES (NEW.id, NEW.version, NEW.content, NEW.approval_status, NEW.change_note, COALESCE(public.ops_my_name(), 'Officer'))
    ON CONFLICT (policy_id, version) DO UPDATE SET
      content = EXCLUDED.content,
      approval_status = EXCLUDED.approval_status,
      change_note = EXCLUDED.change_note,
      recorded_by_name = EXCLUDED.recorded_by_name;
  END IF;
  RETURN NEW;
END;
$$;

-- Only the currently approved version can be acknowledged; name is captured server-side.
CREATE OR REPLACE FUNCTION public.ops_ack_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_policy public.ops_policies%ROWTYPE;
BEGIN
  SELECT * INTO v_policy FROM public.ops_policies WHERE id = NEW.policy_id;
  IF NOT FOUND OR v_policy.approval_status <> 'approved' OR v_policy.version <> NEW.policy_version THEN
    RAISE EXCEPTION 'Only the current approved version of this policy can be acknowledged';
  END IF;
  NEW.user_id := auth.uid();
  NEW.staff_id := public.ops_my_staff_id();
  NEW.staff_name := COALESCE(public.ops_my_name(), 'Staff member');
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.ops_policy_before() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.ops_policy_after() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.ops_ack_guard() FROM PUBLIC, anon, authenticated;

-- ===== 8. Contracts =====
CREATE TABLE public.ops_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE DEFAULT ('CON-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6))),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 250),
  contract_type text NOT NULL DEFAULT 'service',
  counterparty_name text NOT NULL,
  counterparty_contact text,
  responsible_department text NOT NULL,
  owner_staff_id text,
  owner_name text,
  start_date date NOT NULL,
  end_date date,
  value numeric(14,2) NOT NULL DEFAULT 0 CHECK (value >= 0),
  currency text NOT NULL DEFAULT 'USD',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','renewed','expired','terminated')),
  auto_renewal boolean NOT NULL DEFAULT false,
  renewal_notice_days integer NOT NULL DEFAULT 60 CHECK (renewal_notice_days BETWEEN 0 AND 365),
  supplier_id uuid REFERENCES public.ops_suppliers(id) ON DELETE SET NULL,
  finance_reference text,
  parties jsonb NOT NULL DEFAULT '[]'::jsonb,
  documents jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text,
  created_by uuid DEFAULT auth.uid(),
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date IS NULL OR end_date >= start_date)
);

-- ===== Triggers =====
CREATE TRIGGER ops_drivers_touch BEFORE UPDATE ON public.ops_drivers FOR EACH ROW EXECUTE FUNCTION public.ops_touch_updated_at();
CREATE TRIGGER ops_drivers_ref BEFORE UPDATE ON public.ops_drivers FOR EACH ROW EXECUTE FUNCTION public.ops_lock_reference('reference');
CREATE TRIGGER ops_vehicles_touch BEFORE UPDATE ON public.ops_vehicles FOR EACH ROW EXECUTE FUNCTION public.ops_touch_updated_at();
CREATE TRIGGER ops_vehicles_ref BEFORE UPDATE ON public.ops_vehicles FOR EACH ROW EXECUTE FUNCTION public.ops_lock_reference('reference');
CREATE TRIGGER ops_trips_touch BEFORE UPDATE ON public.ops_trips FOR EACH ROW EXECUTE FUNCTION public.ops_touch_updated_at();
CREATE TRIGGER ops_trips_ref BEFORE UPDATE ON public.ops_trips FOR EACH ROW EXECUTE FUNCTION public.ops_lock_reference('reference');
CREATE TRIGGER ops_trips_guard_trg BEFORE INSERT OR UPDATE ON public.ops_trips FOR EACH ROW EXECUTE FUNCTION public.ops_trip_guard();
CREATE TRIGGER ops_fuel_sync AFTER INSERT ON public.ops_fuel_records FOR EACH ROW EXECUTE FUNCTION public.ops_fuel_sync_odometer();
CREATE TRIGGER ops_maint_touch BEFORE UPDATE ON public.ops_vehicle_maintenance FOR EACH ROW EXECUTE FUNCTION public.ops_touch_updated_at();
CREATE TRIGGER ops_maint_ref BEFORE UPDATE ON public.ops_vehicle_maintenance FOR EACH ROW EXECUTE FUNCTION public.ops_lock_reference('reference');
CREATE TRIGGER ops_maint_sync_trg AFTER INSERT OR UPDATE ON public.ops_vehicle_maintenance FOR EACH ROW EXECUTE FUNCTION public.ops_maintenance_sync();
CREATE TRIGGER ops_meetings_touch BEFORE UPDATE ON public.ops_meetings FOR EACH ROW EXECUTE FUNCTION public.ops_touch_updated_at();
CREATE TRIGGER ops_meetings_ref BEFORE UPDATE ON public.ops_meetings FOR EACH ROW EXECUTE FUNCTION public.ops_lock_reference('reference');
CREATE TRIGGER ops_meetings_minutes_trg BEFORE INSERT OR UPDATE ON public.ops_meetings FOR EACH ROW EXECUTE FUNCTION public.ops_meeting_minutes_guard();
CREATE TRIGGER ops_actions_touch BEFORE UPDATE ON public.ops_meeting_actions FOR EACH ROW EXECUTE FUNCTION public.ops_touch_updated_at();
CREATE TRIGGER ops_actions_ref BEFORE UPDATE ON public.ops_meeting_actions FOR EACH ROW EXECUTE FUNCTION public.ops_lock_reference('reference');
CREATE TRIGGER ops_actions_guard_trg BEFORE UPDATE ON public.ops_meeting_actions FOR EACH ROW EXECUTE FUNCTION public.ops_action_guard();
CREATE TRIGGER ops_policies_touch BEFORE UPDATE ON public.ops_policies FOR EACH ROW EXECUTE FUNCTION public.ops_touch_updated_at();
CREATE TRIGGER ops_policies_ref BEFORE UPDATE ON public.ops_policies FOR EACH ROW EXECUTE FUNCTION public.ops_lock_reference('reference');
CREATE TRIGGER ops_policies_before_trg BEFORE UPDATE ON public.ops_policies FOR EACH ROW EXECUTE FUNCTION public.ops_policy_before();
CREATE TRIGGER ops_policies_after_trg AFTER INSERT OR UPDATE ON public.ops_policies FOR EACH ROW EXECUTE FUNCTION public.ops_policy_after();
CREATE TRIGGER ops_acks_guard_trg BEFORE INSERT ON public.ops_policy_acknowledgements FOR EACH ROW EXECUTE FUNCTION public.ops_ack_guard();
CREATE TRIGGER ops_contracts_touch BEFORE UPDATE ON public.ops_contracts FOR EACH ROW EXECUTE FUNCTION public.ops_touch_updated_at();
CREATE TRIGGER ops_contracts_ref BEFORE UPDATE ON public.ops_contracts FOR EACH ROW EXECUTE FUNCTION public.ops_lock_reference('reference');

-- ===== RLS =====
ALTER TABLE public.ops_drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_fuel_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_vehicle_maintenance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_meeting_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_policy_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_policy_acknowledgements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_contracts ENABLE ROW LEVEL SECURITY;

-- Drivers & vehicles: staff read; managers maintain
CREATE POLICY "ops drivers read" ON public.ops_drivers FOR SELECT TO authenticated USING (public.ops_is_staff());
CREATE POLICY "ops drivers manager write" ON public.ops_drivers FOR ALL TO authenticated USING (public.ops_is_manager()) WITH CHECK (public.ops_is_manager());
CREATE POLICY "ops vehicles read" ON public.ops_vehicles FOR SELECT TO authenticated USING (public.ops_is_staff());
CREATE POLICY "ops vehicles manager write" ON public.ops_vehicles FOR ALL TO authenticated USING (public.ops_is_manager()) WITH CHECK (public.ops_is_manager());

-- Trips: requesters see their own; managers see all; requesters may raise and cancel their own pending requests
CREATE POLICY "ops trips read" ON public.ops_trips FOR SELECT TO authenticated
  USING (public.ops_is_manager() OR requested_by_staff_id = public.ops_my_staff_id());
CREATE POLICY "ops trips staff request" ON public.ops_trips FOR INSERT TO authenticated
  WITH CHECK (public.ops_is_manager() OR (public.ops_is_staff() AND requested_by_staff_id = public.ops_my_staff_id() AND status = 'requested'));
CREATE POLICY "ops trips manager update" ON public.ops_trips FOR UPDATE TO authenticated
  USING (public.ops_is_manager()) WITH CHECK (public.ops_is_manager());
CREATE POLICY "ops trips requester cancel" ON public.ops_trips FOR UPDATE TO authenticated
  USING (requested_by_staff_id = public.ops_my_staff_id() AND status = 'requested')
  WITH CHECK (requested_by_staff_id = public.ops_my_staff_id() AND status IN ('requested','cancelled'));
CREATE POLICY "ops trips manager delete" ON public.ops_trips FOR DELETE TO authenticated USING (public.ops_is_manager());

CREATE POLICY "ops fuel read" ON public.ops_fuel_records FOR SELECT TO authenticated USING (public.ops_is_staff());
CREATE POLICY "ops fuel manager insert" ON public.ops_fuel_records FOR INSERT TO authenticated WITH CHECK (public.ops_is_manager());

CREATE POLICY "ops maintenance read" ON public.ops_vehicle_maintenance FOR SELECT TO authenticated USING (public.ops_is_staff());
CREATE POLICY "ops maintenance manager write" ON public.ops_vehicle_maintenance FOR ALL TO authenticated USING (public.ops_is_manager()) WITH CHECK (public.ops_is_manager());

CREATE POLICY "ops meetings read" ON public.ops_meetings FOR SELECT TO authenticated
  USING (public.ops_is_manager() OR public.ops_is_staff());
CREATE POLICY "ops meetings manager write" ON public.ops_meetings FOR ALL TO authenticated USING (public.ops_is_manager()) WITH CHECK (public.ops_is_manager());

CREATE POLICY "ops actions read" ON public.ops_meeting_actions FOR SELECT TO authenticated USING (public.ops_is_staff());
CREATE POLICY "ops actions manager insert" ON public.ops_meeting_actions FOR INSERT TO authenticated WITH CHECK (public.ops_is_manager());
CREATE POLICY "ops actions manager or owner update" ON public.ops_meeting_actions FOR UPDATE TO authenticated
  USING (public.ops_is_manager() OR owner_staff_id = public.ops_my_staff_id())
  WITH CHECK (public.ops_is_manager() OR owner_staff_id = public.ops_my_staff_id());
CREATE POLICY "ops actions manager delete" ON public.ops_meeting_actions FOR DELETE TO authenticated USING (public.ops_is_manager());

CREATE POLICY "ops policies read" ON public.ops_policies FOR SELECT TO authenticated USING (public.ops_is_staff());
CREATE POLICY "ops policies manager write" ON public.ops_policies FOR ALL TO authenticated USING (public.ops_is_manager()) WITH CHECK (public.ops_is_manager());

CREATE POLICY "ops policy versions read" ON public.ops_policy_versions FOR SELECT TO authenticated USING (public.ops_is_staff());

CREATE POLICY "ops acks read" ON public.ops_policy_acknowledgements FOR SELECT TO authenticated
  USING (public.ops_is_manager() OR user_id = auth.uid());
CREATE POLICY "ops acks staff insert" ON public.ops_policy_acknowledgements FOR INSERT TO authenticated
  WITH CHECK (public.ops_is_staff() AND user_id = auth.uid());

-- Contracts are restricted to operations managers
CREATE POLICY "ops contracts manager read" ON public.ops_contracts FOR SELECT TO authenticated USING (public.ops_is_manager());
CREATE POLICY "ops contracts manager write" ON public.ops_contracts FOR ALL TO authenticated USING (public.ops_is_manager()) WITH CHECK (public.ops_is_manager());

-- ===== Grants =====
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ops_drivers, public.ops_vehicles, public.ops_trips,
  public.ops_vehicle_maintenance, public.ops_meetings, public.ops_meeting_actions, public.ops_policies,
  public.ops_contracts TO authenticated;
GRANT SELECT, INSERT ON public.ops_fuel_records, public.ops_policy_acknowledgements TO authenticated;
GRANT SELECT ON public.ops_policy_versions TO authenticated;
GRANT ALL ON public.ops_drivers, public.ops_vehicles, public.ops_trips, public.ops_fuel_records,
  public.ops_vehicle_maintenance, public.ops_meetings, public.ops_meeting_actions, public.ops_policies,
  public.ops_policy_versions, public.ops_policy_acknowledgements, public.ops_contracts TO service_role;

CREATE INDEX ops_trips_vehicle_idx ON public.ops_trips(vehicle_id, departure_at);
CREATE INDEX ops_trips_driver_idx ON public.ops_trips(driver_id, departure_at);
CREATE INDEX ops_actions_meeting_idx ON public.ops_meeting_actions(meeting_id);
CREATE INDEX ops_acks_policy_idx ON public.ops_policy_acknowledgements(policy_id, policy_version);
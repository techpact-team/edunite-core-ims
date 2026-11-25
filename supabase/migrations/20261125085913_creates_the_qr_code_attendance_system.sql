-- ============================================================
-- EMIS QR Code Attendance System
-- Tables: emis_qr_locations, emis_qr_tokens, emis_qr_attendance_events
-- Adds GPS + QR columns to emis_attendance_records.
-- ============================================================

-- 1. Registered attendance locations (offices, regional sites, events)
CREATE TABLE IF NOT EXISTS public.emis_qr_locations (
  location_id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_code    text NOT NULL UNIQUE,
  location_name    text NOT NULL,
  department_code  text,
  location_type    text NOT NULL DEFAULT 'office'
                    CHECK (location_type IN ('office','regional','department','training','programme','event','workshop','project')),
  latitude         double precision,
  longitude        double precision,
  geofence_radius_m integer NOT NULL DEFAULT 100,
  is_active        boolean NOT NULL DEFAULT true,
  created_by       uuid REFERENCES auth.users(id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_emis_qr_loc_active ON public.emis_qr_locations(is_active);

ALTER TABLE public.emis_qr_locations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated read active locations" ON public.emis_qr_locations;
CREATE POLICY "Authenticated read active locations" ON public.emis_qr_locations
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admin manage locations" ON public.emis_qr_locations;
CREATE POLICY "Admin manage locations" ON public.emis_qr_locations
  FOR ALL TO authenticated
  USING (public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('system.super_admin.access'));

GRANT SELECT ON public.emis_qr_locations TO authenticated;
GRANT ALL ON public.emis_qr_locations TO service_role;

-- 2. Short-lived signed QR tokens
CREATE TABLE IF NOT EXISTS public.emis_qr_tokens (
  token_id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id      uuid NOT NULL REFERENCES public.emis_qr_locations(location_id) ON DELETE CASCADE,
  nonce            text NOT NULL UNIQUE,
  signature        text NOT NULL,
  issued_at        timestamptz NOT NULL DEFAULT now(),
  expires_at       timestamptz NOT NULL,
  rotated_at       timestamptz,
  is_revoked       boolean NOT NULL DEFAULT false,
  rotation_seconds integer NOT NULL DEFAULT 60
);

CREATE INDEX IF NOT EXISTS idx_emis_qr_tok_loc ON public.emis_qr_tokens(location_id);
CREATE INDEX IF NOT EXISTS idx_emis_qr_tok_exp ON public.emis_qr_tokens(expires_at);

ALTER TABLE public.emis_qr_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated read tokens" ON public.emis_qr_tokens;
CREATE POLICY "Authenticated read tokens" ON public.emis_qr_tokens
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admin manage tokens" ON public.emis_qr_tokens;
CREATE POLICY "Admin manage tokens" ON public.emis_qr_tokens
  FOR ALL TO authenticated
  USING (public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('system.super_admin.access'));

GRANT SELECT ON public.emis_qr_tokens TO authenticated;
GRANT ALL ON public.emis_qr_tokens TO service_role;

-- 3. QR attendance events (audit of scans)
CREATE TABLE IF NOT EXISTS public.emis_qr_attendance_events (
  event_id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id         text NOT NULL REFERENCES public.emis_staff(staff_id),
  location_id      uuid NOT NULL REFERENCES public.emis_qr_locations(location_id),
  token_id         uuid REFERENCES public.emis_qr_tokens(token_id),
  action           text NOT NULL CHECK (action IN ('clock_in','clock_out','break_start','break_end')),
  qr_status        text NOT NULL DEFAULT 'verified',
  gps_status       text NOT NULL DEFAULT 'verified',
  gps_latitude     double precision,
  gps_longitude    double precision,
  gps_accuracy_m   double precision,
  distance_m       double precision,
  exception_requested boolean NOT NULL DEFAULT false,
  exception_note   text NOT NULL DEFAULT '',
  reference_no     text NOT NULL UNIQUE,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_emis_qr_evt_staff ON public.emis_qr_attendance_events(staff_id);
CREATE INDEX IF NOT EXISTS idx_emis_qr_evt_loc ON public.emis_qr_attendance_events(location_id);
CREATE INDEX IF NOT EXISTS idx_emis_qr_evt_date ON public.emis_qr_attendance_events(created_at);

ALTER TABLE public.emis_qr_attendance_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff read own events" ON public.emis_qr_attendance_events;
CREATE POLICY "Staff read own events" ON public.emis_qr_attendance_events
  FOR SELECT TO authenticated
  USING (staff_id = public.emis_current_staff_id() OR public.emis_has_permission('system.super_admin.access'));

DROP POLICY IF EXISTS "Staff insert own event" ON public.emis_qr_attendance_events;
CREATE POLICY "Staff insert own event" ON public.emis_qr_attendance_events
  FOR INSERT TO authenticated
  WITH CHECK (staff_id = public.emis_current_staff_id());

DROP POLICY IF EXISTS "Admin manage events" ON public.emis_qr_attendance_events;
CREATE POLICY "Admin manage events" ON public.emis_qr_attendance_events
  FOR ALL TO authenticated
  USING (public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('system.super_admin.access'));

GRANT SELECT, INSERT ON public.emis_qr_attendance_events TO authenticated;
GRANT ALL ON public.emis_qr_attendance_events TO service_role;

-- 4. Add GPS + QR columns to existing attendance records (safe, idempotent)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='emis_attendance_records' AND column_name='qr_location_id') THEN
    ALTER TABLE public.emis_attendance_records ADD COLUMN qr_location_id uuid REFERENCES public.emis_qr_locations(location_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='emis_attendance_records' AND column_name='gps_latitude') THEN
    ALTER TABLE public.emis_attendance_records ADD COLUMN gps_latitude double precision;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='emis_attendance_records' AND column_name='gps_longitude') THEN
    ALTER TABLE public.emis_attendance_records ADD COLUMN gps_longitude double precision;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='emis_attendance_records' AND column_name='attendance_action') THEN
    ALTER TABLE public.emis_attendance_records ADD COLUMN attendance_action text CHECK (attendance_action IN ('clock_in','clock_out','break_start','break_end') OR attendance_action IS NULL);
  END IF;
END $$;

-- 5. Sequence for QR attendance reference numbers
CREATE SEQUENCE IF NOT EXISTS emis_qr_ref_seq START 1;

-- 6. RPC: emis_qr_issue(p_location_id) — issue a signed short-lived token
CREATE OR REPLACE FUNCTION public.emis_qr_issue(p_location_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE
  v_loc RECORD;
  v_nonce text;
  v_sig text;
  v_rotation int;
  v_expires timestamptz;
  v_token_id uuid;
BEGIN
  SELECT * INTO v_loc FROM public.emis_qr_locations WHERE location_id = p_location_id AND is_active;
  IF NOT FOUND THEN RAISE EXCEPTION 'Location not found or inactive' USING errcode='42501'; END IF;
  v_rotation := COALESCE(v_loc.geofence_radius_m, v_loc.geofence_radius_m); -- placeholder
  SELECT 60 INTO v_rotation; -- default rotation
  v_nonce := encode(gen_random_bytes(16), 'hex');
  v_sig := encode(digest(v_nonce || '|' || p_location_id::text || '|' || extract(epoch from now())::int::text, 'sha256'), 'hex');
  v_expires := now() + (v_rotation || ' seconds')::interval;
  INSERT INTO public.emis_qr_tokens (location_id, nonce, signature, expires_at, rotation_seconds)
  VALUES (p_location_id, v_nonce, v_sig, v_expires, v_rotation)
  RETURNING token_id INTO v_token_id;
  RETURN jsonb_build_object('token_id', v_token_id, 'location_id', p_location_id,
    'location_name', v_loc.location_name, 'nonce', v_nonce, 'signature', v_sig,
    'expires_at', v_expires, 'rotation_seconds', v_rotation,
    'payload', v_nonce || '.' || p_location_id::text || '.' || extract(epoch from now())::int::text || '.' || v_sig);
END $$;
REVOKE ALL ON FUNCTION public.emis_qr_issue(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_qr_issue(uuid) TO authenticated;

-- 7. RPC: emis_qr_register(p_nonce text, p_signature text, p_lat float8, p_lng float8, p_accuracy float8, p_exception text)
-- Validates QR + GPS and registers a QR attendance event. Determines action automatically.
CREATE OR REPLACE FUNCTION public.emis_qr_register(
  p_nonce text, p_signature text, p_lat double precision, p_lng double precision,
  p_accuracy double precision, p_exception text DEFAULT ''
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE
  v_tok RECORD;
  v_loc RECORD;
  v_me text := public.emis_current_staff_id();
  v_dist double precision;
  v_geofence int;
  v_action text;
  v_last public.emis_qr_attendance_events;
  v_ref text;
  v_gps_status text := 'verified';
  v_qr_status text := 'verified';
  v_event_id uuid;
BEGIN
  IF v_me IS NULL THEN RAISE EXCEPTION 'Staff account required' USING errcode='42501'; END IF;

  SELECT * INTO v_tok FROM public.emis_qr_tokens WHERE nonce = p_nonce AND signature = p_signature;
  IF NOT FOUND THEN v_qr_status := 'invalid'; RAISE EXCEPTION 'Invalid QR code' USING errcode='42501'; END IF;
  IF v_tok.is_revoked THEN v_qr_status := 'revoked'; RAISE EXCEPTION 'QR code revoked' USING errcode='42501'; END IF;
  IF v_tok.expires_at < now() THEN v_qr_status := 'expired'; RAISE EXCEPTION 'QR code expired' USING errcode='42501'; END IF;

  SELECT * INTO v_loc FROM public.emis_qr_locations WHERE location_id = v_tok.location_id AND is_active;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown or inactive location' USING errcode='42501'; END IF;

  -- Replay protection: same token already used for this staff today
  IF EXISTS (SELECT 1 FROM public.emis_qr_attendance_events WHERE token_id = v_tok.token_id AND staff_id = v_me AND created_at::date = current_date) THEN
    RAISE EXCEPTION 'This QR code has already been used for your attendance today' USING errcode='40901';
  END IF;

  -- GPS geofence
  v_geofence := v_loc.geofence_radius_m;
  IF v_loc.latitude IS NOT NULL AND v_loc.longitude IS NOT NULL AND p_lat IS NOT NULL AND p_lng IS NOT NULL THEN
    -- Haversine distance (metres)
    v_dist := 6371000 * 2 * asin(sqrt(
      power(sin(radians(p_lat - v_loc.latitude)/2),2) +
      cos(radians(v_loc.latitude)) * cos(radians(p_lat)) *
      power(sin(radians(p_lng - v_loc.longitude)/2),2)
    ));
    IF v_dist > v_geofence THEN v_gps_status := 'out_of_range'; END IF;
  ELSE
    v_gps_status := 'unavailable';
  END IF;

  -- Determine action: clock_in if no open event today, else clock_out
  SELECT * INTO v_last FROM public.emis_qr_attendance_events
    WHERE staff_id = v_me AND created_at::date = current_date
    ORDER BY created_at DESC LIMIT 1;
  IF NOT FOUND OR v_last.action = 'clock_out' OR v_last.action = 'break_end' THEN
    v_action := 'clock_in';
  ELSE
    v_action := 'clock_out';
  END IF;

  v_ref := 'QR-' || to_char(now(),'YYYYMMDD') || '-' || lpad(nextval('emis_qr_ref_seq')::text,5,'0');

  INSERT INTO public.emis_qr_attendance_events
    (staff_id, location_id, token_id, action, qr_status, gps_status,
     gps_latitude, gps_longitude, gps_accuracy_m, distance_m,
     exception_requested, exception_note, reference_no)
  VALUES
    (v_me, v_loc.location_id, v_tok.token_id, v_action, v_qr_status, v_gps_status,
     p_lat, p_lng, p_accuracy, v_dist,
     (p_exception IS NOT NULL AND length(trim(p_exception)) > 0), p_exception, v_ref)
  RETURNING event_id INTO v_event_id;

  -- Also write a row to the standard attendance records table for HR review
  INSERT INTO public.emis_attendance_records
    (staff_id, attendance_date, record_type, source_note, time_in, status,
     qr_location_id, gps_latitude, gps_longitude, attendance_action, recorded_by_staff_id)
  VALUES
    (v_me, current_date, 'daily_signin',
     'QR: ' || v_loc.location_name || ' | Action: ' || v_action || ' | Ref: ' || v_ref || ' | GPS: ' || v_gps_status,
     to_char(now(),'HH24:MI'), CASE WHEN v_gps_status = 'verified' THEN 'submitted' ELSE 'returned' END,
     v_loc.location_id, p_lat, p_lng, v_action, v_me)
  ON CONFLICT DO NOTHING;

  RETURN jsonb_build_object(
    'event_id', v_event_id, 'reference_no', v_ref, 'action', v_action,
    'location_name', v_loc.location_name, 'qr_status', v_qr_status,
    'gps_status', v_gps_status, 'distance_m', v_dist, 'staff_id', v_me,
    'time', to_char(now(),'HH24:MI')
  );
END $$;
REVOKE ALL ON FUNCTION public.emis_qr_register(text, text, double precision, double precision, double precision, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_qr_register(text, text, double precision, double precision, double precision, text) TO authenticated;

-- 8. RPC: emis_qr_admin_locations() — list all locations for admin
CREATE OR REPLACE FUNCTION public.emis_qr_admin_locations()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
BEGIN
  IF NOT public.emis_has_permission('system.super_admin.access') THEN
    RAISE EXCEPTION 'Super Admin access required' USING errcode='42501';
  END IF;
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object(
      'location_id', l.location_id, 'location_code', l.location_code,
      'location_name', l.location_name, 'department_code', l.department_code,
      'location_type', l.location_type, 'latitude', l.latitude, 'longitude', l.longitude,
      'geofence_radius_m', l.geofence_radius_m, 'is_active', l.is_active,
      'created_at', l.created_at
    ) ORDER BY l.location_name)
    FROM public.emis_qr_locations l
  ), '[]'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.emis_qr_admin_locations() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_qr_admin_locations() TO authenticated;

-- 9. RPC: emis_qr_reporting(p_from date, p_to date) — HR QR attendance reporting
CREATE OR REPLACE FUNCTION public.emis_qr_reporting(p_from date DEFAULT NULL, p_to date DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE
  v_from date := COALESCE(p_from, current_date - 30);
  v_to date := COALESCE(p_to, current_date);
BEGIN
  IF NOT public.emis_has_permission('system.super_admin.access') THEN
    RAISE EXCEPTION 'Admin access required' USING errcode='42501';
  END IF;
  RETURN jsonb_build_object(
    'events', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'event_id', e.event_id, 'reference_no', e.reference_no, 'staff_id', e.staff_id,
        'staff_name', s.full_name, 'department', s.department_name,
        'location_name', l.location_name, 'action', e.action,
        'qr_status', e.qr_status, 'gps_status', e.gps_status,
        'distance_m', e.distance_m, 'created_at', e.created_at
      ) ORDER BY e.created_at DESC)
      FROM public.emis_qr_attendance_events e
      JOIN public.emis_staff s ON s.staff_id = e.staff_id
      JOIN public.emis_qr_locations l ON l.location_id = e.location_id
      WHERE e.created_at::date BETWEEN v_from AND v_to
    ), '[]'::jsonb),
    'summary', jsonb_build_object(
      'total', (SELECT count(*) FROM public.emis_qr_attendance_events WHERE created_at::date BETWEEN v_from AND v_to),
      'verified', (SELECT count(*) FROM public.emis_qr_attendance_events WHERE created_at::date BETWEEN v_from AND v_to AND gps_status='verified'),
      'gps_failures', (SELECT count(*) FROM public.emis_qr_attendance_events WHERE created_at::date BETWEEN v_from AND v_to AND gps_status<>'verified'),
      'by_location', coalesce((SELECT jsonb_agg(jsonb_build_object('location', l.location_name, 'count', c.cnt)) FROM (SELECT location_id, count(*) cnt FROM public.emis_qr_attendance_events WHERE created_at::date BETWEEN v_from AND v_to GROUP BY location_id) c JOIN public.emis_qr_locations l ON l.location_id=c.location_id), '[]'::jsonb)
    )
  );
END $$;
REVOKE ALL ON FUNCTION public.emis_qr_reporting(date, date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_qr_reporting(date, date) TO authenticated;
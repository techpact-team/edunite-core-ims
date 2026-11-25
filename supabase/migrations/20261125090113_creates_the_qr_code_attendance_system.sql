-- ============================================================
-- EMIS QR Code Attendance System
-- Dynamic, cryptographically signed QR tokens + GPS geofencing.
-- ============================================================

-- 1. Attendance locations
CREATE TABLE IF NOT EXISTS public.emis_qr_locations (
  location_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_code      text NOT NULL UNIQUE,
  location_name      text NOT NULL,
  department_code    text,
  location_type      text NOT NULL DEFAULT 'office'
    CHECK (location_type IN ('office','regional','department','training','programme','event','workshop','project')),
  latitude           double precision,
  longitude          double precision,
  geofence_radius_m  integer NOT NULL DEFAULT 100 CHECK (geofence_radius_m BETWEEN 10 AND 5000),
  rotation_seconds   integer NOT NULL DEFAULT 60 CHECK (rotation_seconds BETWEEN 15 AND 600),
  is_active          boolean NOT NULL DEFAULT true,
  created_by         uuid REFERENCES auth.users(id),
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_emis_qr_loc_active ON public.emis_qr_locations(is_active);

ALTER TABLE public.emis_qr_locations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "qr_loc_read" ON public.emis_qr_locations;
CREATE POLICY "qr_loc_read" ON public.emis_qr_locations
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "qr_loc_admin" ON public.emis_qr_locations;
CREATE POLICY "qr_loc_admin" ON public.emis_qr_locations
  FOR ALL TO authenticated
  USING (public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('system.super_admin.access'));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_qr_locations TO authenticated;
GRANT ALL ON public.emis_qr_locations TO service_role;

-- 2. QR tokens (issued, short-lived, single-use per scan)
CREATE TABLE IF NOT EXISTS public.emis_qr_tokens (
  token_id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id   uuid NOT NULL REFERENCES public.emis_qr_locations(location_id) ON DELETE CASCADE,
  nonce         text NOT NULL UNIQUE,
  signature     text NOT NULL,
  issued_at     timestamptz NOT NULL DEFAULT now(),
  expires_at    timestamptz NOT NULL,
  used_at       timestamptz,
  is_revoked    boolean NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_emis_qr_tok_nonce ON public.emis_qr_tokens(nonce);
CREATE INDEX IF NOT EXISTS idx_emis_qr_tok_loc ON public.emis_qr_tokens(location_id);

ALTER TABLE public.emis_qr_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "qr_tok_admin" ON public.emis_qr_tokens;
CREATE POLICY "qr_tok_admin" ON public.emis_qr_tokens
  FOR ALL TO authenticated
  USING (public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('system.super_admin.access'));

GRANT SELECT, INSERT, UPDATE ON public.emis_qr_tokens TO authenticated;
GRANT ALL ON public.emis_qr_tokens TO service_role;

-- 3. QR attendance events
CREATE TABLE IF NOT EXISTS public.emis_qr_events (
  event_id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_no   text NOT NULL UNIQUE,
  staff_id       text NOT NULL REFERENCES public.emis_staff(staff_id),
  location_id    uuid NOT NULL REFERENCES public.emis_qr_locations(location_id),
  action         text NOT NULL CHECK (action IN ('clock_in','clock_out','break_start','break_end')),
  token_id       uuid REFERENCES public.emis_qr_tokens(token_id),
  qr_status      text NOT NULL DEFAULT 'verified',
  gps_status     text NOT NULL DEFAULT 'verified',
  latitude       double precision,
  longitude      double precision,
  accuracy       double precision,
  distance_m     double precision,
  exception_note text NOT NULL DEFAULT '',
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_emis_qr_evt_staff ON public.emis_qr_events(staff_id);
CREATE INDEX IF NOT EXISTS idx_emis_qr_evt_loc ON public.emis_qr_events(location_id);
CREATE INDEX IF NOT EXISTS idx_emis_qr_evt_date ON public.emis_qr_events(created_at);

ALTER TABLE public.emis_qr_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "qr_evt_own" ON public.emis_qr_events;
CREATE POLICY "qr_evt_own" ON public.emis_qr_events
  FOR SELECT TO authenticated USING (staff_id = public.emis_current_staff_id());

DROP POLICY IF EXISTS "qr_evt_admin" ON public.emis_qr_events;
CREATE POLICY "qr_evt_admin" ON public.emis_qr_events
  FOR SELECT TO authenticated
  USING (public.emis_has_permission('system.super_admin.access'));

GRANT SELECT, INSERT ON public.emis_qr_events TO authenticated;
GRANT ALL ON public.emis_qr_events TO service_role;

-- Sequence for reference numbers
CREATE SEQUENCE IF NOT EXISTS emis_qr_evt_seq START 1;

-- 4. Haversine distance helper (meters)
CREATE OR REPLACE FUNCTION public.emis_haversine_m(
  lat1 double precision, lng1 double precision,
  lat2 double precision, lng2 double precision
)
RETURNS double precision LANGUAGE sql IMMUTABLE AS $$
  SELECT 6371000.0 * 2.0 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2.0), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) *
    power(sin(radians(lng2 - lng1) / 2.0), 2)
  ));
$$;

-- 5. RPC: emis_qr_admin_locations() — list all locations for admin panel
CREATE OR REPLACE FUNCTION public.emis_qr_admin_locations()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='public'
AS $$
BEGIN
  IF NOT public.emis_has_permission('system.super_admin.access') THEN
    RAISE EXCEPTION 'Super Admin access required' USING errcode='42501';
  END IF;
  RETURN COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'location_id', location_id, 'location_code', location_code,
      'location_name', location_name, 'department_code', department_code,
      'location_type', location_type, 'latitude', latitude, 'longitude', longitude,
      'geofence_radius_m', geofence_radius_m, 'rotation_seconds', rotation_seconds,
      'is_active', is_active, 'created_at', created_at
    ) ORDER BY location_name)
    FROM public.emis_qr_locations
  ), '[]'::jsonb);
END $$;

REVOKE ALL ON FUNCTION public.emis_qr_admin_locations() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_qr_admin_locations() TO authenticated;

-- 6. RPC: emis_qr_issue(p_location_id) — issue a signed short-lived token
CREATE OR REPLACE FUNCTION public.emis_qr_issue(p_location_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='public'
AS $$
DECLARE
  loc RECORD;
  v_nonce text;
  v_sig text;
  v_expires timestamptz;
  v_token_id uuid;
BEGIN
  IF NOT public.emis_has_permission('system.super_admin.access') THEN
    RAISE EXCEPTION 'Super Admin access required' USING errcode='42501';
  END IF;

  SELECT * INTO loc FROM public.emis_qr_locations
  WHERE location_id = p_location_id AND is_active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Location not found or inactive' USING errcode='42501'; END IF;

  v_nonce := encode(gen_random_bytes(16), 'hex');
  v_expires := now() + (loc.rotation_seconds || ' seconds')::interval;
  v_sig := encode(
    hmac(
      loc.location_code || '|' || v_nonce || '|' || extract(epoch from v_expires)::text,
      location_id::text,
      'sha256'
    ), 'hex'
  );

  INSERT INTO public.emis_qr_tokens (location_id, nonce, signature, expires_at)
  VALUES (p_location_id, v_nonce, v_sig, v_expires)
  RETURNING token_id INTO v_token_id;

  RETURN jsonb_build_object(
    'token_id', v_token_id,
    'location_id', loc.location_id,
    'location_name', loc.location_name,
    'nonce', v_nonce,
    'signature', v_sig,
    'expires_at', v_expires,
    'rotation_seconds', loc.rotation_seconds,
    'payload', v_nonce || '.' || loc.location_code || '.' || extract(epoch from v_expires)::text || '.' || v_sig
  );
END $$;

REVOKE ALL ON FUNCTION public.emis_qr_issue(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_qr_issue(uuid) TO authenticated;

-- 7. RPC: emis_qr_register — validate QR + GPS, register attendance
CREATE OR REPLACE FUNCTION public.emis_qr_register(
  p_nonce text,
  p_signature text,
  p_lat double precision DEFAULT NULL,
  p_lng double precision DEFAULT NULL,
  p_accuracy double precision DEFAULT NULL,
  p_exception text DEFAULT ''
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='public'
AS $$
DECLARE
  me text := public.emis_current_staff_id();
  tok RECORD;
  loc RECORD;
  v_action text;
  v_ref text;
  v_event_id uuid;
  v_distance double precision;
  v_gps_status text;
  v_last RECORD;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Staff account required' USING errcode='42501'; END IF;

  SELECT * INTO tok FROM public.emis_qr_tokens WHERE nonce = p_nonce FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Invalid QR code' USING errcode='42501'; END IF;
  IF tok.signature <> p_signature THEN RAISE EXCEPTION 'Invalid QR signature' USING errcode='42501'; END IF;
  IF tok.expires_at < now() THEN RAISE EXCEPTION 'QR code expired' USING errcode='42501'; END IF;
  IF tok.is_revoked THEN RAISE EXCEPTION 'QR code revoked' USING errcode='42501'; END IF;
  IF tok.used_at IS NOT NULL THEN RAISE EXCEPTION 'QR code already used' USING errcode='42501'; END IF;

  SELECT * INTO loc FROM public.emis_qr_locations WHERE location_id = tok.location_id FOR UPDATE;
  IF NOT FOUND OR NOT loc.is_active THEN RAISE EXCEPTION 'Location not available' USING errcode='42501'; END IF;

  v_gps_status := 'verified';
  v_distance := NULL;
  IF p_lat IS NOT NULL AND p_lng IS NOT NULL AND loc.latitude IS NOT NULL AND loc.longitude IS NOT NULL THEN
    v_distance := public.emis_haversine_m(p_lat, p_lng, loc.latitude, loc.longitude);
    IF v_distance > loc.geofence_radius_m THEN
      v_gps_status := 'failed';
      IF p_exception = '' THEN
        RAISE EXCEPTION 'GPS verification failed: you are %m from the authorised location (limit %im). Submit an exception request if needed.',
          v_distance, loc.geofence_radius_m USING errcode='42501';
      END IF;
    END IF;
  ELSIF loc.latitude IS NOT NULL THEN
    v_gps_status := 'missing';
    IF p_exception = '' THEN
      RAISE EXCEPTION 'GPS coordinates required for this location' USING errcode='42501';
    END IF;
  END IF;

  SELECT * INTO v_last FROM public.emis_qr_events
  WHERE staff_id = me AND created_at::date = current_date
  ORDER BY created_at DESC LIMIT 1;

  IF NOT FOUND OR v_last.action = 'clock_out' THEN
    v_action := 'clock_in';
  ELSIF v_last.action = 'clock_in' THEN
    v_action := 'clock_out';
  ELSIF v_last.action = 'break_start' THEN
    v_action := 'break_end';
  ELSE
    v_action := 'clock_out';
  END IF;

  IF v_action = 'clock_in' AND FOUND AND v_last.action = 'clock_in' THEN
    RAISE EXCEPTION 'You have already clocked in today. Clock out first.' USING errcode='42501';
  END IF;

  UPDATE public.emis_qr_tokens SET used_at = now() WHERE token_id = tok.token_id;

  v_ref := 'QR-' || to_char(now(),'YYYY') || '-' || lpad(nextval('emis_qr_evt_seq')::text, 5, '0');
  INSERT INTO public.emis_qr_events
    (reference_no, staff_id, location_id, action, token_id, qr_status, gps_status,
     latitude, longitude, accuracy, distance_m, exception_note)
  VALUES
    (v_ref, me, loc.location_id, v_action, tok.token_id, 'verified', v_gps_status,
     p_lat, p_lng, p_accuracy, v_distance, p_exception)
  RETURNING event_id INTO v_event_id;

  RETURN jsonb_build_object(
    'event_id', v_event_id,
    'reference_no', v_ref,
    'action', v_action,
    'location_name', loc.location_name,
    'qr_status', 'verified',
    'gps_status', v_gps_status,
    'distance_m', v_distance,
    'staff_id', me,
    'time', now()
  );
END $$;

REVOKE ALL ON FUNCTION public.emis_qr_register(text, text, double precision, double precision, double precision, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_qr_register(text, text, double precision, double precision, double precision, text) TO authenticated;

-- 8. RPC: emis_qr_reporting — summary + recent events
CREATE OR REPLACE FUNCTION public.emis_qr_reporting(
  p_from date DEFAULT NULL,
  p_to date DEFAULT NULL
)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='public'
AS $$
DECLARE
  me text := public.emis_current_staff_id();
  is_admin boolean;
BEGIN
  is_admin := public.emis_has_permission('system.super_admin.access')
    OR EXISTS (
      SELECT 1 FROM public.emis_staff_role_assignments r
      JOIN public.emis_staff_auth_bindings b ON b.staff_id = r.staff_id
      WHERE b.auth_user_id = auth.uid() AND b.is_active
        AND r.role_code IN ('hr_lead','system_admin')
    );

  RETURN jsonb_build_object(
    'events', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'event_id', e.event_id, 'reference_no', e.reference_no,
        'staff_id', e.staff_id, 'staff_name', s.full_name,
        'department', COALESCE(s.department_name, ''),
        'location_name', l.location_name, 'action', e.action,
        'qr_status', e.qr_status, 'gps_status', e.gps_status,
        'distance_m', e.distance_m, 'created_at', e.created_at
      ) ORDER BY e.created_at DESC)
      FROM public.emis_qr_events e
      JOIN public.emis_staff s ON s.staff_id = e.staff_id
      JOIN public.emis_qr_locations l ON l.location_id = e.location_id
      WHERE (p_from IS NULL OR e.created_at::date >= p_from)
        AND (p_to IS NULL OR e.created_at::date <= p_to)
        AND (is_admin OR e.staff_id = me)
      LIMIT 200
    ), '[]'::jsonb),
    'summary', jsonb_build_object(
      'total', (
        SELECT count(*) FROM public.emis_qr_events e
        WHERE (p_from IS NULL OR e.created_at::date >= p_from)
          AND (p_to IS NULL OR e.created_at::date <= p_to)
          AND (is_admin OR e.staff_id = me)
      ),
      'verified', (
        SELECT count(*) FROM public.emis_qr_events e
        WHERE e.qr_status = 'verified' AND e.gps_status = 'verified'
          AND (p_from IS NULL OR e.created_at::date >= p_from)
          AND (p_to IS NULL OR e.created_at::date <= p_to)
          AND (is_admin OR e.staff_id = me)
      ),
      'gps_failures', (
        SELECT count(*) FROM public.emis_qr_events e
        WHERE e.gps_status IN ('failed','missing')
          AND (p_from IS NULL OR e.created_at::date >= p_from)
          AND (p_to IS NULL OR e.created_at::date <= p_to)
          AND (is_admin OR e.staff_id = me)
      ),
      'by_location', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('location', l.location_name, 'count', c))
        FROM (
          SELECT l2.location_name, count(*) AS c
          FROM public.emis_qr_events e2
          JOIN public.emis_qr_locations l2 ON l2.location_id = e2.location_id
          WHERE (p_from IS NULL OR e2.created_at::date >= p_from)
            AND (p_to IS NULL OR e2.created_at::date <= p_to)
            AND (is_admin OR e2.staff_id = me)
          GROUP BY l2.location_name
          ORDER BY c DESC
        ) l
      ), '[]'::jsonb)
    )
  );
END $$;

REVOKE ALL ON FUNCTION public.emis_qr_reporting(date, date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_qr_reporting(date, date) TO authenticated;
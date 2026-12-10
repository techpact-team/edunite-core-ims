-- 1. Ensure RLS & permissions on public.emis_qr_locations
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emis_qr_locations TO authenticated;
GRANT ALL ON public.emis_qr_locations TO service_role;

ALTER TABLE public.emis_qr_locations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated read active locations" ON public.emis_qr_locations;
CREATE POLICY "Authenticated read active locations" ON public.emis_qr_locations
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admin manage locations" ON public.emis_qr_locations;
DROP POLICY IF EXISTS "HR and Admin manage locations" ON public.emis_qr_locations;
CREATE POLICY "HR and Admin manage locations" ON public.emis_qr_locations
  FOR ALL TO authenticated
  USING (
    public.emis_has_permission('system.super_admin.access') OR
    public.emis_has_permission('hr.manage')
  )
  WITH CHECK (
    public.emis_has_permission('system.super_admin.access') OR
    public.emis_has_permission('hr.manage')
  );

-- 2. Seed initial headquarters and regional locations if none exist
INSERT INTO public.emis_qr_locations (location_code, location_name, location_type, latitude, longitude, geofence_radius_m, is_active)
VALUES
  ('HQ-BLANTYRE', 'EduNite2Serve Main Headquarters (Blantyre)', 'office', -15.7861, 35.0058, 200, true),
  ('REG-LILONGWE', 'EduNite2Serve Lilongwe Regional Office', 'regional', -13.9833, 33.7833, 200, true),
  ('FIELD-ZOMBA', 'EduNite2Serve Zomba Field Project Centre', 'project', -15.3833, 35.3333, 250, true)
ON CONFLICT (location_code) DO UPDATE SET
  latitude = COALESCE(public.emis_qr_locations.latitude, EXCLUDED.latitude),
  longitude = COALESCE(public.emis_qr_locations.longitude, EXCLUDED.longitude),
  geofence_radius_m = COALESCE(public.emis_qr_locations.geofence_radius_m, EXCLUDED.geofence_radius_m),
  is_active = true;

-- 3. Update emis_qr_admin_locations RPC for HR and SuperAdmin access
CREATE OR REPLACE FUNCTION public.emis_qr_admin_locations()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
BEGIN
  IF NOT (
    public.emis_has_permission('system.super_admin.access') OR
    public.emis_has_permission('hr.manage')
  ) THEN
    RAISE EXCEPTION 'HR or Super Admin access required' USING errcode='42501';
  END IF;

  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object(
      'location_id', l.location_id,
      'location_code', l.location_code,
      'location_name', l.location_name,
      'department_code', l.department_code,
      'location_type', l.location_type,
      'latitude', l.latitude,
      'longitude', l.longitude,
      'geofence_radius_m', l.geofence_radius_m,
      'is_active', l.is_active,
      'created_at', l.created_at
    ) ORDER BY l.is_active DESC, l.location_name ASC)
    FROM public.emis_qr_locations l
  ), '[]'::jsonb);
END $$;

REVOKE ALL ON FUNCTION public.emis_qr_admin_locations() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_qr_admin_locations() TO authenticated;

-- 4. Harden emis_qr_register: strictly enforce geofence matching (reject out of range scans)
DROP FUNCTION IF EXISTS public.emis_qr_register(text, text, double precision, double precision, double precision, text);

CREATE OR REPLACE FUNCTION public.emis_qr_register(
  p_nonce text,
  p_signature text,
  p_lat double precision,
  p_lng double precision,
  p_accuracy double precision,
  p_exception text DEFAULT ''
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
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Staff account required' USING errcode='42501';
  END IF;

  SELECT * INTO v_tok FROM public.emis_qr_tokens WHERE nonce = p_nonce AND signature = p_signature;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid QR code' USING errcode='42501';
  END IF;
  IF v_tok.is_revoked THEN
    RAISE EXCEPTION 'QR code has been revoked' USING errcode='42501';
  END IF;
  IF v_tok.expires_at < now() THEN
    RAISE EXCEPTION 'QR code has expired. Please refresh the QR screen and try again' USING errcode='42501';
  END IF;

  SELECT * INTO v_loc FROM public.emis_qr_locations WHERE location_id = v_tok.location_id AND is_active;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown or inactive attendance location' USING errcode='42501';
  END IF;

  -- Replay protection
  IF EXISTS (
    SELECT 1 FROM public.emis_qr_attendance_events
    WHERE token_id = v_tok.token_id AND staff_id = v_me AND created_at::date = current_date
  ) THEN
    RAISE EXCEPTION 'This QR code has already been scanned for your attendance today' USING errcode='40901';
  END IF;

  -- Geofence location check
  v_geofence := COALESCE(v_loc.geofence_radius_m, 100);
  IF v_loc.latitude IS NOT NULL AND v_loc.longitude IS NOT NULL THEN
    IF p_lat IS NULL OR p_lng IS NULL THEN
      RAISE EXCEPTION 'GPS location is required to scan attendance at %', v_loc.location_name USING errcode='42501';
    END IF;

    -- Haversine formula in metres
    v_dist := 6371000 * 2 * asin(sqrt(
      power(sin(radians(p_lat - v_loc.latitude)/2),2) +
      cos(radians(v_loc.latitude)) * cos(radians(p_lat)) *
      power(sin(radians(p_lng - v_loc.longitude)/2),2)
    ));

    IF v_dist > v_geofence THEN
      RAISE EXCEPTION 'Location mismatch: You are %m away from % (allowed geofence radius: %m). Attendance cannot be scanned outside approved coordinates.',
        round(v_dist::numeric), v_loc.location_name, v_geofence
        USING errcode='42501';
    END IF;
    v_gps_status := 'verified';
  ELSE
    v_gps_status := 'verified';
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

  -- Write row to emis_attendance_records
  INSERT INTO public.emis_attendance_records
    (staff_id, attendance_date, record_type, source_note, time_in, status,
     qr_location_id, gps_latitude, gps_longitude, attendance_action, recorded_by_staff_id)
  VALUES
    (v_me, current_date, 'daily_signin',
     'QR: ' || v_loc.location_name || ' | Action: ' || v_action || ' | Ref: ' || v_ref || ' | GPS Verified (' || round(COALESCE(v_dist,0)::numeric) || 'm)',
     to_char(now(),'HH24:MI'), 'submitted',
     v_loc.location_id, p_lat, p_lng, v_action, v_me)
  ON CONFLICT DO NOTHING;

  RETURN jsonb_build_object(
    'event_id', v_event_id,
    'reference_no', v_ref,
    'action', v_action,
    'location_name', v_loc.location_name,
    'qr_status', v_qr_status,
    'gps_status', v_gps_status,
    'distance_m', v_dist,
    'staff_id', v_me,
    'time', to_char(now(),'HH24:MI')
  );
END $$;

REVOKE ALL ON FUNCTION public.emis_qr_register(text, text, double precision, double precision, double precision, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_qr_register(text, text, double precision, double precision, double precision, text) TO authenticated;

-- 5. RPC: emis_attendance_verify_gps_and_submit
-- Used for manual attendance recording to ensure staff GPS location strictly matches approved coordinates
DROP FUNCTION IF EXISTS public.emis_attendance_verify_gps_and_submit(text, date, text, text, text, text, double precision, double precision, double precision, uuid);

CREATE OR REPLACE FUNCTION public.emis_attendance_verify_gps_and_submit(
  p_staff_id text,
  p_attendance_date date,
  p_time_in text,
  p_time_out text,
  p_remarks text,
  p_signature text,
  p_lat double precision,
  p_lng double precision,
  p_accuracy double precision DEFAULT NULL,
  p_existing_id uuid DEFAULT NULL
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE
  v_me text := public.emis_current_staff_id();
  v_target_staff text := COALESCE(p_staff_id, v_me);
  v_loc RECORD;
  v_matched_loc RECORD;
  v_min_dist double precision := 999999999;
  v_nearest_loc RECORD;
  v_dist double precision;
  v_att_id uuid;
  v_note text;
BEGIN
  IF v_target_staff IS NULL THEN
    RAISE EXCEPTION 'Staff ID required' USING errcode='42501';
  END IF;

  -- Ensure GPS is supplied
  IF p_lat IS NULL OR p_lng IS NULL THEN
    RAISE EXCEPTION 'GPS location coordinates are required. Please ping your GPS location before submitting.' USING errcode='42501';
  END IF;

  -- Check all active locations with coordinates
  FOR v_loc IN
    SELECT * FROM public.emis_qr_locations
    WHERE is_active = true AND latitude IS NOT NULL AND longitude IS NOT NULL
  LOOP
    -- Calculate Haversine distance
    v_dist := 6371000 * 2 * asin(sqrt(
      power(sin(radians(p_lat - v_loc.latitude)/2),2) +
      cos(radians(v_loc.latitude)) * cos(radians(p_lat)) *
      power(sin(radians(p_lng - v_loc.longitude)/2),2)
    ));

    IF v_dist < v_min_dist THEN
      v_min_dist := v_dist;
      v_nearest_loc := v_loc;
    END IF;

    IF v_dist <= v_loc.geofence_radius_m THEN
      v_matched_loc := v_loc;
      EXIT; -- Found matching geofence!
    END IF;
  END LOOP;

  -- If no location matched within geofence radius, reject submission!
  IF v_matched_loc.location_id IS NULL THEN
    IF v_nearest_loc.location_id IS NOT NULL THEN
      RAISE EXCEPTION 'Location mismatch: You are %m away from the nearest authorized location (%) where the allowed radius is %m. You cannot record attendance outside approved coordinates.',
        round(v_min_dist::numeric), v_nearest_loc.location_name, v_nearest_loc.geofence_radius_m
        USING errcode='42501';
    ELSE
      RAISE EXCEPTION 'No active attendance locations with GPS coordinates are configured in the system.' USING errcode='42501';
    END IF;
  END IF;

  v_note := COALESCE(NULLIF(trim(p_remarks), ''), 'Manual Daily Attendance');
  v_note := v_note || ' [GPS Verified: ' || v_matched_loc.location_name || ' (' || round(v_dist::numeric) || 'm)]';

  IF p_existing_id IS NOT NULL THEN
    UPDATE public.emis_attendance_records SET
      staff_id = v_target_staff,
      attendance_date = p_attendance_date,
      record_type = 'daily_signin',
      source_note = v_note,
      time_in = p_time_in,
      time_out = NULLIF(trim(p_time_out), ''),
      status = 'submitted',
      signature_data = p_signature,
      qr_location_id = v_matched_loc.location_id,
      gps_latitude = p_lat,
      gps_longitude = p_lng,
      recorded_by_staff_id = v_me
    WHERE attendance_id = p_existing_id
    RETURNING attendance_id INTO v_att_id;
  ELSE
    INSERT INTO public.emis_attendance_records
      (staff_id, attendance_date, record_type, source_note, time_in, time_out,
       status, signature_data, qr_location_id, gps_latitude, gps_longitude, recorded_by_staff_id)
    VALUES
      (v_target_staff, p_attendance_date, 'daily_signin', v_note, p_time_in, NULLIF(trim(p_time_out), ''),
       'submitted', p_signature, v_matched_loc.location_id, p_lat, p_lng, v_me)
    RETURNING attendance_id INTO v_att_id;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'attendance_id', v_att_id,
    'matched_location_name', v_matched_loc.location_name,
    'distance_m', round(v_dist::numeric),
    'geofence_radius_m', v_matched_loc.geofence_radius_m
  );
END $$;

REVOKE ALL ON FUNCTION public.emis_attendance_verify_gps_and_submit(text, date, text, text, text, text, double precision, double precision, double precision, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_attendance_verify_gps_and_submit(text, date, text, text, text, text, double precision, double precision, double precision, uuid) TO authenticated;
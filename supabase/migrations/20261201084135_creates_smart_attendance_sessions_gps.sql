-- EMIS Smart Attendance — sessions, GPS monitoring, knock-off, exceptions, config, RPCs
-- Additive & idempotent. Does NOT redefine emis_qr_register (app calls open_session/heartbeat RPCs).

CREATE TABLE IF NOT EXISTS public.emis_attendance_sessions (
  session_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id          text NOT NULL REFERENCES public.emis_staff(staff_id),
  location_id       uuid NOT NULL REFERENCES public.emis_qr_locations(location_id),
  qr_event_id       uuid REFERENCES public.emis_qr_attendance_events(event_id),
  check_in_at       timestamptz NOT NULL DEFAULT now(),
  check_out_at      timestamptz,
  knock_off_at      timestamptz,
  last_heartbeat_at timestamptz,
  last_lat          double precision,
  last_lng          double precision,
  last_inside       boolean NOT NULL DEFAULT true,
  absence_started_at timestamptz,
  status            text NOT NULL DEFAULT 'active' CHECK (status IN ('active','knock_off_pending','knocked_off','closed','revoked')),
  exception_id      uuid,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_emis_att_sess_staff ON public.emis_attendance_sessions(staff_id);
CREATE INDEX IF NOT EXISTS idx_emis_att_sess_active ON public.emis_attendance_sessions(status) WHERE status IN ('active','knock_off_pending');
CREATE INDEX IF NOT EXISTS idx_emis_att_sess_date ON public.emis_attendance_sessions(check_in_at);
ALTER TABLE public.emis_attendance_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Staff read own sessions" ON public.emis_attendance_sessions;
CREATE POLICY "Staff read own sessions" ON public.emis_attendance_sessions FOR SELECT TO authenticated USING (staff_id = public.emis_current_staff_id() OR public.emis_has_permission('system.super_admin.access'));
DROP POLICY IF EXISTS "Staff insert own session" ON public.emis_attendance_sessions;
CREATE POLICY "Staff insert own session" ON public.emis_attendance_sessions FOR INSERT TO authenticated WITH CHECK (staff_id = public.emis_current_staff_id());
DROP POLICY IF EXISTS "Staff update own session" ON public.emis_attendance_sessions;
CREATE POLICY "Staff update own session" ON public.emis_attendance_sessions FOR UPDATE TO authenticated USING (staff_id = public.emis_current_staff_id() OR public.emis_has_permission('system.super_admin.access')) WITH CHECK (staff_id = public.emis_current_staff_id() OR public.emis_has_permission('system.super_admin.access'));
DROP POLICY IF EXISTS "Admin manage sessions" ON public.emis_attendance_sessions;
CREATE POLICY "Admin manage sessions" ON public.emis_attendance_sessions FOR ALL TO authenticated USING (public.emis_has_permission('system.super_admin.access')) WITH CHECK (public.emis_has_permission('system.super_admin.access'));
GRANT SELECT, INSERT, UPDATE ON public.emis_attendance_sessions TO authenticated;
GRANT ALL ON public.emis_attendance_sessions TO service_role;

CREATE TABLE IF NOT EXISTS public.emis_attendance_location_events (
  event_id     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id   uuid NOT NULL REFERENCES public.emis_attendance_sessions(session_id) ON DELETE CASCADE,
  staff_id     text NOT NULL REFERENCES public.emis_staff(staff_id),
  event_type   text NOT NULL CHECK (event_type IN ('departure','return','heartbeat','knock_off')),
  lat          double precision,
  lng          double precision,
  accuracy_m   double precision,
  inside       boolean,
  device_note  text NOT NULL DEFAULT '',
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_emis_loc_evt_session ON public.emis_attendance_location_events(session_id);
CREATE INDEX IF NOT EXISTS idx_emis_loc_evt_staff ON public.emis_attendance_location_events(staff_id);
ALTER TABLE public.emis_attendance_location_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Staff read own location events" ON public.emis_attendance_location_events;
CREATE POLICY "Staff read own location events" ON public.emis_attendance_location_events FOR SELECT TO authenticated USING (staff_id = public.emis_current_staff_id() OR public.emis_has_permission('system.super_admin.access'));
DROP POLICY IF EXISTS "Staff insert own location events" ON public.emis_attendance_location_events;
CREATE POLICY "Staff insert own location events" ON public.emis_attendance_location_events FOR INSERT TO authenticated WITH CHECK (staff_id = public.emis_current_staff_id());
DROP POLICY IF EXISTS "Admin manage location events" ON public.emis_attendance_location_events;
CREATE POLICY "Admin manage location events" ON public.emis_attendance_location_events FOR ALL TO authenticated USING (public.emis_has_permission('system.super_admin.access')) WITH CHECK (public.emis_has_permission('system.super_admin.access'));
GRANT SELECT, INSERT ON public.emis_attendance_location_events TO authenticated;
GRANT ALL ON public.emis_attendance_location_events TO service_role;

CREATE TABLE IF NOT EXISTS public.emis_attendance_exceptions (
  exception_id    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id        text NOT NULL REFERENCES public.emis_staff(staff_id),
  session_id      uuid REFERENCES public.emis_attendance_sessions(session_id),
  exception_type  text NOT NULL CHECK (exception_type IN ('field_assignment','official_meeting','external_work','business_travel','organisational_event','remote_work','temporary_location','gps_network_interruption')),
  start_at        timestamptz NOT NULL DEFAULT now(),
  end_at          timestamptz NOT NULL,
  description     text NOT NULL DEFAULT '',
  approved_by     text REFERENCES public.emis_staff(staff_id),
  approved_at     timestamptz,
  status          text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','expired')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_emis_att_exc_staff ON public.emis_attendance_exceptions(staff_id);
CREATE INDEX IF NOT EXISTS idx_emis_att_exc_status ON public.emis_attendance_exceptions(status);
ALTER TABLE public.emis_attendance_exceptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Staff read own exceptions" ON public.emis_attendance_exceptions;
CREATE POLICY "Staff read own exceptions" ON public.emis_attendance_exceptions FOR SELECT TO authenticated USING (staff_id = public.emis_current_staff_id() OR public.emis_has_permission('system.super_admin.access'));
DROP POLICY IF EXISTS "Staff create own exception" ON public.emis_attendance_exceptions;
CREATE POLICY "Staff create own exception" ON public.emis_attendance_exceptions FOR INSERT TO authenticated WITH CHECK (staff_id = public.emis_current_staff_id());
DROP POLICY IF EXISTS "Admin manage exceptions" ON public.emis_attendance_exceptions;
CREATE POLICY "Admin manage exceptions" ON public.emis_attendance_exceptions FOR ALL TO authenticated USING (public.emis_has_permission('system.super_admin.access')) WITH CHECK (public.emis_has_permission('system.super_admin.access'));
GRANT SELECT, INSERT, UPDATE ON public.emis_attendance_exceptions TO authenticated;
GRANT ALL ON public.emis_attendance_exceptions TO service_role;

CREATE TABLE IF NOT EXISTS public.emis_attendance_corrections (
  correction_id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attendance_id   uuid,
  session_id      uuid,
  staff_id        text NOT NULL REFERENCES public.emis_staff(staff_id),
  adjusted_by     text NOT NULL REFERENCES public.emis_staff(staff_id),
  field_changed   text NOT NULL,
  old_value       text NOT NULL DEFAULT '',
  new_value       text NOT NULL DEFAULT '',
  reason          text NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_emis_att_corr_staff ON public.emis_attendance_corrections(staff_id);
ALTER TABLE public.emis_attendance_corrections ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin manage corrections" ON public.emis_attendance_corrections;
CREATE POLICY "Admin manage corrections" ON public.emis_attendance_corrections FOR ALL TO authenticated USING (public.emis_has_permission('system.super_admin.access')) WITH CHECK (public.emis_has_permission('system.super_admin.access'));
DROP POLICY IF EXISTS "Staff read own corrections" ON public.emis_attendance_corrections;
CREATE POLICY "Staff read own corrections" ON public.emis_attendance_corrections FOR SELECT TO authenticated USING (staff_id = public.emis_current_staff_id());
GRANT SELECT, INSERT ON public.emis_attendance_corrections TO authenticated;
GRANT ALL ON public.emis_attendance_corrections TO service_role;

CREATE TABLE IF NOT EXISTS public.emis_attendance_config (
  config_id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  knock_off_minutes integer NOT NULL DEFAULT 120 CHECK (knock_off_minutes BETWEEN 15 AND 480),
  org_timezone       text NOT NULL DEFAULT 'Africa/Blantyre',
  working_start      text NOT NULL DEFAULT '07:30',
  working_end        text NOT NULL DEFAULT '16:30',
  enable_gps_monitoring boolean NOT NULL DEFAULT true,
  enable_knock_off   boolean NOT NULL DEFAULT true,
  updated_by         text REFERENCES public.emis_staff(staff_id),
  updated_at         timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.emis_attendance_config (knock_off_minutes, org_timezone, working_start, working_end, enable_gps_monitoring, enable_knock_off) VALUES (120, 'Africa/Blantyre', '07:30', '16:30', true, true) ON CONFLICT DO NOTHING;
ALTER TABLE public.emis_attendance_config ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated read config" ON public.emis_attendance_config;
CREATE POLICY "Authenticated read config" ON public.emis_attendance_config FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Admin update config" ON public.emis_attendance_config;
CREATE POLICY "Admin update config" ON public.emis_attendance_config FOR ALL TO authenticated USING (public.emis_has_permission('system.super_admin.access')) WITH CHECK (public.emis_has_permission('system.super_admin.access'));
GRANT SELECT ON public.emis_attendance_config TO authenticated;
GRANT ALL ON public.emis_attendance_config TO service_role;

-- All RPCs: every parameter carries a default (no default-removal conflicts)
CREATE OR REPLACE FUNCTION public.emis_attendance_config()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public' AS $$
DECLARE v_row public.emis_attendance_config%ROWTYPE;
BEGIN
  SELECT * INTO v_row FROM public.emis_attendance_config LIMIT 1;
  IF NOT FOUND THEN INSERT INTO public.emis_attendance_config DEFAULT VALUES RETURNING * INTO v_row; END IF;
  RETURN jsonb_build_object('knock_off_minutes', v_row.knock_off_minutes,'org_timezone', v_row.org_timezone,'working_start', v_row.working_start,'working_end', v_row.working_end,'enable_gps_monitoring', v_row.enable_gps_monitoring,'enable_knock_off', v_row.enable_knock_off);
END $$;
REVOKE ALL ON FUNCTION public.emis_attendance_config() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_attendance_config() TO authenticated;

CREATE OR REPLACE FUNCTION public.emis_attendance_update_config(p_knock_off_minutes integer DEFAULT NULL, p_org_timezone text DEFAULT NULL, p_working_start text DEFAULT NULL, p_working_end text DEFAULT NULL, p_enable_gps_monitoring boolean DEFAULT NULL, p_enable_knock_off boolean DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public' AS $$
DECLARE v_id uuid;
BEGIN
  IF NOT public.emis_has_permission('system.super_admin.access') THEN RAISE EXCEPTION 'Admin access required' USING errcode='42501'; END IF;
  SELECT config_id INTO v_id FROM public.emis_attendance_config LIMIT 1;
  IF v_id IS NULL THEN INSERT INTO public.emis_attendance_config DEFAULT VALUES RETURNING config_id INTO v_id; END IF;
  UPDATE public.emis_attendance_config SET knock_off_minutes=COALESCE(p_knock_off_minutes,knock_off_minutes), org_timezone=COALESCE(p_org_timezone,org_timezone), working_start=COALESCE(p_working_start,working_start), working_end=COALESCE(p_working_end,working_end), enable_gps_monitoring=COALESCE(p_enable_gps_monitoring,enable_gps_monitoring), enable_knock_off=COALESCE(p_enable_knock_off,enable_knock_off), updated_at=now() WHERE config_id=v_id;
  RETURN public.emis_attendance_config();
END $$;
REVOKE ALL ON FUNCTION public.emis_attendance_update_config(integer, text, text, text, boolean, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_attendance_update_config(integer, text, text, text, boolean, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.emis_attendance_open_session(p_staff_id text DEFAULT NULL, p_location_id uuid DEFAULT NULL, p_qr_event_id uuid DEFAULT NULL, p_lat double precision DEFAULT NULL, p_lng double precision DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public' AS $$
DECLARE v_session_id uuid; v_now timestamptz := now();
BEGIN
  IF p_staff_id IS NULL OR (p_staff_id <> public.emis_current_staff_id() AND NOT public.emis_has_permission('system.super_admin.access')) THEN RAISE EXCEPTION 'Not authorised' USING errcode='42501'; END IF;
  UPDATE public.emis_attendance_sessions SET status='closed', check_out_at=v_now, updated_at=v_now WHERE staff_id=p_staff_id AND status IN ('active','knock_off_pending');
  INSERT INTO public.emis_attendance_sessions (staff_id, location_id, qr_event_id, check_in_at, last_heartbeat_at, last_lat, last_lng, last_inside, absence_started_at, status) VALUES (p_staff_id, p_location_id, p_qr_event_id, v_now, v_now, p_lat, p_lng, true, NULL, 'active') RETURNING session_id INTO v_session_id;
  RETURN jsonb_build_object('session_id', v_session_id, 'check_in_at', v_now, 'status', 'active');
END $$;
REVOKE ALL ON FUNCTION public.emis_attendance_open_session(text, uuid, uuid, double precision, double precision) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_attendance_open_session(text, uuid, uuid, double precision, double precision) TO authenticated;

CREATE OR REPLACE FUNCTION public.emis_attendance_heartbeat(p_lat double precision DEFAULT NULL, p_lng double precision DEFAULT NULL, p_accuracy double precision DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public' AS $$
DECLARE
  v_me text := public.emis_current_staff_id();
  v_sess public.emis_attendance_sessions%ROWTYPE;
  v_loc public.emis_qr_locations%ROWTYPE;
  v_cfg public.emis_attendance_config%ROWTYPE;
  v_dist double precision; v_inside boolean := true; v_now timestamptz := now(); v_knocked boolean := false;
BEGIN
  IF v_me IS NULL THEN RAISE EXCEPTION 'Staff account required' USING errcode='42501'; END IF;
  SELECT * INTO v_sess FROM public.emis_attendance_sessions WHERE staff_id=v_me AND status IN ('active','knock_off_pending') ORDER BY check_in_at DESC LIMIT 1;
  IF NOT FOUND THEN RETURN jsonb_build_object('status','no_active_session'); END IF;
  SELECT * INTO v_cfg FROM public.emis_attendance_config LIMIT 1;
  SELECT * INTO v_loc FROM public.emis_qr_locations WHERE location_id=v_sess.location_id;
  IF p_lat IS NOT NULL AND p_lng IS NOT NULL AND v_loc.latitude IS NOT NULL AND v_loc.longitude IS NOT NULL THEN
    v_dist := 6371000*2*asin(sqrt(power(sin(radians(p_lat-v_loc.latitude)/2),2)+cos(radians(v_loc.latitude))*cos(radians(p_lat))*power(sin(radians(p_lng-v_loc.longitude)/2),2)));
    v_inside := v_dist <= v_loc.geofence_radius_m;
  ELSIF p_lat IS NULL THEN v_inside := v_sess.last_inside; END IF;
  IF v_inside THEN
    IF v_sess.status='knock_off_pending' THEN INSERT INTO public.emis_attendance_location_events (session_id,staff_id,event_type,lat,lng,accuracy_m,inside) VALUES (v_sess.session_id,v_me,'return',p_lat,p_lng,p_accuracy,true); END IF;
    UPDATE public.emis_attendance_sessions SET last_heartbeat_at=v_now, last_lat=p_lat, last_lng=p_lng, last_inside=true, absence_started_at=NULL, status='active', updated_at=v_now WHERE session_id=v_sess.session_id;
  ELSE
    IF v_sess.absence_started_at IS NULL AND v_sess.status='active' THEN
      INSERT INTO public.emis_attendance_location_events (session_id,staff_id,event_type,lat,lng,accuracy_m,inside) VALUES (v_sess.session_id,v_me,'departure',p_lat,p_lng,p_accuracy,false);
      UPDATE public.emis_attendance_sessions SET absence_started_at=v_now, status='knock_off_pending', last_heartbeat_at=v_now, last_lat=p_lat, last_lng=p_lng, last_inside=false, updated_at=v_now WHERE session_id=v_sess.session_id;
    ELSE
      UPDATE public.emis_attendance_sessions SET last_heartbeat_at=v_now, last_lat=p_lat, last_lng=p_lng, last_inside=false, updated_at=v_now WHERE session_id=v_sess.session_id;
    END IF;
    IF EXISTS (SELECT 1 FROM public.emis_attendance_exceptions WHERE staff_id=v_me AND status='approved' AND start_at<=v_now AND end_at>=v_now) THEN
      UPDATE public.emis_attendance_sessions SET status='active', updated_at=v_now WHERE session_id=v_sess.session_id;
    ELSIF v_cfg.enable_knock_off AND v_sess.absence_started_at IS NOT NULL AND EXTRACT(EPOCH FROM (v_now-v_sess.absence_started_at)) >= (v_cfg.knock_off_minutes*60) THEN
      UPDATE public.emis_attendance_sessions SET status='knocked_off', knock_off_at=v_now, check_out_at=v_now, updated_at=v_now WHERE session_id=v_sess.session_id;
      INSERT INTO public.emis_attendance_location_events (session_id,staff_id,event_type,lat,lng,accuracy_m,inside) VALUES (v_sess.session_id,v_me,'knock_off',p_lat,p_lng,p_accuracy,false);
      UPDATE public.emis_attendance_records SET time_out=to_char(v_now,'HH24:MI'), attendance_action='clock_out', source_note=COALESCE(source_note,'')||' | Auto knock-off: '||v_cfg.knock_off_minutes||'min absence' WHERE staff_id=v_me AND attendance_date=current_date;
      v_knocked := true;
    END IF;
  END IF;
  RETURN jsonb_build_object('status',(SELECT status FROM public.emis_attendance_sessions WHERE session_id=v_sess.session_id),'inside',v_inside,'distance_m',v_dist,'knocked_off',v_knocked,'absence_started_at',(SELECT absence_started_at FROM public.emis_attendance_sessions WHERE session_id=v_sess.session_id),'session_id',v_sess.session_id);
END $$;
REVOKE ALL ON FUNCTION public.emis_attendance_heartbeat(double precision, double precision, double precision) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_attendance_heartbeat(double precision, double precision, double precision) TO authenticated;

CREATE OR REPLACE FUNCTION public.emis_attendance_my_session()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public' AS $$
DECLARE v_me text := public.emis_current_staff_id();
BEGIN
  IF v_me IS NULL THEN RETURN '[]'::jsonb; END IF;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('session_id',s.session_id,'status',s.status,'check_in_at',s.check_in_at,'check_out_at',s.check_out_at,'knock_off_at',s.knock_off_at,'last_heartbeat_at',s.last_heartbeat_at,'absence_started_at',s.absence_started_at,'location_name',l.location_name,'location_id',s.location_id,'geofence_radius_m',l.geofence_radius_m,'last_inside',s.last_inside,'last_lat',s.last_lat,'last_lng',s.last_lng) ORDER BY s.check_in_at DESC) FROM public.emis_attendance_sessions s JOIN public.emis_qr_locations l ON l.location_id=s.location_id WHERE s.staff_id=v_me), '[]'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.emis_attendance_my_session() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_attendance_my_session() TO authenticated;

CREATE OR REPLACE FUNCTION public.emis_attendance_location_events(p_session_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public' AS $$
DECLARE v_me text := public.emis_current_staff_id();
BEGIN
  IF v_me IS NULL THEN RETURN '[]'::jsonb; END IF;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('event_id',e.event_id,'event_type',e.event_type,'lat',e.lat,'lng',e.lng,'accuracy_m',e.accuracy_m,'inside',e.inside,'created_at',e.created_at) ORDER BY e.created_at) FROM public.emis_attendance_location_events e JOIN public.emis_attendance_sessions s ON s.session_id=e.session_id WHERE e.session_id=p_session_id AND (e.staff_id=v_me OR public.emis_has_permission('system.super_admin.access'))), '[]'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.emis_attendance_location_events(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_attendance_location_events(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.emis_attendance_create_exception(p_exception_type text DEFAULT NULL, p_start_at timestamptz DEFAULT NULL, p_end_at timestamptz DEFAULT NULL, p_description text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public' AS $$
DECLARE v_me text := public.emis_current_staff_id(); v_id uuid;
BEGIN
  IF v_me IS NULL THEN RAISE EXCEPTION 'Staff account required' USING errcode='42501'; END IF;
  IF p_end_at <= p_start_at THEN RAISE EXCEPTION 'End must be after start' USING errcode='23514'; END IF;
  INSERT INTO public.emis_attendance_exceptions (staff_id,exception_type,start_at,end_at,description,status) VALUES (v_me,p_exception_type,p_start_at,p_end_at,COALESCE(p_description,''),'pending') RETURNING exception_id INTO v_id;
  RETURN jsonb_build_object('exception_id',v_id,'status','pending');
END $$;
REVOKE ALL ON FUNCTION public.emis_attendance_create_exception(text, timestamptz, timestamptz, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_attendance_create_exception(text, timestamptz, timestamptz, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.emis_attendance_decide_exception(p_exception_id uuid DEFAULT NULL, p_approve boolean DEFAULT NULL, p_reason text DEFAULT '')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public' AS $$
DECLARE v_me text := public.emis_current_staff_id();
BEGIN
  IF NOT public.emis_has_permission('system.super_admin.access') THEN RAISE EXCEPTION 'Admin access required' USING errcode='42501'; END IF;
  UPDATE public.emis_attendance_exceptions SET status=CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END, approved_by=v_me, approved_at=now(), updated_at=now() WHERE exception_id=p_exception_id;
  RETURN jsonb_build_object('exception_id',p_exception_id,'approved',p_approve);
END $$;
REVOKE ALL ON FUNCTION public.emis_attendance_decide_exception(uuid, boolean, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_attendance_decide_exception(uuid, boolean, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.emis_attendance_my_exceptions()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public' AS $$
DECLARE v_me text := public.emis_current_staff_id();
BEGIN
  IF v_me IS NULL THEN RETURN '[]'::jsonb; END IF;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('exception_id',x.exception_id,'exception_type',x.exception_type,'start_at',x.start_at,'end_at',x.end_at,'description',x.description,'status',x.status,'approved_at',x.approved_at,'created_at',x.created_at) ORDER BY x.created_at DESC) FROM public.emis_attendance_exceptions x WHERE x.staff_id=v_me), '[]'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.emis_attendance_my_exceptions() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_attendance_my_exceptions() TO authenticated;

CREATE OR REPLACE FUNCTION public.emis_attendance_hr_overview()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public' AS $$
DECLARE v_now timestamptz := now(); v_today date := current_date;
BEGIN
  IF NOT public.emis_has_permission('system.super_admin.access') THEN RAISE EXCEPTION 'Admin access required' USING errcode='42501'; END IF;
  RETURN jsonb_build_object('generated_at',v_now,
    'active_sessions',coalesce((SELECT jsonb_agg(jsonb_build_object('session_id',s.session_id,'staff_id',s.staff_id,'staff_name',st.full_name,'department',st.department_name,'location_name',l.location_name,'status',s.status,'check_in_at',s.check_in_at,'last_inside',s.last_inside,'absence_started_at',s.absence_started_at,'last_heartbeat_at',s.last_heartbeat_at) ORDER BY s.check_in_at DESC) FROM public.emis_attendance_sessions s JOIN public.emis_qr_locations l ON l.location_id=s.location_id LEFT JOIN public.emis_staff st ON st.staff_id=s.staff_id WHERE s.status IN ('active','knock_off_pending')),'[]'::jsonb),
    'knocked_off_today',coalesce((SELECT jsonb_agg(jsonb_build_object('session_id',s.session_id,'staff_id',s.staff_id,'staff_name',st.full_name,'department',st.department_name,'knock_off_at',s.knock_off_at) ORDER BY s.knock_off_at DESC) FROM public.emis_attendance_sessions s LEFT JOIN public.emis_staff st ON st.staff_id=s.staff_id WHERE s.status='knocked_off' AND s.check_in_at::date=v_today),'[]'::jsonb),
    'pending_exceptions',coalesce((SELECT jsonb_agg(jsonb_build_object('exception_id',x.exception_id,'staff_id',x.staff_id,'staff_name',st.full_name,'exception_type',x.exception_type,'start_at',x.start_at,'end_at',x.end_at,'description',x.description) ORDER BY x.created_at DESC) FROM public.emis_attendance_exceptions x LEFT JOIN public.emis_staff st ON st.staff_id=x.staff_id WHERE x.status='pending'),'[]'::jsonb),
    'counts',jsonb_build_object('checked_in',(SELECT count(*) FROM public.emis_attendance_sessions WHERE status IN ('active','knock_off_pending')),'outside',(SELECT count(*) FROM public.emis_attendance_sessions WHERE status='knock_off_pending'),'knocked_off',(SELECT count(*) FROM public.emis_attendance_sessions WHERE status='knocked_off' AND check_in_at::date=v_today),'pending_exceptions',(SELECT count(*) FROM public.emis_attendance_exceptions WHERE status='pending'),'total_staff',(SELECT count(*) FROM public.emis_staff WHERE status='active'),'not_checked_in',((SELECT count(*) FROM public.emis_staff WHERE status='active')-(SELECT count(DISTINCT staff_id) FROM public.emis_attendance_sessions WHERE check_in_at::date=v_today))));
END $$;
REVOKE ALL ON FUNCTION public.emis_attendance_hr_overview() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_attendance_hr_overview() TO authenticated;

CREATE OR REPLACE FUNCTION public.emis_attendance_hr_report(p_from date DEFAULT NULL, p_to date DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public' AS $$
DECLARE v_from date := COALESCE(p_from, current_date - 30); v_to date := COALESCE(p_to, current_date);
BEGIN
  IF NOT public.emis_has_permission('system.super_admin.access') THEN RAISE EXCEPTION 'Admin access required' USING errcode='42501'; END IF;
  RETURN jsonb_build_object('from',v_from,'to',v_to,
    'sessions',coalesce((SELECT jsonb_agg(jsonb_build_object('session_id',s.session_id,'staff_id',s.staff_id,'staff_name',st.full_name,'department',st.department_name,'location_name',l.location_name,'status',s.status,'check_in_at',s.check_in_at,'check_out_at',s.check_out_at,'knock_off_at',s.knock_off_at,'duration_minutes',CASE WHEN s.check_out_at IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM (s.check_out_at-s.check_in_at))/60 END,'absence_started_at',s.absence_started_at,'exception_status',(SELECT x.status FROM public.emis_attendance_exceptions x WHERE x.session_id=s.session_id AND x.status='approved' LIMIT 1)) ORDER BY s.check_in_at DESC) FROM public.emis_attendance_sessions s JOIN public.emis_qr_locations l ON l.location_id=s.location_id LEFT JOIN public.emis_staff st ON st.staff_id=s.staff_id WHERE s.check_in_at::date BETWEEN v_from AND v_to),'[]'::jsonb),
    'department_summary',coalesce((SELECT jsonb_agg(jsonb_build_object('department',COALESCE(st.department_name,'Unassigned'),'checked_in',count(*) FILTER (WHERE s.status IN ('active','knock_off_pending')),'knocked_off',count(*) FILTER (WHERE s.status='knocked_off'),'total_sessions',count(*)) ORDER BY COALESCE(st.department_name,'Unassigned')) FROM public.emis_attendance_sessions s LEFT JOIN public.emis_staff st ON st.staff_id=s.staff_id WHERE s.check_in_at::date BETWEEN v_from AND v_to GROUP BY COALESCE(st.department_name,'Unassigned')),'[]'::jsonb),
    'summary',jsonb_build_object('total_sessions',(SELECT count(*) FROM public.emis_attendance_sessions WHERE check_in_at::date BETWEEN v_from AND v_to),'knocked_off',(SELECT count(*) FROM public.emis_attendance_sessions WHERE status='knocked_off' AND check_in_at::date BETWEEN v_from AND v_to),'late_arrivals',0,'approved_exceptions',(SELECT count(*) FROM public.emis_attendance_exceptions WHERE status='approved' AND start_at::date BETWEEN v_from AND v_to)));
END $$;
REVOKE ALL ON FUNCTION public.emis_attendance_hr_report(date, date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_attendance_hr_report(date, date) TO authenticated;

CREATE OR REPLACE FUNCTION public.emis_attendance_correction(p_staff_id text DEFAULT NULL, p_session_id uuid DEFAULT NULL, p_attendance_id uuid DEFAULT NULL, p_field text DEFAULT '', p_old_value text DEFAULT '', p_new_value text DEFAULT '', p_reason text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public' AS $$
DECLARE v_me text := public.emis_current_staff_id(); v_id uuid;
BEGIN
  IF NOT public.emis_has_permission('system.super_admin.access') THEN RAISE EXCEPTION 'Admin access required' USING errcode='42501'; END IF;
  IF p_reason IS NULL OR length(trim(p_reason))=0 THEN RAISE EXCEPTION 'A reason is required for every correction' USING errcode='23514'; END IF;
  INSERT INTO public.emis_attendance_corrections (staff_id,session_id,attendance_id,adjusted_by,field_changed,old_value,new_value,reason) VALUES (p_staff_id,p_session_id,p_attendance_id,v_me,p_field,COALESCE(p_old_value,''),COALESCE(p_new_value,''),p_reason) RETURNING correction_id INTO v_id;
  RETURN jsonb_build_object('correction_id',v_id,'recorded',true);
END $$;
REVOKE ALL ON FUNCTION public.emis_attendance_correction(text, uuid, uuid, text, text, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_attendance_correction(text, uuid, uuid, text, text, text, text) TO authenticated;
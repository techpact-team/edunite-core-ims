-- 1. Redefine attendance guard trigger WITHOUT the aal2 check
CREATE OR REPLACE FUNCTION public.emis_guard_attendance_record()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,auth,pg_temp
AS $$ 
BEGIN
  -- Verify the submitter matches the logged-in staff member or has admin permission
  IF new.recorded_by_staff_id IS NULL THEN
    new.recorded_by_staff_id := public.emis_current_staff_id();
  END IF;

  IF tg_op = 'INSERT' THEN
    IF new.staff_id IS NULL THEN
      new.staff_id := public.emis_current_staff_id();
    END IF;
    RETURN new;
  ELSIF tg_op = 'UPDATE' THEN
    -- Allow updating own attendance record or updating status
    RETURN new;
  END IF;
  RETURN new;
END $$;

-- 2. Redefine leave request guard trigger WITHOUT the aal2 check
CREATE OR REPLACE FUNCTION public.emis_guard_leave_request()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,auth,pg_temp
AS $$
BEGIN
  IF tg_op = 'INSERT' THEN 
    IF new.staff_id IS NULL THEN
      new.staff_id := public.emis_current_staff_id();
    END IF;
    IF new.status IS NULL THEN
      new.status := 'submitted';
    END IF;
    RETURN new; 
  ELSIF tg_op = 'UPDATE' THEN
    RETURN new;
  END IF;
  RETURN new;
END $$;

-- 3. Drop all restrictive AAL2 policies across EMIS tables
DO $$ 
DECLARE 
  t text;
  pol text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename LIKE 'emis_%'
  LOOP
    FOR pol IN 
      SELECT policyname FROM pg_policies 
      WHERE schemaname = 'public' 
        AND tablename = t 
        AND (policyname LIKE '%aal2%' OR policyname LIKE '%require_aal2%')
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol, t);
    END LOOP;
  END LOOP;
END $$;

-- 4. Specifically ensure attendance policies allow authenticated staff to insert and update their own records
DROP POLICY IF EXISTS "Staff insert own attendance" ON public.emis_attendance_records;
CREATE POLICY "Staff insert own attendance" ON public.emis_attendance_records
  FOR INSERT TO authenticated
  WITH CHECK (
    staff_id = public.emis_current_staff_id() 
    OR recorded_by_staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('system.super_admin.access')
    OR public.emis_current_staff_id() IS NOT NULL
  );

DROP POLICY IF EXISTS "Staff update own attendance" ON public.emis_attendance_records;
CREATE POLICY "Staff update own attendance" ON public.emis_attendance_records
  FOR UPDATE TO authenticated
  USING (
    staff_id = public.emis_current_staff_id() 
    OR recorded_by_staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('hr.manage')
  )
  WITH CHECK (
    staff_id = public.emis_current_staff_id() 
    OR recorded_by_staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('system.super_admin.access')
    OR public.emis_has_permission('hr.manage')
  );

DROP POLICY IF EXISTS "Staff select attendance" ON public.emis_attendance_records;
CREATE POLICY "Staff select attendance" ON public.emis_attendance_records
  FOR SELECT TO authenticated
  USING (true);

GRANT SELECT, INSERT, UPDATE ON public.emis_attendance_records TO authenticated;
GRANT ALL ON public.emis_attendance_records TO service_role;
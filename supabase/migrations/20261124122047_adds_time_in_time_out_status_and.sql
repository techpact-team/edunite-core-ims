-- Add columns needed by the digital attendance form (Staff Daily Attendance with signature)
ALTER TABLE public.emis_attendance_records
  ADD COLUMN IF NOT EXISTS time_in text,
  ADD COLUMN IF NOT EXISTS time_out text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('draft', 'submitted', 'reviewed', 'returned', 'resubmitted')),
  ADD COLUMN IF NOT EXISTS signature_data text;

-- Index for quick lookup of a staff member's attendance on a given date
CREATE INDEX IF NOT EXISTS idx_emis_attendance_staff_date
  ON public.emis_attendance_records (staff_id, attendance_date);

-- Allow staff to insert their own attendance records
DROP POLICY IF EXISTS "Staff insert own attendance" ON public.emis_attendance_records;
CREATE POLICY "Staff insert own attendance" ON public.emis_attendance_records
  FOR INSERT TO authenticated
  WITH CHECK (staff_id = public.emis_current_staff_id());

-- Allow staff to update their own non-reviewed attendance records
DROP POLICY IF EXISTS "Staff update own draft attendance" ON public.emis_attendance_records;
CREATE POLICY "Staff update own draft attendance" ON public.emis_attendance_records
  FOR UPDATE TO authenticated
  USING (
    staff_id = public.emis_current_staff_id()
    AND COALESCE(status, 'submitted') IN ('draft', 'submitted', 'returned', 'resubmitted')
  );

-- Allow HR managers to review/update attendance
DROP POLICY IF EXISTS "HR manage attendance" ON public.emis_attendance_records;
CREATE POLICY "HR manage attendance" ON public.emis_attendance_records
  FOR UPDATE TO authenticated
  USING (public.emis_has_permission('hr.manage'));

-- Allow Super Admin to manage attendance
DROP POLICY IF EXISTS "Super Admin manage attendance" ON public.emis_attendance_records;
CREATE POLICY "Super Admin manage attendance" ON public.emis_attendance_records
  FOR ALL TO authenticated
  USING (public.emis_has_permission('system.super_admin.access'))
  WITH CHECK (public.emis_has_permission('system.super_admin.access'));

-- Ensure staff can read their own attendance records
DROP POLICY IF EXISTS "Staff read own attendance" ON public.emis_attendance_records;
CREATE POLICY "Staff read own attendance" ON public.emis_attendance_records
  FOR SELECT TO authenticated
  USING (
    staff_id = public.emis_current_staff_id()
    OR public.emis_has_permission('hr.manage')
    OR public.emis_has_permission('system.super_admin.access')
  );
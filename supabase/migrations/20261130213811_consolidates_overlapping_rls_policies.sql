-- Drop redundant auto-generated policies on emis_attendance_records
-- that duplicate the named, security-hardened policies.
DROP POLICY IF EXISTS "emis_attendance_record_insert" ON public.emis_attendance_records;
DROP POLICY IF EXISTS "emis_attendance_self_read" ON public.emis_attendance_records;
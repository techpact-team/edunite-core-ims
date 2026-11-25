-- The staff-submission tables (leave requests, HR requests, attendance records)
-- had RLS policies but NO table-level GRANTs to the authenticated role.
-- Without a GRANT, RLS policies never get a chance to run — every
-- INSERT/SELECT/UPDATE from the browser client is silently rejected,
-- so staff submissions never persisted. This restores the missing grants.

-- Leave requests: staff insert + read own; HR/admin update via RLS
GRANT SELECT, INSERT, UPDATE ON public.emis_leave_requests TO authenticated;
GRANT ALL ON public.emis_leave_requests TO service_role;

-- HR requests: staff insert + read own; admin update via RLS
GRANT SELECT, INSERT, UPDATE ON public.emis_hr_requests TO authenticated;
GRANT ALL ON public.emis_hr_requests TO service_role;

-- Attendance records: staff insert + read own; HR/admin review via RLS
GRANT SELECT, INSERT, UPDATE ON public.emis_attendance_records TO authenticated;
GRANT ALL ON public.emis_attendance_records TO service_role;
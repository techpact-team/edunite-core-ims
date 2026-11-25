-- Ensure both HR RPCs are callable by authenticated (browser client) and
-- service_role (admin/maintenance). Earlier migrations only granted to
-- authenticated; the service role also needs execute for admin tooling.
GRANT EXECUTE ON FUNCTION public.emis_hr_workspace() TO authenticated;
GRANT EXECUTE ON FUNCTION public.emis_hr_workspace() TO service_role;

GRANT EXECUTE ON FUNCTION public.emis_hr_save(text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.emis_hr_save(text, jsonb) TO service_role;

-- Also allow the HR Lead (STF-002) to read attendance, leave and HR
-- requests rows that belong to other staff. The RLS policies gate these
-- on the hr.manage permission, which is already granted to STF-002.
GRANT SELECT ON public.emis_attendance_records TO authenticated;
GRANT SELECT ON public.emis_leave_requests TO authenticated;
GRANT SELECT ON public.emis_hr_requests TO authenticated;
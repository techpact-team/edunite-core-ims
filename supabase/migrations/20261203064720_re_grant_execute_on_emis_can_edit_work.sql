-- Re-grant EXECUTE on the scoped work-permission helper functions to
-- `authenticated`. They are SECURITY DEFINER and invoked by active RLS
-- policies (emis_work_items UPDATE, emis_work_evidence INSERT, and the
-- emis-evidence storage bucket INSERT policy). A prior migration revoked
-- EXECUTE from authenticated too broadly; the policies still call these
-- functions, so every authenticated operation on those tables failed with
-- "permission denied for function emis_can_edit_work_id". Granting EXECUTE
-- only lets the caller invoke the function — it does not widen the access
-- the SECURITY DEFINER body grants.

grant execute on function public.emis_can_edit_work_id(uuid) to authenticated;
grant execute on function public.emis_can_read_work_id(uuid) to authenticated;
grant execute on function public.emis_can_read_work(text, text, text, text, text, text) to authenticated;
grant execute on function public.emis_can_edit_work(text, text, text, text, text, text) to authenticated;
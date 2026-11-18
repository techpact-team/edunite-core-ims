-- Trigger-only SECURITY DEFINER functions: revoke EXECUTE from all roles.
revoke execute on function public.emis_guard_work_change() from public, anon, authenticated;
revoke execute on function public.emis_record_work_history() from public, anon, authenticated;
revoke execute on function public.emis_notify_work_handoff() from public, anon, authenticated;

-- RLS-policy helper functions: keep EXECUTE for authenticated (policies are
-- TO authenticated), revoke from public and anon.
revoke execute on function public.emis_current_staff_id() from public, anon;
revoke execute on function public.emis_current_dashboard_key() from public, anon;
revoke execute on function public.emis_has_permission(text, text, text, text) from public, anon;
revoke execute on function public.emis_can_create_work(text, text, text) from public, anon;
revoke execute on function public.emis_can_read_work(text, text, text, text, text, text) from public, anon;
revoke execute on function public.emis_can_edit_work(text, text, text, text, text, text) from public, anon;
revoke execute on function public.emis_can_read_work_id(uuid) from public, anon;
revoke execute on function public.emis_can_edit_work_id(uuid) from public, anon;
revoke execute on function public.emis_mark_notification_read(uuid) from public, anon;
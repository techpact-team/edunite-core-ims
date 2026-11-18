-- Trigger-only SECURITY DEFINER functions: revoke from all roles.
revoke execute on function public.emis_guard_application_change() from public, anon, authenticated;
revoke execute on function public.emis_record_application_history() from public, anon, authenticated;
revoke execute on function public.emis_share_recruitment_with_john() from public, anon, authenticated;
revoke execute on function public.emis_guard_learner_case() from public, anon, authenticated;

-- RPC functions called by the app with the signed-in user's token: they
-- verify permissions internally, so keep EXECUTE for authenticated and
-- revoke from public/anon only. The remaining advisor warning for
-- authenticated is expected and acceptable.
revoke execute on function public.emis_update_application(uuid, text, text, integer) from public, anon;
revoke execute on function public.emis_record_enrollment_decision(uuid, text, text, uuid) from public, anon;
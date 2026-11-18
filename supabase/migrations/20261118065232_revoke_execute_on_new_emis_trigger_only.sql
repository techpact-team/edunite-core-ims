-- Trigger-only SECURITY DEFINER functions: revoke from all roles.
revoke execute on function public.emis_guard_learner_case() from public, anon, authenticated;
revoke execute on function public.emis_notify_learner_case_assignment() from public, anon, authenticated;
revoke execute on function public.emis_guard_technical_referral() from public, anon, authenticated;
revoke execute on function public.emis_notify_technical_referral() from public, anon, authenticated;
revoke execute on function public.emis_guard_enterprise_request() from public, anon, authenticated;
revoke execute on function public.emis_notify_enterprise_handoff() from public, anon, authenticated;
revoke execute on function public.emis_sync_enterprise_financial_status() from public, anon, authenticated;
revoke execute on function public.emis_guard_programme_activity() from public, anon, authenticated;
revoke execute on function public.emis_notify_programme_submission() from public, anon, authenticated;

-- RPC function called by the app with the signed-in user's token: it
-- verifies permissions internally, so keep EXECUTE for authenticated and
-- revoke from public/anon only. The remaining advisor warning for
-- authenticated is expected and acceptable.
revoke execute on function public.emis_link_enterprise_financial_request(uuid, uuid, integer) from public, anon;
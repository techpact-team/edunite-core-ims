-- Trigger-only function: revoke from all roles.
revoke execute on function public.emis_guard_financial_request() from public, anon, authenticated;

-- RPC function called by the app with the signed-in user's token: it
-- verifies permissions internally, so keep EXECUTE for authenticated and
-- revoke from public/anon only. The remaining advisor warning for
-- authenticated is expected and acceptable.
revoke execute on function public.emis_record_financial_action(uuid, text, text, uuid, integer, text) from public, anon;
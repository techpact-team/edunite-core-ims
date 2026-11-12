-- next_record_reference is called from server functions, not RLS policies,
-- so authenticated does not need EXECUTE on it. has_role stays callable by
-- authenticated (policies use it).
REVOKE EXECUTE ON FUNCTION public.next_record_reference(text, text, int) FROM authenticated;
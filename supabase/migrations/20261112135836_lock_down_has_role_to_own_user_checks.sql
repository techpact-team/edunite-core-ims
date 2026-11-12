-- Harden public.has_role so it cannot be used to probe OTHER users' roles
-- via the public REST RPC endpoint, while keeping it usable from RLS policies.
-- All internal RLS calls pass auth.uid() as _user_id; the new guard requires
-- _user_id = auth.uid(), so a REST call with an arbitrary user_id always returns false.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
      AND _user_id = auth.uid()
  )
$$;

-- Revoke default PUBLIC execute and anonymous access; restrict to authenticated + service_role.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO service_role;
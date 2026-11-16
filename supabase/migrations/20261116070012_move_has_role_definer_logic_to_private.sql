-- Move the SECURITY DEFINER role-check logic out of the API-exposed public
-- schema into a non-exposed private schema, and replace the public helper
-- with a SECURITY INVOKER wrapper that blocks cross-user probing and
-- delegates to private.has_role. This clears the security advisor warning
-- (no SECURITY DEFINER function reachable via /rest/v1/rpc/has_role) while
-- keeping every existing RLS policy that calls public.has_role working
-- unchanged.

-- 1. Private schema (NOT added to the API exposed schemas).
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;

-- 2. SECURITY DEFINER role-check function in the private schema.
--    Locked search_path, schema-qualified table references, and an
--    auth.uid() guard as defense-in-depth (even though it is not exposed).
CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
      AND _user_id = auth.uid()
  )
$$;

REVOKE EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO service_role;

-- 3. Replace the public helper with a SECURITY INVOKER wrapper.
--    Same signature so existing policies keep resolving. It only ever
--    answers for the caller's own uid and delegates the actual lookup to
--    private.has_role. No SECURITY DEFINER function remains in public, so
--    the advisor warning is resolved and cross-user probing is blocked.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT CASE
    WHEN _user_id = auth.uid() THEN private.has_role(_user_id, _role)
    ELSE false
  END
$$;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO service_role;

-- 4. Roles table RLS safety net (idempotent).
--    Users can read only their own role rows directly; admins/HR via policies.
--    Normal users cannot insert/update/delete role assignments (only service_role
--    or an admin function should). No policy here recurses through has_role on
--    this table's own rows.
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users read own roles" ON public.user_roles;
CREATE POLICY "users read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid());
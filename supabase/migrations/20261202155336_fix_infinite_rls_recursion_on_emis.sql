-- Replace the self-referential subquery in the "Leads read own department staff"
-- policy with a SECURITY DEFINER helper so RLS no longer re-enters emis_staff.

CREATE OR REPLACE FUNCTION public.emis_current_managed_department()
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
  select s.department_code
  from public.emis_staff s
  join public.emis_staff_auth_bindings b on b.staff_id = s.staff_id
  where b.auth_user_id = (select auth.uid())
    and b.is_active
    and (
      s."position" ilike '%Lead%'
      or exists (
        select 1 from public.emis_access_grants g
        where g.staff_id = s.staff_id
          and g.permission = any (array['work.review','work.assign'])
          and g.scope_type = 'department'
          and (g.expires_at is null or g.expires_at > now())
      )
    )
  limit 1
$function$;

DROP POLICY IF EXISTS "Leads read own department staff" ON public.emis_staff;
CREATE POLICY "Leads read own department staff"
  ON public.emis_staff FOR SELECT TO authenticated
  USING (department_code = public.emis_current_managed_department());
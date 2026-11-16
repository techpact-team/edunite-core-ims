DO $$
DECLARE
  pol record;
  new_qual text;
  new_check text;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (qual::text LIKE '%has_role%' OR with_check::text LIKE '%has_role%')
    ORDER BY tablename, policyname
  LOOP
    new_qual := NULL;
    new_check := NULL;

    IF pol.qual IS NOT NULL THEN
      new_qual := replace(pol.qual::text, 'has_role(', 'private.has_role(');
    END IF;

    IF pol.with_check IS NOT NULL THEN
      new_check := replace(pol.with_check::text, 'has_role(', 'private.has_role(');
    END IF;

    IF new_qual IS NOT NULL AND new_check IS NOT NULL THEN
      EXECUTE format('ALTER POLICY %I ON %I.%I USING (%s) WITH CHECK (%s)',
        pol.policyname, pol.schemaname, pol.tablename, new_qual, new_check);
    ELSIF new_qual IS NOT NULL THEN
      EXECUTE format('ALTER POLICY %I ON %I.%I USING (%s)',
        pol.policyname, pol.schemaname, pol.tablename, new_qual);
    ELSIF new_check IS NOT NULL THEN
      EXECUTE format('ALTER POLICY %I ON %I.%I WITH CHECK (%s)',
        pol.policyname, pol.schemaname, pol.tablename, new_check);
    END IF;
  END LOOP;
END $$;

DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role);
-- Drop ALL application tables in the public schema.
-- Reserved schemas (auth, storage, realtime, supabase_functions, vault) are NOT touched.
-- This is irreversible: all IMS application data is permanently removed.
-- The schema can be recreated later by re-running the migration files in supabase/migrations/.

DO $$
DECLARE
  r RECORD;
BEGIN
  -- Drop all tables in public schema (CASCADE handles dependent views/policies/functions)
  FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public')
  LOOP
    EXECUTE format('DROP TABLE IF EXISTS public.%I CASCADE;', r.tablename);
  END LOOP;

  -- Drop the private schema (holds the locked-down has_role function)
  DROP SCHEMA IF EXISTS private CASCADE;

  -- Drop custom enum types left behind in public
  FOR r IN (SELECT t.typname FROM pg_type t JOIN pg_namespace n ON t.typnamespace = n.oid
            WHERE n.nspname = 'public' AND t.typtype = 'e')
  LOOP
    EXECUTE format('DROP TYPE IF EXISTS public.%I CASCADE;', r.typname);
  END LOOP;
END $$;

-- Re-enable extension used by migrations
CREATE EXTENSION IF NOT EXISTS pgcrypto;
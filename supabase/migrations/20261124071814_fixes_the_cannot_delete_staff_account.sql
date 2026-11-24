-- Allow staff records to be deleted even when historical records reference them.
-- Change ON DELETE NO ACTION -> ON DELETE SET NULL and make the referencing
-- columns nullable so historical rows are preserved with a NULL staff link.

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT con.conname, con.conrelid::regclass::text AS tbl, a.attname AS col
    FROM pg_constraint con
    JOIN pg_attribute a
      ON a.attrelid = con.conrelid AND a.attnum = ANY(con.conkey)
    WHERE con.confrelid = 'public.emis_staff'::regclass
      AND con.contype = 'f'
      AND con.confdeltype = 'a'  -- NO ACTION
  LOOP
    -- Make the referencing column nullable
    EXECUTE format('ALTER TABLE %s ALTER COLUMN %I DROP NOT NULL', r.tbl, r.col);
    -- Replace the FK with ON DELETE SET NULL
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', r.tbl, r.conname);
    EXECUTE format(
      'ALTER TABLE %s ADD CONSTRAINT %s FOREIGN KEY (%I) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL',
      r.tbl, r.conname, r.col
    );
  END LOOP;
END $$;

-- emis_system_initialization.initial_super_admin_id is NOT NULL and NO ACTION.
-- It records the bootstrap super admin and should not block deleting that staff
-- record later. Make it nullable + ON DELETE SET NULL too.
ALTER TABLE public.emis_system_initialization
  ALTER COLUMN initial_super_admin_id DROP NOT NULL;

ALTER TABLE public.emis_system_initialization
  DROP CONSTRAINT IF EXISTS emis_system_initialization_initial_super_admin_id_fkey;

ALTER TABLE public.emis_system_initialization
  ADD CONSTRAINT emis_system_initialization_initial_super_admin_id_fkey
  FOREIGN KEY (initial_super_admin_id)
  REFERENCES public.emis_staff(staff_id)
  ON DELETE SET NULL;
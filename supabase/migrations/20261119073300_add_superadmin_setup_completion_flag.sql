-- Migration: Add emis_system_config table for superadmin setup completion flag
-- Created: 2026-11-19

-- 1. Create the table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.emis_system_config (
    key               text        PRIMARY KEY,
    value             text        NOT NULL,
    updated_at        timestamptz NOT NULL DEFAULT now(),
    updated_by_staff_id text      REFERENCES public.emis_staff(staff_id)
);

-- 2. Enable Row Level Security
ALTER TABLE public.emis_system_config ENABLE ROW LEVEL SECURITY;

-- 3. Grant service_role ALL privileges
GRANT ALL ON public.emis_system_config TO service_role;

-- 4. Grant authenticated SELECT privilege (so client can check setup status)
GRANT SELECT ON public.emis_system_config TO authenticated;

-- 5. RLS Policies

-- service_role can manage all rows
CREATE POLICY "service_role manage all"
    ON public.emis_system_config
    AS PERMISSIVE
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- authenticated users can SELECT all rows
CREATE POLICY "authenticated can select"
    ON public.emis_system_config
    AS PERMISSIVE
    FOR SELECT
    TO authenticated
    USING (true);

-- 6. Insert initial setup completion flag row
INSERT INTO public.emis_system_config (key, value)
VALUES ('superadmin_setup_completed', 'false')
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.emis_system_config (
    key               text        PRIMARY KEY,
    value             text        NOT NULL,
    updated_at        timestamptz NOT NULL DEFAULT now(),
    updated_by_staff_id text      REFERENCES public.emis_staff(staff_id)
);

ALTER TABLE public.emis_system_config ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.emis_system_config TO service_role;
GRANT SELECT ON public.emis_system_config TO authenticated;

DROP POLICY IF EXISTS "service_role manage all" ON public.emis_system_config;
CREATE POLICY "service_role manage all"
    ON public.emis_system_config
    AS PERMISSIVE
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated can select" ON public.emis_system_config;
CREATE POLICY "authenticated can select"
    ON public.emis_system_config
    AS PERMISSIVE
    FOR SELECT
    TO authenticated
    USING (true);

INSERT INTO public.emis_system_config (key, value)
VALUES ('superadmin_setup_completed', 'false')
ON CONFLICT (key) DO NOTHING;
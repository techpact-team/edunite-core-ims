ALTER TABLE public.emis_system_config
  DROP CONSTRAINT IF EXISTS emis_system_config_updated_by_staff_id_fkey;

ALTER TABLE public.emis_system_config
  ADD CONSTRAINT emis_system_config_updated_by_staff_id_fkey
  FOREIGN KEY (updated_by_staff_id)
  REFERENCES public.emis_staff(staff_id)
  ON DELETE SET NULL;
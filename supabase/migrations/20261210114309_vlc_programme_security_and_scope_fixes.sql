-- Follow-up hardening for VLC programme management.
-- 1) VLC department codes are 'VLC' and 'VLCD' — match both.
-- 2) Lead = VLC position containing "lead", excluding "Assistant ..." roles.
-- 3) Employees may only update activities/deliverables they own; leads update any.
-- 4) Reference numbers are permanent once issued.

CREATE OR REPLACE FUNCTION public.vlc_is_member()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.emis_staff_auth_bindings b
    JOIN public.emis_staff s ON s.staff_id::text = b.staff_id::text
    WHERE b.auth_user_id = auth.uid()
      AND b.is_active = true
      AND s.status = 'active'
      AND s.department_code ILIKE 'VLC%'
  );
$$;

CREATE OR REPLACE FUNCTION public.vlc_is_lead()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.emis_staff_auth_bindings b
    JOIN public.emis_staff s ON s.staff_id::text = b.staff_id::text
    WHERE b.auth_user_id = auth.uid()
      AND b.is_active = true
      AND s.status = 'active'
      AND s.department_code ILIKE 'VLC%'
      AND s.position ILIKE '%lead%'
      AND s.position NOT ILIKE 'assistant%'
  );
$$;

CREATE OR REPLACE FUNCTION public.vlc_current_staff_id()
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT s.staff_id::text
  FROM public.emis_staff_auth_bindings b
  JOIN public.emis_staff s ON s.staff_id::text = b.staff_id::text
  WHERE b.auth_user_id = auth.uid()
    AND b.is_active = true
    AND s.status = 'active'
    AND s.department_code ILIKE 'VLC%'
  LIMIT 1;
$$;

REVOKE EXECUTE ON FUNCTION public.vlc_current_staff_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.vlc_current_staff_id() TO authenticated, service_role;

-- Deliverable owner (the employee responsible for evidence)
ALTER TABLE public.vlc_deliverables
  ADD COLUMN IF NOT EXISTS owner_staff_id text,
  ADD COLUMN IF NOT EXISTS owner_name text;

-- Deliverable rejection is a lead-only decision too
CREATE OR REPLACE FUNCTION public.vlc_guard_review_transition()
RETURNS trigger
LANGUAGE plpgsql SET search_path = public
AS $$
DECLARE
  v_old text;
  v_new text;
BEGIN
  IF TG_OP = 'UPDATE' THEN v_old := OLD.status; ELSE v_old := NULL; END IF;
  v_new := NEW.status;

  IF (
       (TG_TABLE_NAME = 'vlc_deliverables' AND v_new IN ('verified','rejected'))
    OR (TG_TABLE_NAME = 'vlc_field_reports' AND v_new IN ('reviewed','returned'))
    OR (TG_TABLE_NAME = 'vlc_activities' AND v_new = 'completed')
  )
  AND (v_old IS DISTINCT FROM v_new)
  AND NOT public.vlc_is_lead()
  THEN
    RAISE EXCEPTION 'Only a VLC Lead can set status % on %', v_new, TG_TABLE_NAME
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

-- Reference numbers are permanent
CREATE OR REPLACE FUNCTION public.vlc_protect_reference()
RETURNS trigger
LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  IF NEW.reference IS DISTINCT FROM OLD.reference THEN
    RAISE EXCEPTION 'Reference numbers are permanent and cannot be changed'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.vlc_protect_reference() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER vlc_programmes_protect_ref BEFORE UPDATE ON public.vlc_programmes
  FOR EACH ROW EXECUTE FUNCTION public.vlc_protect_reference();
CREATE TRIGGER vlc_activities_protect_ref BEFORE UPDATE ON public.vlc_activities
  FOR EACH ROW EXECUTE FUNCTION public.vlc_protect_reference();
CREATE TRIGGER vlc_deliverables_protect_ref BEFORE UPDATE ON public.vlc_deliverables
  FOR EACH ROW EXECUTE FUNCTION public.vlc_protect_reference();
CREATE TRIGGER vlc_field_reports_protect_ref BEFORE UPDATE ON public.vlc_field_reports
  FOR EACH ROW EXECUTE FUNCTION public.vlc_protect_reference();
CREATE TRIGGER vlc_trainings_protect_ref BEFORE UPDATE ON public.vlc_trainings
  FOR EACH ROW EXECUTE FUNCTION public.vlc_protect_reference();

-- Narrow member update rights to the owner; leads keep full update rights
DROP POLICY IF EXISTS "vlc activities member update" ON public.vlc_activities;
CREATE POLICY "vlc activities owner or lead update" ON public.vlc_activities
  FOR UPDATE TO authenticated
  USING (public.vlc_is_lead() OR (public.vlc_is_member() AND responsible_staff_id = public.vlc_current_staff_id()))
  WITH CHECK (public.vlc_is_lead() OR (public.vlc_is_member() AND responsible_staff_id = public.vlc_current_staff_id()));

DROP POLICY IF EXISTS "vlc deliverables member update" ON public.vlc_deliverables;
CREATE POLICY "vlc deliverables owner or lead update" ON public.vlc_deliverables
  FOR UPDATE TO authenticated
  USING (
    public.vlc_is_lead()
    OR (public.vlc_is_member() AND (
          owner_staff_id = public.vlc_current_staff_id()
          OR EXISTS (SELECT 1 FROM public.vlc_activities a
                     WHERE a.id = vlc_deliverables.activity_id
                       AND a.responsible_staff_id = public.vlc_current_staff_id())))
  )
  WITH CHECK (
    public.vlc_is_lead()
    OR (public.vlc_is_member() AND (
          owner_staff_id = public.vlc_current_staff_id()
          OR EXISTS (SELECT 1 FROM public.vlc_activities a
                     WHERE a.id = vlc_deliverables.activity_id
                       AND a.responsible_staff_id = public.vlc_current_staff_id())))
  );
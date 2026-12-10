-- The Executive Decisions table was created without foreign keys on its
-- staff reference columns, so PostgREST could not resolve the nested
-- relationship used by the UI (assignee:assigned_to_staff_id(full_name)).
-- Add the FKs to match the pattern used by emis_work_items etc.

-- Clean up any orphaned rows first (defensive; table is new/likely empty)
-- so the constraint can be added cleanly.
DELETE FROM public.emis_executive_decisions d
WHERE NOT EXISTS (SELECT 1 FROM public.emis_staff s WHERE s.staff_id = d.assigned_to_staff_id)
   OR NOT EXISTS (SELECT 1 FROM public.emis_staff s WHERE s.staff_id = d.issued_by_staff_id);

ALTER TABLE public.emis_executive_decisions
  DROP CONSTRAINT IF EXISTS emis_executive_decisions_assigned_to_staff_id_fkey;

ALTER TABLE public.emis_executive_decisions
  ADD CONSTRAINT emis_executive_decisions_assigned_to_staff_id_fkey
  FOREIGN KEY (assigned_to_staff_id) REFERENCES public.emis_staff(staff_id)
  ON DELETE SET NULL;

ALTER TABLE public.emis_executive_decisions
  DROP CONSTRAINT IF EXISTS emis_executive_decisions_issued_by_staff_id_fkey;

ALTER TABLE public.emis_executive_decisions
  ADD CONSTRAINT emis_executive_decisions_issued_by_staff_id_fkey
  FOREIGN KEY (issued_by_staff_id) REFERENCES public.emis_staff(staff_id)
  ON DELETE SET NULL;
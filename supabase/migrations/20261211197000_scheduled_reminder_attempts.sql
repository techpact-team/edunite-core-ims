-- Daily reminders for existing unified tasks. No fictional or seeded records.
-- Each recipient gets at most one reminder of each kind per CAT calendar day.
BEGIN;
CREATE TABLE IF NOT EXISTS public.emis_scheduled_reminder_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type text NOT NULL CHECK (source_type='unified_task'),
  source_id uuid NOT NULL REFERENCES public.emis_workflow_tasks(id) ON DELETE RESTRICT,
  recipient_staff_id text NOT NULL REFERENCES public.emis_staff(staff_id) ON DELETE RESTRICT,
  reminder_date date NOT NULL,
  reminder_kind text NOT NULL CHECK (reminder_kind IN ('due_soon','overdue')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','partial','failed')),
  in_app_saved boolean NOT NULL DEFAULT false,
  email_accepted boolean NOT NULL DEFAULT false,
  error_summary text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(source_type,source_id,recipient_staff_id,reminder_date,reminder_kind)
);
CREATE INDEX IF NOT EXISTS emis_reminder_attempts_due_idx
  ON public.emis_scheduled_reminder_attempts(reminder_date,status);
ALTER TABLE public.emis_scheduled_reminder_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.emis_scheduled_reminder_attempts FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.emis_scheduled_reminder_attempts TO service_role;
GRANT SELECT ON public.emis_scheduled_reminder_attempts TO authenticated;
CREATE POLICY ims_reminder_read_own
  ON public.emis_scheduled_reminder_attempts FOR SELECT TO authenticated
  USING (recipient_staff_id=public.emis_current_staff_id()
    OR public.emis_verified_role_any(ARRAY['super_admin','system_admin']));
COMMIT;

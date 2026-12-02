-- EMIS HR Lead Dashboard — Staff Grievances tables + RLS.
-- Confidential grievance records with attached conversation history.

CREATE TABLE public.emis_grievances (
  grievance_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL,
  staff_id text NOT NULL,
  subject text NOT NULL,
  category text NOT NULL DEFAULT 'General',
  description text NOT NULL,
  status text NOT NULL DEFAULT 'submitted',
  attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.emis_grievance_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grievance_id uuid NOT NULL REFERENCES public.emis_grievances(grievance_id) ON DELETE CASCADE,
  sender_staff_id text NOT NULL,
  from_hr boolean NOT NULL DEFAULT false,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX emis_grievances_staff_idx ON public.emis_grievances (staff_id, created_at);
CREATE INDEX emis_grievances_status_idx ON public.emis_grievances (status);
CREATE INDEX emis_grievance_messages_grievance_idx ON public.emis_grievance_messages (grievance_id, created_at);

ALTER TABLE public.emis_grievances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emis_grievance_messages ENABLE ROW LEVEL SECURITY;

-- Grievances: staff see only their own; HR Lead (hr.manage) sees all.
CREATE POLICY "Staff read own grievances"
  ON public.emis_grievances FOR SELECT TO authenticated
  USING (staff_id = public.emis_current_staff_id() OR public.emis_has_permission('hr.manage'));

CREATE POLICY "Staff insert own grievances"
  ON public.emis_grievances FOR INSERT TO authenticated
  WITH CHECK (staff_id = public.emis_current_staff_id());

CREATE POLICY "HR manage grievances"
  ON public.emis_grievances FOR UPDATE TO authenticated
  USING (public.emis_has_permission('hr.manage'))
  WITH CHECK (public.emis_has_permission('hr.manage'));

-- Grievance conversation messages: only the originating staff member and
-- authorised HR can read and contribute. No recursion: emis_grievances
-- policies reference only security-definer helpers, never grievance_messages.
CREATE POLICY "Grievance participants read messages"
  ON public.emis_grievance_messages FOR SELECT TO authenticated
  USING (
    sender_staff_id = public.emis_current_staff_id()
    OR EXISTS (
      SELECT 1 FROM public.emis_grievances g
      WHERE g.grievance_id = public.emis_grievance_messages.grievance_id
        AND (g.staff_id = public.emis_current_staff_id() OR public.emis_has_permission('hr.manage'))
    )
  );

CREATE POLICY "Grievance participant inserts message"
  ON public.emis_grievance_messages FOR INSERT TO authenticated
  WITH CHECK (
    sender_staff_id = public.emis_current_staff_id()
    AND EXISTS (
      SELECT 1 FROM public.emis_grievances g
      WHERE g.grievance_id = public.emis_grievance_messages.grievance_id
        AND (g.staff_id = public.emis_current_staff_id() OR public.emis_has_permission('hr.manage'))
    )
  );

GRANT SELECT, INSERT, UPDATE ON public.emis_grievances TO authenticated;
GRANT SELECT, INSERT ON public.emis_grievance_messages TO authenticated;
GRANT ALL ON public.emis_grievances TO service_role;
GRANT ALL ON public.emis_grievance_messages TO service_role;

-- Reference sequence for grievance IDs (GRV-YYYY-0001).
CREATE SEQUENCE IF NOT EXISTS public.emis_grievance_seq;
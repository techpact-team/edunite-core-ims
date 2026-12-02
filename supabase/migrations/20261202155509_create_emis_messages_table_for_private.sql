CREATE TABLE public.emis_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id text NOT NULL,
  sender_staff_id text NOT NULL,
  recipient_staff_id text NOT NULL,
  body text NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX emis_messages_conv_idx ON public.emis_messages (conversation_id, created_at);
CREATE INDEX emis_messages_recipient_idx ON public.emis_messages (recipient_staff_id);

ALTER TABLE public.emis_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants read own messages"
  ON public.emis_messages FOR SELECT TO authenticated
  USING (
    sender_staff_id = public.emis_current_staff_id()
    OR recipient_staff_id = public.emis_current_staff_id()
  );

CREATE POLICY "Sender inserts own messages"
  ON public.emis_messages FOR INSERT TO authenticated
  WITH CHECK (sender_staff_id = public.emis_current_staff_id());

GRANT SELECT, INSERT ON public.emis_messages TO authenticated;
GRANT ALL ON public.emis_messages TO service_role;
-- Persistent evidence of attempted notification and email dispatch.
-- "accepted" means provider accepted the email; mailbox delivery is not asserted.
BEGIN;

CREATE TABLE IF NOT EXISTS public.emis_notification_delivery_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  record_id text,
  actor_staff_id text,
  recipient_staff_id text NOT NULL,
  channel text NOT NULL CHECK (channel IN ('email','in_app')),
  status text NOT NULL CHECK (status IN ('accepted','saved','failed','missing_address')),
  provider_message_id text,
  failure_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emis_delivery_attempts_record_idx
  ON public.emis_notification_delivery_attempts(record_id,created_at DESC);
CREATE INDEX IF NOT EXISTS emis_delivery_attempts_recipient_idx
  ON public.emis_notification_delivery_attempts(recipient_staff_id,created_at DESC);

ALTER TABLE public.emis_notification_delivery_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.emis_notification_delivery_attempts FROM anon,authenticated;
GRANT SELECT ON public.emis_notification_delivery_attempts TO authenticated;
GRANT ALL ON public.emis_notification_delivery_attempts TO service_role;
CREATE POLICY ims_delivery_attempts_parties_read
 ON public.emis_notification_delivery_attempts FOR SELECT TO authenticated
 USING (recipient_staff_id=public.emis_current_staff_id()
   OR actor_staff_id=public.emis_current_staff_id()
   OR public.emis_verified_role_any(ARRAY['super_admin','system_admin']));

-- Validate an HR form notification against the submitting employee's
-- persisted response. Service-role only: no public enumeration of HR answers.
CREATE OR REPLACE FUNCTION public.emis_hr_recent_form_submission(
  p_form_id uuid,
  p_staff_id text
)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=emis_hr,public,pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM emis_hr.responses r
    WHERE r.form_id=p_form_id AND r.staff_id=p_staff_id
      AND r.created_at >= now() - interval '15 minutes'
  );
$$;
REVOKE ALL ON FUNCTION public.emis_hr_recent_form_submission(uuid,text)
  FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.emis_hr_recent_form_submission(uuid,text)
  TO service_role;

COMMIT;

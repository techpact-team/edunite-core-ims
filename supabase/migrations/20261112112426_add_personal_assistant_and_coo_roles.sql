-- Edunite2Serve IMS — add personal_assistant and coo to the app_role enum
-- These are two of the 13 approved active system access roles. Existing
-- legacy roles remain in the enum so historical records and approval evidence
-- stay valid.
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'personal_assistant';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'coo';
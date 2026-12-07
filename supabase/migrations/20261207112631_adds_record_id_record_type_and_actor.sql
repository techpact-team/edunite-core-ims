-- Add a record reference + actor to in-app notifications so each notification
-- can deep-link to the exact record it concerns and so the audit trail retains
-- who initiated the event. All three columns are nullable so existing inserts
-- (which do not yet pass them) continue to work unchanged.
alter table public.emis_notifications
  add column if not exists record_id text,
  add column if not exists record_type text,
  add column if not exists actor_staff_id text;

-- Index the record reference for fast lookups by record type / id.
create index if not exists idx_enotif_record
  on public.emis_notifications (record_type, record_id);

-- The table already grants SELECT, INSERT, UPDATE to authenticated and ALL to
-- service_role; new nullable columns inherit those privileges, so no further
-- GRANT is required. RLS ("Own notifications read/update") already scopes rows
-- to the recipient, so record references are only visible to the addressed
-- user — confidential records are never exposed to other users.
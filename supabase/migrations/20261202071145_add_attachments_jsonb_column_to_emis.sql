alter table public.emis_leave_requests
  add column if not exists attachments jsonb not null default '[]'::jsonb;

alter table public.emis_hr_requests
  add column if not exists attachments jsonb not null default '[]'::jsonb;
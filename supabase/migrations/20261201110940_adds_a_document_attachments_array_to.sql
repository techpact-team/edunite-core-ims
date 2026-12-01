-- Document attachments for staff tasks (any size / any type except video),
-- stored as metadata in a jsonb column; the file bytes live in the private
-- emis-attachments storage bucket (owner-scoped by auth uid in the path).
alter table public.emis_staff_tasks
  add column if not exists attachments jsonb not null default '[]'::jsonb;

-- Ensure the private bucket exists (idempotent).
insert into storage.buckets (id, name, public)
  values ('emis-attachments', 'emis-attachments', false)
  on conflict (id) do nothing;

-- Owner-scoped access: a user may only manage objects whose path contains
-- /<their auth uid>/, regardless of which feature (tasks / workplans) wrote it.
drop policy if exists "attachments owner read" on storage.objects;
create policy "attachments owner read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'emis-attachments'
    and position('/' || auth.uid()::text || '/' in name) > 0
  );

drop policy if exists "attachments owner insert" on storage.objects;
create policy "attachments owner insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'emis-attachments'
    and position('/' || auth.uid()::text || '/' in name) > 0
  );

drop policy if exists "attachments owner update" on storage.objects;
create policy "attachments owner update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'emis-attachments'
    and position('/' || auth.uid()::text || '/' in name) > 0
  )
  with check (
    bucket_id = 'emis-attachments'
    and position('/' || auth.uid()::text || '/' in name) > 0
  );

drop policy if exists "attachments owner delete" on storage.objects;
create policy "attachments owner delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'emis-attachments'
    and position('/' || auth.uid()::text || '/' in name) > 0
  );
-- Fix emis-attachments storage policies.
--
-- The per-user path check used POSITION('/' || auth.uid() || '/' IN name) > 0,
-- which requires a LEADING slash before the user id. Supabase Storage stores
-- object paths WITHOUT a leading slash (e.g. "<uid>/folder/file.pdf"), so the
-- check always evaluated to false and every upload was rejected with
-- "new row violates row-level security policy".
--
-- Recreate the four policies using a path-prefix match: the object path must
-- START WITH the signed-in user's id. This is the standard Supabase per-user
-- folder pattern and the one permitted storage-RLS adjustment.

drop policy if exists "attachments owner insert" on storage.objects;
drop policy if exists "attachments owner read"   on storage.objects;
drop policy if exists "attachments owner update" on storage.objects;
drop policy if exists "attachments owner delete" on storage.objects;

create policy "attachments owner insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'emis-attachments'
    and strpos(name, (auth.uid())::text || '/') = 1
  );

create policy "attachments owner read"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'emis-attachments'
    and strpos(name, (auth.uid())::text || '/') = 1
  );

create policy "attachments owner update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'emis-attachments'
    and strpos(name, (auth.uid())::text || '/') = 1
  )
  with check (
    bucket_id = 'emis-attachments'
    and strpos(name, (auth.uid())::text || '/') = 1
  );

create policy "attachments owner delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'emis-attachments'
    and strpos(name, (auth.uid())::text || '/') = 1
  );
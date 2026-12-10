drop policy if exists "attachments executive report readers" on storage.objects;

create policy "attachments executive report readers"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'emis-attachments'
    and exists (
      select 1 from public.emis_executive_reports r
      where r.attachments @> jsonb_build_array(jsonb_build_object('storagePath', name))
    )
  );
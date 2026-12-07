-- Allow authorized requisition readers (CFO, Executive Director) to download
-- supporting documents and invoices attached to financial requisitions.
--
-- The existing per-user storage policy ("attachments owner read") only permits
-- a user to read objects stored under their OWN auth.uid() path. Financial
-- requisition attachments are uploaded by the originating Lead (e.g. VLC) but
-- must be downloadable by the receiving CFO and the Executive Director. This
-- adds a SELECT policy scoped to objects that are referenced by a
-- cross-department request the caller is already authorized to read (RLS on
-- emis_cross_dept_requests applies to the subquery, so a user can only fetch
-- attachments for requisitions they can see).

drop policy if exists "attachments requisition readers" on storage.objects;

create policy "attachments requisition readers"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'emis-attachments'
    and (
      exists (
        select 1 from public.emis_cross_dept_requests r
        where r.supporting_docs @> jsonb_build_array(jsonb_build_object('storagePath', name))
      )
      or exists (
        select 1 from public.emis_cross_dept_requests r
        where r.invoice_storage_path = name
      )
    )
  );
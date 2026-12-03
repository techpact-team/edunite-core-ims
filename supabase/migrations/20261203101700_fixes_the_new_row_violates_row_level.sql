-- Fix RLS on emis_executive_reports: the UPDATE policies had no explicit
-- WITH CHECK, so Postgres reused the USING clause as the WITH CHECK. The
-- review action flips status from 'submitted' to 'reviewed', so the new row
-- no longer satisfied `status = 'submitted'` and the update was rejected with
-- "new row violates row-level security policy". Add explicit WITH CHECK
-- clauses that only require the row to keep belonging to the same
-- author/recipient (the status transition is now allowed).

drop policy if exists "Recipient reviews submitted exec report" on public.emis_executive_reports;
create policy "Recipient reviews submitted exec report" on public.emis_executive_reports
  for update to authenticated
  using (recipient_staff_id = emis_current_staff_id() and status = 'submitted')
  with check (recipient_staff_id = emis_current_staff_id());

drop policy if exists "Author updates own draft/returned" on public.emis_executive_reports;
create policy "Author updates own draft/returned" on public.emis_executive_reports
  for update to authenticated
  using (author_staff_id = emis_current_staff_id() and status = any (array['draft'::text, 'changes_requested'::text]))
  with check (author_staff_id = emis_current_staff_id());
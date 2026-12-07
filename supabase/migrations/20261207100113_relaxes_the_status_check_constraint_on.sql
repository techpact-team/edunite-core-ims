-- Relax the emis_cross_dept_requests.status CHECK constraint so the financial
-- requisition workflow can record its business stages.
--
-- The original constraint (20261201081751) only allowed generic cross-dept
-- statuses. The finance requisition workflow writes stage-specific statuses
-- such as 'Under CFO Review', 'Forwarded to Executive Director',
-- 'Approved by Executive Director', 'Invoice Requested', etc. Without this
-- relaxation every CFO/ED state change was rejected by a CHECK violation,
-- silently breaking the whole workflow.
--
-- No enum is introduced and no existing status is removed — the original
-- values are preserved and the workflow stages are appended. RLS is not
-- touched.
ALTER TABLE public.emis_cross_dept_requests
  DROP CONSTRAINT IF EXISTS emis_cross_dept_requests_status_check;

ALTER TABLE public.emis_cross_dept_requests
  ADD CONSTRAINT emis_cross_dept_requests_status_check CHECK (status IN (
    -- Original cross-department statuses (preserved)
    'Draft', 'Submitted', 'Assigned', 'In Progress',
    'Returned for Correction', 'Resubmitted', 'Approved',
    'Completed', 'Verified', 'Cancelled',
    -- Financial requisition workflow stages
    'Under CFO Review',
    'Forwarded to Executive Director',
    'Approved by Executive Director',
    'Rejected by Executive Director',
    'Returned by Executive Director',
    'Invoice Requested',
    'Invoice Submitted',
    'Invoice Received'
  ));
-- 1. Allow "pending" as a valid leave request status.
--    The staff leave form inserts status = 'pending', but the check constraint
--    only allowed submitted/returned/approved/declined/cancelled, so the
--    insert silently failed and the record never persisted.
ALTER TABLE public.emis_leave_requests DROP CONSTRAINT IF EXISTS emis_leave_requests_status_check;
ALTER TABLE public.emis_leave_requests ADD CONSTRAINT emis_leave_requests_status_check
  CHECK (status = ANY (ARRAY['pending'::text, 'submitted'::text, 'returned'::text, 'approved'::text, 'declined'::text, 'cancelled'::text]));

-- 2. Make sure the HR Lead (STF-002) can read/review attendance, leave and
--    HR requests via the hr.manage permission (used by RLS policies).
INSERT INTO public.emis_access_grants (staff_id, permission, scope_type, scope_id)
SELECT 'STF-002', 'hr.manage', 'organization', ''
WHERE NOT EXISTS (
  SELECT 1 FROM public.emis_access_grants
  WHERE staff_id = 'STF-002' AND permission = 'hr.manage'
);

-- 3. Recreate the emis_hr_workspace RPC so it reliably returns leave requests
--    and HR requests submitted by staff, including the staff name and
--    department, so the HR dashboard Leave panel and a new HR-requests panel
--    can display them.
CREATE OR REPLACE FUNCTION public.emis_hr_workspace()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor text := public.emis_current_staff_id();
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Staff account required' USING errcode = '42501';
  END IF;

  RETURN (
    WITH
    staff_rows AS (
      SELECT s.staff_id AS id, s.full_name AS name, s.position,
             COALESCE(s.department_code,'') AS department,
             COALESCE(s.department_name,'') AS department_name,
             false AS managed, false AS customize, false AS export
      FROM public.emis_staff s
      WHERE s.status = 'active'
      ORDER BY s.full_name
    ),
    leave_rows AS (
      SELECT l.leave_id, l.staff_id, s.full_name AS name,
             COALESCE(s.department_name,'') AS department,
             l.category, l.start_date::text, l.end_date::text,
             l.status, COALESCE(l.employee_note,'') AS employee_note,
             ''::text AS feedback, '[]'::jsonb AS history,
             NULL::text AS approver, NULL::boolean AS can_decide
      FROM public.emis_leave_requests l
      JOIN public.emis_staff s ON s.staff_id = l.staff_id
      ORDER BY l.created_at DESC
      LIMIT 200
    ),
    attendance_rows AS (
      SELECT staff_id, attendance_date::text, record_type
      FROM public.emis_attendance_records
      ORDER BY attendance_date DESC
      LIMIT 500
    ),
    hr_req_rows AS (
      SELECT id, staff_id, request_type, subject, status, feedback, created_at::text
      FROM public.emis_hr_requests
      ORDER BY created_at DESC
      LIMIT 200
    )
    SELECT jsonb_build_object(
      'actor', v_actor,
      'department', '',
      'submitLeave', false,
      'staff', COALESCE((SELECT jsonb_agg(to_jsonb(st)) FROM staff_rows st), '[]'),
      'approvers', '[]',
      'documents', '[]',
      'activities', '[]',
      'leaves', COALESCE((SELECT jsonb_agg(to_jsonb(lr)) FROM leave_rows lr), '[]'),
      'balances', '[]',
      'attendance', COALESCE((SELECT jsonb_agg(to_jsonb(ar)) FROM attendance_rows ar), '[]'),
      'forms', '[]',
      'responses', '[]',
      'hrRequests', COALESCE((SELECT jsonb_agg(to_jsonb(hr)) FROM hr_req_rows hr), '[]')
    )
  );
END $$;

REVOKE ALL ON FUNCTION public.emis_hr_workspace() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_hr_workspace() TO authenticated;
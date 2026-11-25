-- Create the emis_hr_save RPC that the HR workspace uses for
-- reviewing leave requests and HR requests.
CREATE OR REPLACE FUNCTION public.emis_hr_save(p_action text, p_data jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor text := public.emis_current_staff_id();
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Staff account required' USING errcode = '42501';
  END IF;

  CASE p_action
    -- Leave review actions
    WHEN 'approve' THEN
      UPDATE public.emis_leave_requests
      SET status = 'approved', employee_note = COALESCE(p_data->>'note', employee_note)
      WHERE leave_id = (p_data->>'id')::uuid;
      RETURN jsonb_build_object('ok', true);

    WHEN 'decline' THEN
      UPDATE public.emis_leave_requests
      SET status = 'declined', employee_note = COALESCE(p_data->>'note', employee_note)
      WHERE leave_id = (p_data->>'id')::uuid;
      RETURN jsonb_build_object('ok', true);

    WHEN 'return' THEN
      UPDATE public.emis_leave_requests
      SET status = 'returned', employee_note = COALESCE(p_data->>'note', employee_note)
      WHERE leave_id = (p_data->>'id')::uuid;
      RETURN jsonb_build_object('ok', true);

    WHEN 'route' THEN
      UPDATE public.emis_leave_requests
      SET status = 'submitted'
      WHERE leave_id = (p_data->>'id')::uuid;
      RETURN jsonb_build_object('ok', true);

    WHEN 'submit' THEN
      INSERT INTO public.emis_leave_requests (category, start_date, end_date, employee_note, status, staff_id)
      VALUES (
        COALESCE(p_data->>'category','Annual'),
        (p_data->>'start')::date,
        (p_data->>'end')::date,
        COALESCE(p_data->>'note',''),
        'submitted',
        v_actor
      );
      RETURN jsonb_build_object('ok', true);

    WHEN 'resubmit' THEN
      UPDATE public.emis_leave_requests
      SET status = 'submitted',
          category = COALESCE(p_data->>'category', category),
          start_date = COALESCE((p_data->>'start')::date, start_date),
          end_date = COALESCE((p_data->>'end')::date, end_date),
          employee_note = COALESCE(p_data->>'note', employee_note)
      WHERE leave_id = (p_data->>'id')::uuid;
      RETURN jsonb_build_object('ok', true);

    -- HR request review action
    WHEN 'hr_review' THEN
      UPDATE public.emis_hr_requests
      SET status = 'reviewed',
          reviewed_by = v_actor,
          reviewed_at = now(),
          updated_at = now()
      WHERE id = (p_data->>'id')::uuid;
      RETURN jsonb_build_object('ok', true);

    ELSE
      RAISE EXCEPTION 'Unknown action: %', p_action USING errcode = '22023';
  END CASE;
END $$;

REVOKE ALL ON FUNCTION public.emis_hr_save(text, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.emis_hr_save(text, jsonb) TO authenticated;
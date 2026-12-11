-- Finance requisition integrity on the existing cross-department request table.
-- APPLY IN STAGING ONLY after 20261211190000..20261211194000.
-- This does not create a second Finance requisition table or seed records.
BEGIN;

-- The December unified workflow migration accidentally rejected legitimate
-- CFO/ED/invoice statuses already written by the existing application.
ALTER TABLE public.emis_cross_dept_requests
  DROP CONSTRAINT IF EXISTS emis_cross_dept_requests_status_check;
ALTER TABLE public.emis_cross_dept_requests
  ADD CONSTRAINT emis_cross_dept_requests_status_check
  CHECK (status IN (
    'Draft','Submitted','Assigned','Under Review','In Progress','Returned for Correction',
    'Resubmitted','Approved','Completed','Verified','Closed','Rejected','Cancelled',
    'Forwarded to Executive Director','Under CFO Review',
    'Approved by Executive Director','Rejected by Executive Director',
    'Returned by Executive Director','Invoice Requested','Invoice Submitted','Invoice Received',
    'ED Approved','Staff Recommended','Admin Recommended','Management Recommended'
  )) NOT VALID;
-- Validate only after inventorying historical statuses in the restored staging DB.

-- Remove the inherited 'work.read' branch that previously exposed every
-- cross-department requisition to all active staff.
DROP POLICY IF EXISTS "Staff read own cross-dept requests" ON public.emis_cross_dept_requests;
DROP POLICY IF EXISTS "Executive read forwarded finance requisitions" ON public.emis_cross_dept_requests;
DROP POLICY IF EXISTS "Staff update own cross-dept requests" ON public.emis_cross_dept_requests;
DROP POLICY IF EXISTS "Executive decide forwarded finance requisitions" ON public.emis_cross_dept_requests;
DROP POLICY IF EXISTS "Staff create cross-dept requests" ON public.emis_cross_dept_requests;

CREATE POLICY ims_cross_dept_scoped_read
ON public.emis_cross_dept_requests FOR SELECT TO authenticated
USING (
  public.emis_has_permission('system.super_admin.access')
  OR created_by_staff_id = public.emis_current_staff_id()
  OR assigned_reviewer = public.emis_current_staff_id()
  OR EXISTS (
    SELECT 1 FROM public.emis_staff actor
    WHERE actor.staff_id = public.emis_current_staff_id()
      AND actor.status='active'
      AND (
        -- Finance is never broadly readable by unrelated staff in either
        -- the requesting or receiving department.
        (receiving_department_code IN ('FD','FINANCE') AND (
          (actor.department_code='FD' AND public.emis_finance_can_read())
          OR (forwarded_to_ed_at IS NOT NULL AND
              public.emis_verified_role_any(ARRAY['executive_director','executive_lead']))
          OR (actor.department_code=originating_department_code AND
              public.emis_verified_role_any(ARRAY[
                'department_lead','team_lead','vlc_lead','meal_lead',
                'operations_lead','coo','lead_admin'
              ]))
        ))
        OR
        (receiving_department_code NOT IN ('FD','FINANCE') AND (
          (actor.department_code=originating_department_code AND
           public.emis_verified_role_any(ARRAY[
             'department_lead','team_lead','vlc_lead','meal_lead',
             'hr_lead','finance_lead','finance-lead','operations_lead',
             'coo','lead_admin','national_coordinator'
           ]))
          OR (actor.department_code=receiving_department_code AND
           public.emis_verified_role_any(ARRAY[
             'department_lead','team_lead','vlc_lead','meal_lead',
             'hr_lead','finance_lead','finance-lead','operations_lead',
             'coo','lead_admin','national_coordinator'
           ]))
        ))
      )
  )
);

CREATE POLICY ims_cross_dept_scoped_insert
ON public.emis_cross_dept_requests FOR INSERT TO authenticated
WITH CHECK (
  public.emis_current_staff_id() IS NOT NULL AND
  created_by_staff_id=public.emis_current_staff_id() AND
  EXISTS (SELECT 1 FROM public.emis_staff actor
    WHERE actor.staff_id=public.emis_current_staff_id()
      AND actor.status='active'
      AND actor.department_code=originating_department_code)
);

CREATE POLICY ims_cross_dept_scoped_update
ON public.emis_cross_dept_requests FOR UPDATE TO authenticated
USING (
  public.emis_has_permission('system.super_admin.access')
  OR created_by_staff_id=public.emis_current_staff_id()
  OR assigned_reviewer=public.emis_current_staff_id()
  OR EXISTS (
    SELECT 1 FROM public.emis_staff actor
    WHERE actor.staff_id=public.emis_current_staff_id() AND actor.status='active'
      AND (
        (receiving_department_code IN ('FD','FINANCE')
          AND actor.department_code='FD' AND public.emis_finance_can_manage('emis_finance_payments'))
        OR (forwarded_to_ed_at IS NOT NULL AND
          public.emis_verified_role_any(ARRAY['executive_director','executive_lead']))
        OR (receiving_department_code NOT IN ('FD','FINANCE') AND
          actor.department_code=receiving_department_code AND
          public.emis_verified_role_any(ARRAY[
            'department_lead','team_lead','vlc_lead','meal_lead',
            'hr_lead','finance_lead','operations_lead','coo','lead_admin',
            'national_coordinator'
          ]))
      )
  )
)
WITH CHECK (
  public.emis_has_permission('system.super_admin.access')
  OR created_by_staff_id=public.emis_current_staff_id()
  OR assigned_reviewer=public.emis_current_staff_id()
  OR EXISTS (
    SELECT 1 FROM public.emis_staff actor
    WHERE actor.staff_id=public.emis_current_staff_id() AND actor.status='active'
      AND (
        (receiving_department_code IN ('FD','FINANCE')
          AND actor.department_code='FD' AND public.emis_finance_can_manage('emis_finance_payments'))
        OR (forwarded_to_ed_at IS NOT NULL AND
          public.emis_verified_role_any(ARRAY['executive_director','executive_lead']))
        OR (receiving_department_code NOT IN ('FD','FINANCE') AND
          actor.department_code=receiving_department_code AND
          public.emis_verified_role_any(ARRAY[
            'department_lead','team_lead','vlc_lead','meal_lead',
            'hr_lead','finance_lead','operations_lead','coo','lead_admin',
            'national_coordinator'
          ]))
      )
  )
);

-- Finance owners and reviewers must not rewrite historical metadata or
-- impersonate CFO / Executive approvals via direct browser requests.
CREATE OR REPLACE FUNCTION public.emis_finance_request_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path=public,pg_temp AS $$
DECLARE
  actor_id text;
  actor_dept text;
  is_creator boolean;
  is_cfo boolean;
  is_exec boolean;
  v_allowed boolean;
  before_row jsonb;
  after_row jsonb;
BEGIN
  IF auth.role()='service_role' THEN RETURN NEW; END IF;
  actor_id:=public.emis_current_staff_id();
  SELECT s.department_code INTO actor_dept FROM public.emis_staff s
    WHERE s.staff_id=actor_id AND s.status='active';
  IF TG_OP='INSERT' THEN
    IF NEW.receiving_department_code NOT IN ('FD','FINANCE') THEN RETURN NEW; END IF;
    IF actor_id IS NULL OR NEW.created_by_staff_id IS DISTINCT FROM actor_id OR
       NEW.originating_department_code IS DISTINCT FROM actor_dept OR
       NEW.status <> 'Submitted' OR coalesce(NEW.amount,0)<=0 OR
       nullif(btrim(coalesce(NEW.currency,'')),'') IS NULL THEN
      RAISE EXCEPTION 'Financial requisitions must be submitted by their originating staff with valid amount and currency';
    END IF;
    IF NEW.assigned_reviewer IS NOT NULL OR NEW.cfo_comments IS NOT NULL OR
       NEW.forwarded_to_ed_at IS NOT NULL OR NEW.ed_decision IS NOT NULL OR
       NEW.ed_decision_at IS NOT NULL OR NEW.ed_decided_by_staff_id IS NOT NULL OR
       NEW.ed_feedback IS NOT NULL OR NEW.invoice_requested_at IS NOT NULL OR
       NEW.invoice_requested_by_staff_id IS NOT NULL OR
       NEW.invoice_request_instructions IS NOT NULL OR
       NEW.invoice_reference IS NOT NULL OR NEW.invoice_storage_path IS NOT NULL OR
       NEW.invoice_submitted_at IS NOT NULL OR NEW.invoice_feedback IS NOT NULL OR
       NEW.invoice_feedback_at IS NOT NULL OR NEW.completed_at IS NOT NULL THEN
      RAISE EXCEPTION 'Reviewer, CFO, Executive and invoice metadata must begin empty';
    END IF;
    RETURN NEW;
  END IF;

  IF OLD.receiving_department_code NOT IN ('FD','FINANCE') THEN RETURN NEW; END IF;
  IF NEW.receiving_department_code IS DISTINCT FROM OLD.receiving_department_code THEN
    RAISE EXCEPTION 'Finance receiving department is immutable';
  END IF;
  is_creator:=actor_id IS NOT NULL AND actor_id=OLD.created_by_staff_id;
  is_cfo:=actor_dept='FD' AND public.emis_verified_role_any(ARRAY[
    'finance_lead','finance-lead','finance_admin','management_finance'
  ]);
  is_exec:=public.emis_verified_role_any(ARRAY['executive_director','executive_lead'])
    AND OLD.forwarded_to_ed_at IS NOT NULL;
  IF NOT (is_creator OR is_cfo OR is_exec) THEN
    RAISE EXCEPTION 'Not authorized to alter this financial requisition';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    v_allowed:=
      (is_creator AND OLD.status IN ('Returned for Correction','Returned by Executive Director')
        AND NEW.status='Resubmitted')
      OR (is_cfo AND (
        (OLD.status IN ('Submitted','Resubmitted') AND
         NEW.status IN ('Under CFO Review','Returned for Correction'))
        OR (OLD.status='Under CFO Review' AND
         NEW.status IN ('Forwarded to Executive Director','Returned for Correction'))
        OR (OLD.status='Invoice Requested' AND NEW.status='Invoice Submitted')
      ))
      OR (is_exec AND (
        (OLD.status='Forwarded to Executive Director' AND
         NEW.status IN ('Approved by Executive Director',
                        'Rejected by Executive Director','Returned by Executive Director'))
        OR (OLD.status='Approved by Executive Director' AND NEW.status='Invoice Requested')
        OR (OLD.status='Invoice Submitted' AND NEW.status='Invoice Received')
      ));
    IF NOT coalesce(v_allowed,false) THEN
      RAISE EXCEPTION 'Unauthorized finance transition from % to %', OLD.status, NEW.status;
    END IF;
  END IF;

  -- Decision, invoice and forwarding metadata may change only on the
  -- corresponding authorized state transition, never through a comment-only PATCH.
  IF (NEW.ed_decision IS DISTINCT FROM OLD.ed_decision OR
      NEW.ed_decision_at IS DISTINCT FROM OLD.ed_decision_at OR
      NEW.ed_decided_by_staff_id IS DISTINCT FROM OLD.ed_decided_by_staff_id) AND NOT (
        (is_exec AND OLD.status='Forwarded to Executive Director'
           AND NEW.status IN ('Approved by Executive Director','Rejected by Executive Director',
                              'Returned by Executive Director'))
        OR (is_creator AND OLD.status='Returned by Executive Director'
            AND NEW.status='Resubmitted' AND NEW.ed_decision IS NULL
            AND NEW.ed_decision_at IS NULL AND NEW.ed_decided_by_staff_id IS NULL)
      ) THEN
    RAISE EXCEPTION 'Executive decision metadata can change only on a reviewed transition';
  END IF;
  IF NEW.forwarded_to_ed_at IS DISTINCT FROM OLD.forwarded_to_ed_at AND NOT (
      (is_cfo AND OLD.status='Under CFO Review' AND NEW.status='Forwarded to Executive Director')
      OR (is_creator AND OLD.status='Returned by Executive Director'
          AND NEW.status='Resubmitted' AND NEW.forwarded_to_ed_at IS NULL)
    ) THEN
    RAISE EXCEPTION 'Forwarding timestamp cannot be forged or modified';
  END IF;
  IF (NEW.invoice_requested_at IS DISTINCT FROM OLD.invoice_requested_at OR
      NEW.invoice_requested_by_staff_id IS DISTINCT FROM OLD.invoice_requested_by_staff_id) AND NOT (
        is_exec AND OLD.status='Approved by Executive Director' AND NEW.status='Invoice Requested'
      ) THEN
    RAISE EXCEPTION 'Only the Executive may request an invoice after approval';
  END IF;
  IF is_creator AND (
      NEW.cfo_comments IS DISTINCT FROM OLD.cfo_comments OR
      NEW.ed_feedback IS DISTINCT FROM OLD.ed_feedback) AND NOT (
        OLD.status IN ('Returned for Correction','Returned by Executive Director') AND
        NEW.status='Resubmitted' AND NEW.cfo_comments IS NULL AND NEW.ed_feedback IS NULL
      ) THEN
    RAISE EXCEPTION 'A requester may clear prior reviewer comments only when resubmitting a returned requisition';
  END IF;
  IF (NEW.invoice_reference IS DISTINCT FROM OLD.invoice_reference OR
      NEW.invoice_storage_path IS DISTINCT FROM OLD.invoice_storage_path OR
      NEW.invoice_submitted_at IS DISTINCT FROM OLD.invoice_submitted_at) AND NOT (
        is_cfo AND OLD.status='Invoice Requested' AND NEW.status='Invoice Submitted'
      ) THEN
    RAISE EXCEPTION 'An invoice can only be submitted in the authorized Finance stage';
  END IF;
  IF (NEW.invoice_feedback IS DISTINCT FROM OLD.invoice_feedback OR
      NEW.invoice_feedback_at IS DISTINCT FROM OLD.invoice_feedback_at) AND NOT (
        is_exec AND OLD.status IN ('Invoice Submitted','Invoice Received')
      ) THEN
    RAISE EXCEPTION 'Invoice feedback is restricted to Executive receipt and review';
  END IF;

  -- Allowlist updateable fields for each participant. updated_at is maintained
  -- by the existing touch trigger. All other fields remain immutable.
  before_row:=to_jsonb(OLD);
  after_row:=to_jsonb(NEW);
  IF is_exec THEN
    before_row:=before_row - ARRAY[
      'updated_at','comments','status','ed_decision','ed_decision_at',
      'ed_decided_by_staff_id','ed_feedback','invoice_requested_at',
      'invoice_requested_by_staff_id','invoice_request_instructions',
      'invoice_feedback','invoice_feedback_at'];
    after_row:=after_row - ARRAY[
      'updated_at','comments','status','ed_decision','ed_decision_at',
      'ed_decided_by_staff_id','ed_feedback','invoice_requested_at',
      'invoice_requested_by_staff_id','invoice_request_instructions',
      'invoice_feedback','invoice_feedback_at'];
  ELSIF is_cfo THEN
    before_row:=before_row - ARRAY[
      'updated_at','comments','status','cfo_comments','forwarded_to_ed_at',
      'invoice_reference','invoice_storage_path','invoice_submitted_at'];
    after_row:=after_row - ARRAY[
      'updated_at','comments','status','cfo_comments','forwarded_to_ed_at',
      'invoice_reference','invoice_storage_path','invoice_submitted_at'];
  ELSE
    before_row:=before_row - ARRAY[
      'updated_at','comments','status','title','description','amount',
      'currency','supporting_docs','cfo_comments','forwarded_to_ed_at','ed_decision',
      'ed_decision_at','ed_decided_by_staff_id','ed_feedback'];
    after_row:=after_row - ARRAY[
      'updated_at','comments','status','title','description','amount',
      'currency','supporting_docs','cfo_comments','forwarded_to_ed_at','ed_decision',
      'ed_decision_at','ed_decided_by_staff_id','ed_feedback'];
    IF (NEW.title IS DISTINCT FROM OLD.title OR
        NEW.amount IS DISTINCT FROM OLD.amount OR
        NEW.supporting_docs IS DISTINCT FROM OLD.supporting_docs OR
        NEW.description IS DISTINCT FROM OLD.description OR
        NEW.currency IS DISTINCT FROM OLD.currency)
        AND NOT (OLD.status IN ('Returned for Correction','Returned by Executive Director')
                 AND NEW.status='Resubmitted') THEN
      RAISE EXCEPTION 'The requester may revise details only after a documented return';
    END IF;
  END IF;
  IF before_row IS DISTINCT FROM after_row THEN
    RAISE EXCEPTION 'Finance requisition includes unauthorized field modifications';
  END IF;

  -- The timestamp / responsible actor on each decisive step is system-managed.
  IF NEW.status='Forwarded to Executive Director' AND
     OLD.status IS DISTINCT FROM NEW.status THEN
    NEW.forwarded_to_ed_at:=now();
  END IF;
  IF NEW.status IN ('Approved by Executive Director','Rejected by Executive Director',
                    'Returned by Executive Director')
     AND NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.ed_decided_by_staff_id:=actor_id;
    NEW.ed_decision_at:=now();
    NEW.ed_decision:=CASE NEW.status
      WHEN 'Approved by Executive Director' THEN 'Approved'
      WHEN 'Rejected by Executive Director' THEN 'Rejected'
      ELSE 'Returned' END;
  END IF;
  IF NEW.status='Invoice Requested' AND OLD.status IS DISTINCT FROM NEW.status THEN
    NEW.invoice_requested_by_staff_id:=actor_id;
    NEW.invoice_requested_at:=now();
  END IF;
  IF NEW.status='Invoice Submitted' AND OLD.status IS DISTINCT FROM NEW.status THEN
    IF nullif(btrim(coalesce(NEW.invoice_reference,'')),'') IS NULL
       OR nullif(btrim(coalesce(NEW.invoice_storage_path,'')),'') IS NULL THEN
      RAISE EXCEPTION 'Invoice reference and stored document are required';
    END IF;
    NEW.invoice_submitted_at:=now();
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS ims_finance_request_guard_trg
  ON public.emis_cross_dept_requests;
CREATE TRIGGER ims_finance_request_guard_trg
  BEFORE INSERT OR UPDATE ON public.emis_cross_dept_requests
  FOR EACH ROW EXECUTE FUNCTION public.emis_finance_request_guard();

-- A finance status change must be written to durable activity history in
-- the same transaction. History events cannot be silently skipped.
CREATE OR REPLACE FUNCTION public.emis_finance_request_audit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path=public,pg_temp AS $$
DECLARE actor_id text; actor_name text;
BEGIN
  IF NEW.receiving_department_code NOT IN ('FD','FINANCE') THEN RETURN NEW; END IF;
  IF TG_OP='UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status
     AND NEW.comments IS NOT DISTINCT FROM OLD.comments THEN RETURN NEW; END IF;
  actor_id:=public.emis_current_staff_id();
  SELECT s.full_name INTO actor_name FROM public.emis_staff s WHERE s.staff_id=actor_id;
  INSERT INTO public.emis_workflow_history (
    request_id,actor_staff_id,actor_name,action,from_status,to_status,comments
  ) VALUES (
    NEW.id,actor_id,coalesce(actor_name,''),
    CASE WHEN TG_OP='INSERT' THEN 'Financial requisition submitted'
      WHEN NEW.status IS DISTINCT FROM OLD.status THEN 'Finance status changed'
      ELSE 'Finance message added' END,
    CASE WHEN TG_OP='INSERT' THEN NULL ELSE OLD.status END,
    NEW.status,
    ''
  );
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS ims_finance_request_audit_trg
  ON public.emis_cross_dept_requests;
CREATE TRIGGER ims_finance_request_audit_trg
  AFTER INSERT OR UPDATE ON public.emis_cross_dept_requests
  FOR EACH ROW EXECUTE FUNCTION public.emis_finance_request_audit();

COMMIT;

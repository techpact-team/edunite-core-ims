-- Authoritative workflow transitions and append-only history for UWF-* / FWD-*.
-- Legacy HR/Finance/ED requests keep their pre-existing specialized transitions.
-- Staging tests are mandatory before migration deployment.
BEGIN;

CREATE OR REPLACE FUNCTION public.emis_workflow_visible(p_request uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=public,pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.emis_staff_auth_bindings b
    JOIN public.emis_staff s ON s.staff_id=b.staff_id
    JOIN public.emis_cross_dept_requests q ON q.id=p_request
    WHERE b.auth_user_id=auth.uid() AND b.is_active=true AND s.status='active'
      AND (q.created_by_staff_id=s.staff_id
        OR q.assigned_reviewer=s.staff_id
        OR q.originating_department_code=s.department_code
        OR q.receiving_department_code=s.department_code
        OR (q.forwarded_to_ed_at IS NOT NULL
          AND public.emis_verified_role_any(ARRAY['executive_director','executive_lead'])))
  );
$$;
CREATE OR REPLACE FUNCTION public.emis_workflow_manager(p_request uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=public,pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.emis_staff_auth_bindings b
    JOIN public.emis_staff s ON s.staff_id=b.staff_id
    JOIN public.emis_cross_dept_requests q ON q.id=p_request
    WHERE b.auth_user_id=auth.uid() AND b.is_active=true AND s.status='active'
      AND q.receiving_department_code=s.department_code
      AND public.emis_verified_role_any(ARRAY[
        'coo','lead_admin','hr_lead','hr_admin','finance_lead',
        'finance_admin','management_finance','meal_lead',
        'vlc_lead','executive_director','executive_lead',
        'operations_lead','operations_manager','procurement_officer',
        'national_coordinator','department_lead','team_lead'
      ])
  );
$$;
REVOKE ALL ON FUNCTION public.emis_workflow_visible(uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.emis_workflow_manager(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.emis_workflow_visible(uuid) TO authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.emis_workflow_manager(uuid) TO authenticated,service_role;

DROP POLICY IF EXISTS "Staff read workflow history" ON public.emis_workflow_history;
DROP POLICY IF EXISTS "Staff insert workflow history" ON public.emis_workflow_history;
CREATE POLICY ims_workflow_history_read ON public.emis_workflow_history FOR SELECT TO authenticated
USING (public.emis_workflow_visible(request_id));
-- Comment and task activity is still written client-side; actor must equal the session binding.
-- State transition events are inserted atomically by a database trigger.
CREATE POLICY ims_workflow_history_insert ON public.emis_workflow_history FOR INSERT TO authenticated
WITH CHECK (public.emis_workflow_visible(request_id)
  AND actor_staff_id=public.emis_current_staff_id()
  AND action NOT IN (
    'Status advanced','Rejected','Returned for correction','Request created',
    'Finance status changed','Finance message added','Financial requisition submitted'
  ));
REVOKE UPDATE, DELETE ON public.emis_workflow_history FROM authenticated;

DROP POLICY IF EXISTS "Staff read workflow tasks" ON public.emis_workflow_tasks;
DROP POLICY IF EXISTS "Staff insert workflow tasks" ON public.emis_workflow_tasks;
DROP POLICY IF EXISTS "Staff update workflow tasks" ON public.emis_workflow_tasks;
CREATE POLICY ims_workflow_tasks_read ON public.emis_workflow_tasks FOR SELECT TO authenticated
USING (public.emis_workflow_visible(request_id)
  OR responsible_staff_id=public.emis_current_staff_id());
CREATE POLICY ims_workflow_tasks_insert ON public.emis_workflow_tasks FOR INSERT TO authenticated
WITH CHECK (created_by_staff_id=public.emis_current_staff_id()
  AND public.emis_workflow_manager(request_id));
CREATE POLICY ims_workflow_tasks_update ON public.emis_workflow_tasks FOR UPDATE TO authenticated
USING (public.emis_workflow_manager(request_id)
  OR responsible_staff_id=public.emis_current_staff_id())
WITH CHECK (public.emis_workflow_manager(request_id)
  OR responsible_staff_id=public.emis_current_staff_id());

CREATE OR REPLACE FUNCTION public.emis_workflow_task_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE v_manage boolean;
BEGIN
  v_manage := public.emis_workflow_manager(OLD.request_id);
  IF NOT v_manage AND (
    NEW.request_id IS DISTINCT FROM OLD.request_id
    OR NEW.responsible_staff_id IS DISTINCT FROM OLD.responsible_staff_id
    OR NEW.department_code IS DISTINCT FROM OLD.department_code
    OR NEW.title IS DISTINCT FROM OLD.title
    OR NEW.description IS DISTINCT FROM OLD.description
    OR NEW.deadline IS DISTINCT FROM OLD.deadline
    OR NEW.priority IS DISTINCT FROM OLD.priority
    OR NEW.created_by_staff_id IS DISTINCT FROM OLD.created_by_staff_id
    OR NEW.status IN ('Verified','Closed')
  ) THEN
    RAISE EXCEPTION 'Only an authorized reviewer can reassign or verify the workflow task';
  END IF;
  IF OLD.status='Completed' AND NEW.status='Closed' THEN
    RAISE EXCEPTION 'An action must be independently verified before it is closed';
  END IF;
  IF NEW.status IN ('Verified','Closed') AND NEW.status IS DISTINCT FROM OLD.status
     AND NOT v_manage THEN
    RAISE EXCEPTION 'Reviewer authorization required for verification';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS ims_workflow_task_guard_trg ON public.emis_workflow_tasks;
CREATE TRIGGER ims_workflow_task_guard_trg BEFORE UPDATE ON public.emis_workflow_tasks
FOR EACH ROW EXECUTE FUNCTION public.emis_workflow_task_guard();

-- Original UWF requester must not be altered; only valid roles may advance workflow.
CREATE OR REPLACE FUNCTION public.emis_workflow_status_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE v_actor text; v_origin boolean; v_manager boolean; v_valid boolean;
BEGIN
  IF OLD.reference NOT LIKE 'UWF-%' AND OLD.reference NOT LIKE 'FWD-%' THEN
    RETURN NEW;
  END IF;

  IF NEW.reference IS DISTINCT FROM OLD.reference
     OR NEW.created_by_staff_id IS DISTINCT FROM OLD.created_by_staff_id
     OR NEW.originating_department_code IS DISTINCT FROM OLD.originating_department_code
     OR NEW.parent_request_id IS DISTINCT FROM OLD.parent_request_id
     OR NEW.original_reference IS DISTINCT FROM OLD.original_reference THEN
    RAISE EXCEPTION 'Unified request ownership and original lineage are immutable';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    v_actor:=public.emis_current_staff_id();
    v_origin := v_actor IS NOT NULL AND (
      v_actor=OLD.created_by_staff_id OR EXISTS (
        SELECT 1 FROM public.emis_staff s
        WHERE s.staff_id=v_actor AND s.status='active'
          AND s.department_code=OLD.originating_department_code
      ));
    v_manager:=public.emis_workflow_manager(OLD.id);
    v_valid:=
      (OLD.status='Draft' AND NEW.status='Submitted' AND v_origin)
      OR (OLD.status='Returned for Correction' AND NEW.status='Resubmitted' AND v_origin)
      OR (OLD.status IN ('Submitted','Resubmitted')
          AND NEW.status IN ('Under Review','Returned for Correction','Rejected') AND v_manager)
      OR (OLD.status='Under Review'
          AND NEW.status IN ('Approved','Returned for Correction','Rejected') AND v_manager)
      OR (OLD.status='Approved' AND NEW.status='In Progress' AND v_manager)
      OR (OLD.status='In Progress' AND NEW.status='Completed' AND
          (v_manager OR v_origin))
      OR (OLD.status='Completed' AND NEW.status='Verified' AND v_manager)
      OR (OLD.status='Verified' AND NEW.status='Closed' AND v_manager);
    IF NOT coalesce(v_valid,false) THEN
      RAISE EXCEPTION 'Unauthorized or invalid unified request status transition from % to %',
        OLD.status, NEW.status;
    END IF;
    IF NEW.status IN ('Returned for Correction','Rejected')
       AND nullif(btrim(coalesce(NEW.rejection_reason,'')),'') IS NULL THEN
      RAISE EXCEPTION 'A correction or rejection reason is required';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS ims_workflow_status_guard_trg ON public.emis_cross_dept_requests;
CREATE TRIGGER ims_workflow_status_guard_trg BEFORE UPDATE ON public.emis_cross_dept_requests
FOR EACH ROW EXECUTE FUNCTION public.emis_workflow_status_guard();

-- History of state changes is written within the same database transaction.
CREATE OR REPLACE FUNCTION public.emis_workflow_audit_transition()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_actor text; v_actor_name text;
BEGIN
  IF NEW.reference NOT LIKE 'UWF-%' AND NEW.reference NOT LIKE 'FWD-%' THEN
    RETURN NEW;
  END IF;
  v_actor:=public.emis_current_staff_id();
  SELECT s.full_name INTO v_actor_name FROM public.emis_staff s
    WHERE s.staff_id=v_actor LIMIT 1;
  IF TG_OP='INSERT' THEN
    INSERT INTO public.emis_workflow_history
      (request_id,actor_staff_id,actor_name,action,from_status,to_status,comments)
    VALUES (NEW.id,v_actor,coalesce(v_actor_name,''),'Request created',null,NEW.status,'');
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.emis_workflow_history
      (request_id,actor_staff_id,actor_name,action,from_status,to_status,comments)
    VALUES (NEW.id,v_actor,coalesce(v_actor_name,''),'Status advanced',OLD.status,NEW.status,
      CASE WHEN NEW.status IN ('Returned for Correction','Rejected')
        THEN coalesce(NEW.rejection_reason,'') ELSE '' END);
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS ims_workflow_audit_insert_trg ON public.emis_cross_dept_requests;
CREATE TRIGGER ims_workflow_audit_insert_trg AFTER INSERT ON public.emis_cross_dept_requests
FOR EACH ROW EXECUTE FUNCTION public.emis_workflow_audit_transition();
DROP TRIGGER IF EXISTS ims_workflow_audit_update_trg ON public.emis_cross_dept_requests;
CREATE TRIGGER ims_workflow_audit_update_trg AFTER UPDATE ON public.emis_cross_dept_requests
FOR EACH ROW EXECUTE FUNCTION public.emis_workflow_audit_transition();


-- Validate originating department, staff ownership and reviewer identity
-- at insert time; frontend form fields are never authorization evidence.
CREATE OR REPLACE FUNCTION public.emis_workflow_request_insert_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE actor_id text; actor_dept text; parent_row public.emis_cross_dept_requests%ROWTYPE;
BEGIN
  IF NEW.reference NOT LIKE 'UWF-%' AND NEW.reference NOT LIKE 'FWD-%' THEN
    RETURN NEW;
  END IF;
  actor_id:=public.emis_current_staff_id();
  SELECT s.department_code INTO actor_dept
  FROM public.emis_staff s WHERE s.staff_id=actor_id AND s.status='active';
  IF actor_id IS NULL OR actor_dept IS NULL OR
     NEW.created_by_staff_id IS DISTINCT FROM actor_id THEN
    RAISE EXCEPTION 'An authenticated active staff identity is required to create a workflow';
  END IF;
  IF NEW.status NOT IN ('Draft','Submitted') THEN
    RAISE EXCEPTION 'New unified requests must begin in Draft or Submitted';
  END IF;
  IF NEW.reference LIKE 'UWF-%' THEN
    IF NEW.originating_department_code IS DISTINCT FROM actor_dept OR
       NEW.parent_request_id IS NOT NULL OR NEW.original_reference IS NOT NULL THEN
      RAISE EXCEPTION 'Staff may submit only from their own department';
    END IF;
  ELSE
    IF NEW.parent_request_id IS NULL OR NOT public.emis_workflow_manager(NEW.parent_request_id)
    THEN
      RAISE EXCEPTION 'Only the receiving department manager may forward a request';
    END IF;
    SELECT * INTO parent_row FROM public.emis_cross_dept_requests
      WHERE id=NEW.parent_request_id;
    IF NOT FOUND OR
       NEW.originating_department_code IS DISTINCT FROM parent_row.originating_department_code OR
       NEW.original_reference IS DISTINCT FROM coalesce(parent_row.original_reference,parent_row.reference) OR
       NEW.supporting_docs IS DISTINCT FROM parent_row.supporting_docs OR
       NEW.comments IS DISTINCT FROM parent_row.comments THEN
      RAISE EXCEPTION 'Forwarded requests must preserve the original reference, evidence and comments';
    END IF;
  END IF;
  IF nullif(btrim(coalesce(NEW.assigned_reviewer,'')),'') IS NOT NULL AND
     NOT EXISTS (
       SELECT 1 FROM public.emis_staff s
       WHERE s.staff_id=NEW.assigned_reviewer
         AND s.status='active' AND s.department_code=NEW.receiving_department_code
     ) THEN
    RAISE EXCEPTION 'Assigned reviewer must be active in the receiving department';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS ims_workflow_request_insert_guard_trg
  ON public.emis_cross_dept_requests;
CREATE TRIGGER ims_workflow_request_insert_guard_trg
  BEFORE INSERT ON public.emis_cross_dept_requests
  FOR EACH ROW EXECUTE FUNCTION public.emis_workflow_request_insert_guard();

COMMIT;

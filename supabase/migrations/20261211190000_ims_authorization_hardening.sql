-- IMS security hardening: additive policy corrections, no data seeding.
-- STAGING ONLY until independent role-account acceptance tests pass.
-- Requires migrations through 20261210161217.
BEGIN;

-- The existing role-assignment table predates active/inactive assignment support.
-- Add the missing lifecycle flag rather than referring to a nonexistent column.
ALTER TABLE public.emis_staff_role_assignments
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

CREATE OR REPLACE FUNCTION public.emis_verified_role_any(p_roles text[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=public,pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.emis_staff_auth_bindings b
    JOIN public.emis_staff s ON s.staff_id=b.staff_id
    JOIN public.emis_staff_role_assignments r ON r.staff_id=s.staff_id
    WHERE b.auth_user_id=auth.uid() AND b.is_active=true
      AND s.status='active' AND r.is_active=true
      AND lower(r.role_code)=ANY(p_roles)
  );
$$;
REVOKE ALL ON FUNCTION public.emis_verified_role_any(text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.emis_verified_role_any(text[]) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.meal_is_member()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=public,pg_temp AS $$
  SELECT public.emis_verified_role_any(ARRAY[
    'meal_lead','meal_reviewer','meal_officer','meal_monitor','meal_collector'
  ]);
$$;
CREATE OR REPLACE FUNCTION public.meal_is_reviewer()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=public,pg_temp AS $$
  SELECT public.emis_verified_role_any(ARRAY['meal_lead','meal_reviewer']);
$$;
REVOKE ALL ON FUNCTION public.meal_is_member() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.meal_is_reviewer() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.meal_is_member() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.meal_is_reviewer() TO authenticated, service_role;

ALTER TABLE public.meal_data_forms
  ADD COLUMN IF NOT EXISTS assigned_collector_ids text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.meal_feedback ADD COLUMN IF NOT EXISTS created_by uuid;

CREATE OR REPLACE FUNCTION public.meal_stamp_owner()
RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
  IF auth.role() = 'service_role' THEN RETURN NEW; END IF;
  IF TG_OP='INSERT' THEN
    NEW.created_by := auth.uid();
  ELSIF NEW.created_by IS DISTINCT FROM OLD.created_by THEN
    RAISE EXCEPTION 'The record creator cannot be changed';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS meal_beneficiary_stamped_owner ON public.meal_beneficiaries;
CREATE TRIGGER meal_beneficiary_stamped_owner
  BEFORE INSERT OR UPDATE ON public.meal_beneficiaries
  FOR EACH ROW EXECUTE FUNCTION public.meal_stamp_owner();
DROP TRIGGER IF EXISTS meal_feedback_stamped_owner ON public.meal_feedback;
CREATE TRIGGER meal_feedback_stamped_owner
  BEFORE INSERT OR UPDATE ON public.meal_feedback
  FOR EACH ROW EXECUTE FUNCTION public.meal_stamp_owner();

-- Remove the original USING(true)/WITH CHECK(true) grants for all capability tables.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'meal_results_items','meal_indicators','meal_data_forms','meal_data_responses',
    'meal_beneficiaries','meal_field_visits','meal_evaluations','meal_feedback',
    'meal_lessons','meal_programme_reports'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',t||'_read',t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',t||'_insert',t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',t||'_update',t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',t||'_delete',t);
  END LOOP;
END $$;

-- Non-confidential results and monitoring: MEAL members read, reviewers maintain.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'meal_results_items','meal_indicators','meal_field_visits',
    'meal_evaluations','meal_lessons','meal_programme_reports'
  ] LOOP
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.meal_is_member())','ims_meal_read',t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (public.meal_is_member())','ims_meal_insert',t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (public.meal_is_reviewer()) WITH CHECK (public.meal_is_reviewer())','ims_meal_update',t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (public.meal_is_reviewer())','ims_meal_delete',t);
  END LOOP;
END $$;

-- Assigned collectors see only their approved forms. MEAL lead controls publishing.
CREATE POLICY ims_meal_forms_read ON public.meal_data_forms FOR SELECT TO authenticated
USING (public.meal_is_member()
    OR public.emis_current_staff_id()=ANY(assigned_collector_ids));
CREATE POLICY ims_meal_forms_insert ON public.meal_data_forms FOR INSERT TO authenticated
WITH CHECK (public.meal_is_reviewer() AND status='draft');
CREATE POLICY ims_meal_forms_update ON public.meal_data_forms FOR UPDATE TO authenticated
USING (public.meal_is_reviewer()) WITH CHECK (public.meal_is_reviewer());
CREATE POLICY ims_meal_forms_delete ON public.meal_data_forms FOR DELETE TO authenticated
USING (public.meal_is_reviewer());

CREATE OR REPLACE FUNCTION public.meal_can_submit_form(p_form uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=public,pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM public.meal_data_forms f
    WHERE f.id=p_form AND f.status='approved'
      AND public.emis_current_staff_id() IS NOT NULL
      AND (
        public.emis_current_staff_id()=ANY(f.assigned_collector_ids)
        OR (cardinality(f.assigned_collector_ids)=0 AND public.meal_is_member())
      )
  );
$$;
REVOKE ALL ON FUNCTION public.meal_can_submit_form(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.meal_can_submit_form(uuid) TO authenticated,service_role;

CREATE POLICY ims_meal_responses_read ON public.meal_data_responses FOR SELECT TO authenticated
USING (public.meal_is_reviewer() OR collector_staff_id=public.emis_current_staff_id());
CREATE POLICY ims_meal_responses_insert ON public.meal_data_responses FOR INSERT TO authenticated
WITH CHECK (collector_staff_id=public.emis_current_staff_id()
  AND form_id IS NOT NULL AND review_status='submitted'
  AND public.meal_can_submit_form(form_id));
CREATE POLICY ims_meal_responses_update ON public.meal_data_responses FOR UPDATE TO authenticated
USING (public.meal_is_reviewer()) WITH CHECK (public.meal_is_reviewer());
CREATE POLICY ims_meal_responses_delete ON public.meal_data_responses FOR DELETE TO authenticated
USING (public.meal_is_reviewer());

-- Confidential beneficiary / complaint records are not organisation-wide.
CREATE POLICY ims_meal_beneficiaries_read ON public.meal_beneficiaries FOR SELECT TO authenticated
USING (public.meal_is_reviewer() OR created_by=auth.uid());
CREATE POLICY ims_meal_beneficiaries_insert ON public.meal_beneficiaries FOR INSERT TO authenticated
WITH CHECK (public.meal_is_member() AND created_by=auth.uid());
CREATE POLICY ims_meal_beneficiaries_update ON public.meal_beneficiaries FOR UPDATE TO authenticated
USING (public.meal_is_reviewer()) WITH CHECK (public.meal_is_reviewer());
CREATE POLICY ims_meal_feedback_read ON public.meal_feedback FOR SELECT TO authenticated
USING (public.meal_is_reviewer() OR created_by=auth.uid());
CREATE POLICY ims_meal_feedback_insert ON public.meal_feedback FOR INSERT TO authenticated
WITH CHECK (public.meal_is_member() AND created_by=auth.uid());
CREATE POLICY ims_meal_feedback_update ON public.meal_feedback FOR UPDATE TO authenticated
USING (public.meal_is_reviewer()) WITH CHECK (public.meal_is_reviewer());
-- No interactive DELETE for beneficiary and complaint records.

CREATE OR REPLACE FUNCTION public.meal_guard_review()
RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
  IF TG_TABLE_NAME='meal_indicators' AND
     (NEW.verification_status IS DISTINCT FROM OLD.verification_status OR
      (OLD.verification_status='verified' AND
       (NEW.actual IS DISTINCT FROM OLD.actual OR NEW.target IS DISTINCT FROM OLD.target)))
     AND NOT public.meal_is_reviewer() THEN
    RAISE EXCEPTION 'Only a MEAL reviewer may verify an indicator';
  END IF;
  IF TG_TABLE_NAME='meal_programme_reports' AND
     (NEW.status='approved' OR NEW.status='published' OR
      OLD.status='approved' OR OLD.status='published')
     AND NEW.status IS DISTINCT FROM OLD.status AND NOT public.meal_is_reviewer() THEN
    RAISE EXCEPTION 'Only a MEAL reviewer may approve or publish reports';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS ims_meal_indicators_review_guard ON public.meal_indicators;
CREATE TRIGGER ims_meal_indicators_review_guard BEFORE UPDATE ON public.meal_indicators
FOR EACH ROW EXECUTE FUNCTION public.meal_guard_review();
DROP TRIGGER IF EXISTS ims_meal_reports_review_guard ON public.meal_programme_reports;
CREATE TRIGGER ims_meal_reports_review_guard BEFORE UPDATE ON public.meal_programme_reports
FOR EACH ROW EXECUTE FUNCTION public.meal_guard_review();

-- Operations management is explicitly assigned: never infer authority from job titles.
CREATE OR REPLACE FUNCTION public.ops_is_manager()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=public,pg_temp AS $$
  SELECT public.emis_verified_role_any(ARRAY[
    'coo','lead_admin','operations_lead','operations_manager'
  ]);
$$;
REVOKE ALL ON FUNCTION public.ops_is_manager() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ops_is_manager() TO authenticated,service_role;

-- Procurement officers can operate procurement requests, but cannot acquire
-- blanket permissions to manage personnel documents, assets or contracts.
CREATE OR REPLACE FUNCTION public.ops_can_manage_procurement()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=public,pg_temp AS $$
  SELECT public.ops_is_manager()
    OR public.emis_verified_role_any(ARRAY['procurement_officer']);
$$;
REVOKE ALL ON FUNCTION public.ops_can_manage_procurement() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ops_can_manage_procurement() TO authenticated,service_role;

DROP POLICY IF EXISTS "ops procurement read" ON public.ops_procurement_requests;
CREATE POLICY ims_procurement_scoped_read ON public.ops_procurement_requests
  FOR SELECT TO authenticated
  USING (public.ops_can_manage_procurement()
    OR requested_by_staff_id=public.ops_my_staff_id());
DROP POLICY IF EXISTS "ops procurement manager update" ON public.ops_procurement_requests;
CREATE POLICY ims_procurement_scoped_update ON public.ops_procurement_requests
  FOR UPDATE TO authenticated USING (public.ops_can_manage_procurement())
  WITH CHECK (public.ops_can_manage_procurement());
DROP POLICY IF EXISTS "ops procurement manager delete" ON public.ops_procurement_requests;
REVOKE DELETE ON public.ops_procurement_requests FROM authenticated;

-- Finance read/write scope must match real role assignments.
CREATE OR REPLACE FUNCTION public.emis_finance_can_read()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=public,pg_temp AS $$
  SELECT public.emis_verified_role_any(ARRAY[
    'finance_admin','finance_lead','finance-lead','management_finance',
    'staff_finance','executive_director','executive_lead'
  ]);
$$;
CREATE OR REPLACE FUNCTION public.emis_finance_can_manage(p_table text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=public,pg_temp AS $$
  SELECT CASE WHEN p_table IN ('emis_budgets','emis_budget_revisions',
      'emis_reconciliations','emis_financial_periods') THEN
    public.emis_verified_role_any(ARRAY['finance_admin','finance_lead','finance-lead','management_finance'])
  ELSE public.emis_verified_role_any(ARRAY[
    'finance_admin','finance_lead','finance-lead','management_finance','staff_finance'
  ]) END;
$$;
REVOKE ALL ON FUNCTION public.emis_finance_can_read() FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.emis_finance_can_manage(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.emis_finance_can_read() TO authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.emis_finance_can_manage(text) TO authenticated,service_role;

DO $$
DECLARE t text; suffix text;
BEGIN
  FOR t,suffix IN SELECT * FROM (VALUES
    ('emis_budgets','budgets'),
    ('emis_budget_revisions','budget revisions'),
    ('emis_expenditures','expenditures'),
    ('emis_finance_payments','payments'),
    ('emis_income_records','income'),
    ('emis_reconciliations','reconciliations'),
    ('emis_financial_periods','periods')
  ) AS x(table_name,policy_suffix)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I','Finance read '||suffix,t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I','Finance manage '||suffix,t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.emis_finance_can_read())','ims_finance_read',t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (public.emis_finance_can_manage(%L))','ims_finance_insert',t,t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (public.emis_finance_can_manage(%L)) WITH CHECK (public.emis_finance_can_manage(%L))','ims_finance_update',t,t,t);
  END LOOP;
END $$;
REVOKE DELETE ON public.emis_budgets,public.emis_budget_revisions,
public.emis_expenditures,public.emis_finance_payments,public.emis_income_records,
public.emis_reconciliations,public.emis_financial_periods FROM authenticated;

-- Only authorized Finance leadership can confirm a payment; status progression is audited separately.
CREATE OR REPLACE FUNCTION public.emis_guard_payment_confirmation()
RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
  IF OLD.status='confirmed' AND NEW IS DISTINCT FROM OLD THEN
    RAISE EXCEPTION 'Confirmed payments are immutable; use an audited reversal entry';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status='confirmed' THEN
    IF NOT public.emis_verified_role_any(ARRAY[
      'finance_admin','finance_lead','finance-lead','management_finance'
    ]) OR OLD.status <> 'processed' THEN
      RAISE EXCEPTION 'A processed payment can only be confirmed by authorized Finance leadership';
    END IF;
    IF nullif(btrim(coalesce(NEW.payment_reference,'')),'') IS NULL OR
       nullif(btrim(coalesce(NEW.receipt_storage_path,'')),'') IS NULL THEN
      RAISE EXCEPTION 'Payment reference and stored receipt are required before confirmation';
    END IF;
    NEW.confirmed_by_staff_id := public.emis_current_staff_id();
    NEW.confirmed_at := now();
  ELSIF NEW.confirmed_by_staff_id IS DISTINCT FROM OLD.confirmed_by_staff_id
       OR NEW.confirmed_at IS DISTINCT FROM OLD.confirmed_at THEN
    RAISE EXCEPTION 'Payment confirmation metadata is system-managed';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS ims_payment_confirmation_guard ON public.emis_finance_payments;
CREATE TRIGGER ims_payment_confirmation_guard BEFORE UPDATE ON public.emis_finance_payments
FOR EACH ROW EXECUTE FUNCTION public.emis_guard_payment_confirmation();

-- National Coordinator must be a separate active identity to verify a trainer's correction.
CREATE OR REPLACE FUNCTION public.emis_field_is_national_coordinator(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.emis_staff_auth_bindings b
    JOIN public.emis_staff s ON s.staff_id=b.staff_id
    WHERE b.auth_user_id=_uid AND b.is_active=true AND s.status='active'
      AND (
        s.dashboard_key='national_coordinator'
        OR EXISTS (SELECT 1 FROM public.emis_staff_role_assignments r
          WHERE r.staff_id=s.staff_id AND r.is_active=true
            AND lower(r.role_code)='national_coordinator')
      )
  );
$$;
REVOKE ALL ON FUNCTION public.emis_field_is_national_coordinator(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.emis_field_is_national_coordinator(uuid) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.emis_guard_field_verification()
RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE v_name text;
BEGIN
  IF NEW.created_by IS DISTINCT FROM OLD.created_by THEN
    RAISE EXCEPTION 'The original field report owner cannot be changed';
  END IF;
  IF OLD.status='verified' AND NEW IS DISTINCT FROM OLD THEN
    RAISE EXCEPTION 'Verified corrections are immutable; create a new correction record';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status='verified' THEN
    IF OLD.status <> 'corrected' OR NOT public.emis_field_is_national_coordinator(auth.uid())
       OR auth.uid()=OLD.created_by THEN
      RAISE EXCEPTION 'Only an independent National Coordinator can verify a corrected issue';
    END IF;
    SELECT s.full_name INTO v_name
    FROM public.emis_staff_auth_bindings b JOIN public.emis_staff s ON s.staff_id=b.staff_id
    WHERE b.auth_user_id=auth.uid() AND b.is_active=true AND s.status='active'
    LIMIT 1;
    NEW.verified_by := coalesce(v_name,'National Coordinator');
    NEW.verified_at := now();
  ELSIF NEW.verified_by IS DISTINCT FROM OLD.verified_by OR
        NEW.verified_at IS DISTINCT FROM OLD.verified_at THEN
    RAISE EXCEPTION 'Verification metadata is system-managed';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS ims_field_verification_guard ON public.emis_field_corrected_issues;
CREATE TRIGGER ims_field_verification_guard BEFORE UPDATE ON public.emis_field_corrected_issues
FOR EACH ROW EXECUTE FUNCTION public.emis_guard_field_verification();

-- Do not permit field-history disappearance when a staff login is removed.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'emis_field_training_sessions','emis_field_success_stories',
    'emis_field_corrected_issues','emis_field_coordinator_reports',
    'emis_field_messages','emis_field_regional_assignments',
    'emis_field_report_reviews','emis_field_meal_links'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ALTER COLUMN created_by DROP NOT NULL',t);
    EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT IF EXISTS %I',t,t||'_created_by_fkey');
    EXECUTE format('ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY(created_by) REFERENCES auth.users(id) ON DELETE SET NULL',t,t||'_created_by_fkey');
  END LOOP;
END $$;

-- Executive decisions must be issued by an actual authorized Executive role.
DROP POLICY IF EXISTS "Executive creates decisions" ON public.emis_executive_decisions;
CREATE POLICY "IMS executive creates" ON public.emis_executive_decisions
FOR INSERT TO authenticated
WITH CHECK (issued_by_staff_id=public.emis_current_staff_id()
  AND public.emis_verified_role_any(ARRAY['executive_director','executive_lead']));
DROP POLICY IF EXISTS "Executive deletes own decisions" ON public.emis_executive_decisions;
REVOKE DELETE ON public.emis_executive_decisions FROM authenticated;

CREATE OR REPLACE FUNCTION public.emis_guard_executive_decision()
RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE actor_id text; is_issuer boolean; is_assignee boolean; is_exec boolean;
BEGIN
  actor_id := public.emis_current_staff_id();
  is_issuer := actor_id=OLD.issued_by_staff_id;
  is_assignee := actor_id=OLD.assigned_to_staff_id;
  is_exec := public.emis_verified_role_any(ARRAY['executive_director','executive_lead']);
  IF NEW.reference IS DISTINCT FROM OLD.reference OR
     NEW.issued_by_staff_id IS DISTINCT FROM OLD.issued_by_staff_id OR
     NEW.assigned_to_staff_id IS DISTINCT FROM OLD.assigned_to_staff_id OR
     NEW.department_code IS DISTINCT FROM OLD.department_code THEN
    RAISE EXCEPTION 'Decision ownership cannot be changed after creation';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NOT (
      (OLD.status='draft' AND NEW.status='issued' AND is_issuer AND is_exec)
      OR (OLD.status='issued' AND NEW.status='acknowledged' AND is_assignee)
      OR (OLD.status='acknowledged' AND NEW.status='in_progress' AND is_assignee)
      OR (OLD.status='returned' AND NEW.status='in_progress' AND is_assignee)
      OR (OLD.status='in_progress' AND NEW.status='submitted_for_verification' AND is_assignee)
      OR (OLD.status='submitted_for_verification' AND NEW.status='verified' AND is_issuer AND is_exec)
      OR (OLD.status='verified' AND NEW.status='closed' AND is_issuer AND is_exec)
      OR (OLD.status IN ('issued','acknowledged','in_progress','submitted_for_verification','verified')
          AND NEW.status='returned' AND is_issuer AND is_exec)
    ) THEN
      RAISE EXCEPTION 'Invalid or unauthorized executive decision transition';
    END IF;
  END IF;
  IF NEW.status='verified' AND OLD.status IS DISTINCT FROM 'verified' THEN
    NEW.verified_by := actor_id;
    NEW.verified_at := now();
  ELSIF NEW.verified_by IS DISTINCT FROM OLD.verified_by OR
        NEW.verified_at IS DISTINCT FROM OLD.verified_at THEN
    RAISE EXCEPTION 'Executive verification metadata is immutable';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS ims_exec_decision_guard ON public.emis_executive_decisions;
CREATE TRIGGER ims_exec_decision_guard BEFORE UPDATE ON public.emis_executive_decisions
FOR EACH ROW EXECUTE FUNCTION public.emis_guard_executive_decision();


-- Operational audit history must survive staff changes and mistaken deletions.
REVOKE DELETE ON public.ops_assets,public.ops_inventory_items,public.ops_suppliers
  FROM authenticated;

-- Contract details already have manager-only RLS. Protect supplier documents
-- and unpublished policy content from ordinary staff as well.
DROP POLICY IF EXISTS "ops suppliers read" ON public.ops_suppliers;
CREATE POLICY ims_ops_suppliers_authorized_read ON public.ops_suppliers
  FOR SELECT TO authenticated
  USING (public.ops_is_manager() OR public.emis_finance_can_read());

DROP POLICY IF EXISTS "ops policies read" ON public.ops_policies;
CREATE POLICY ims_ops_policies_scoped_read ON public.ops_policies
  FOR SELECT TO authenticated
  USING (public.ops_is_manager()
    OR (public.ops_is_staff() AND approval_status='approved'));

DROP POLICY IF EXISTS "ops policy versions read" ON public.ops_policy_versions;
CREATE POLICY ims_ops_policy_versions_scoped_read ON public.ops_policy_versions
  FOR SELECT TO authenticated
  USING (public.ops_is_manager()
    OR EXISTS (
      SELECT 1 FROM public.ops_policies p
      WHERE p.id=policy_id AND p.approval_status='approved'
    ));

COMMIT;

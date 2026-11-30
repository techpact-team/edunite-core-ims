-- 1. RLS init-plan fixes
drop policy if exists "Staff read own row" on public.emis_staff;
create policy "Staff read own row" on public.emis_staff
  for select to authenticated
  using (staff_id in (select b.staff_id from public.emis_staff_auth_bindings b where b.auth_user_id = (select auth.uid()) and b.is_active));

drop policy if exists "emis_staff_admin_insert" on public.emis_staff;
create policy "emis_staff_admin_insert" on public.emis_staff
  for insert to authenticated
  with check (exists (select 1 from public.emis_staff_auth_bindings b join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
    where b.auth_user_id = (select auth.uid()) and b.is_active and r.role_code in ('system_admin','super_admin')));

drop policy if exists "emis_staff_admin_update" on public.emis_staff;
create policy "emis_staff_admin_update" on public.emis_staff
  for update to authenticated
  using (exists (select 1 from public.emis_staff_auth_bindings b join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
    where b.auth_user_id = (select auth.uid()) and b.is_active and r.role_code in ('system_admin','super_admin')))
  with check (exists (select 1 from public.emis_staff_auth_bindings b join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
    where b.auth_user_id = (select auth.uid()) and b.is_active and r.role_code in ('system_admin','super_admin')));

drop policy if exists "Staff read own role assignments" on public.emis_staff_role_assignments;
create policy "Staff read own role assignments" on public.emis_staff_role_assignments
  for select to authenticated
  using (staff_id in (select b.staff_id from public.emis_staff_auth_bindings b where b.auth_user_id = (select auth.uid()) and b.is_active));

drop policy if exists "Staff read own access grants" on public.emis_access_grants;
create policy "Staff read own access grants" on public.emis_access_grants
  for select to authenticated
  using (staff_id in (select b.staff_id from public.emis_staff_auth_bindings b where b.auth_user_id = (select auth.uid()) and b.is_active));

drop policy if exists "Staff read own auth binding" on public.emis_staff_auth_bindings;
create policy "Staff read own auth binding" on public.emis_staff_auth_bindings
  for select to authenticated
  using (auth_user_id = (select auth.uid()));

drop policy if exists "emis_departments_admin_all" on public.emis_departments;
create policy "emis_departments_admin_all" on public.emis_departments
  for all to authenticated
  using (exists (select 1 from public.emis_staff_auth_bindings b join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
    where b.auth_user_id = (select auth.uid()) and b.is_active and r.role_code in ('system_admin','super_admin')))
  with check (exists (select 1 from public.emis_staff_auth_bindings b join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
    where b.auth_user_id = (select auth.uid()) and b.is_active and r.role_code in ('system_admin','super_admin')));

drop policy if exists "emis_staff_dept_assignments_admin" on public.emis_staff_department_assignments;
create policy "emis_staff_dept_assignments_admin" on public.emis_staff_department_assignments
  for all to authenticated
  using (exists (select 1 from public.emis_staff_auth_bindings b join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
    where b.auth_user_id = (select auth.uid()) and b.is_active and r.role_code in ('system_admin','super_admin')))
  with check (exists (select 1 from public.emis_staff_auth_bindings b join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
    where b.auth_user_id = (select auth.uid()) and b.is_active and r.role_code in ('system_admin','super_admin')));

drop policy if exists "emis_org_roles_admin" on public.emis_org_roles;
create policy "emis_org_roles_admin" on public.emis_org_roles
  for all to authenticated
  using (exists (select 1 from public.emis_staff_auth_bindings b join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
    where b.auth_user_id = (select auth.uid()) and b.is_active and r.role_code in ('system_admin','super_admin')))
  with check (exists (select 1 from public.emis_staff_auth_bindings b join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
    where b.auth_user_id = (select auth.uid()) and b.is_active and r.role_code in ('system_admin','super_admin')));

drop policy if exists "superadmin read" on public.emis_email_delivery_log;
create policy "superadmin read" on public.emis_email_delivery_log
  for select to authenticated
  using (exists (select 1 from public.emis_staff_auth_bindings b join public.emis_access_grants g on g.staff_id = b.staff_id
    where b.auth_user_id = (select auth.uid()) and b.is_active and g.permission = 'system.super_admin.access'));

drop policy if exists "emis_security_audit_admin_policy" on public.emis_security_audit_logs;
create policy "emis_security_audit_admin_policy" on public.emis_security_audit_logs
  for all to authenticated
  using (exists (select 1 from public.emis_staff_auth_bindings b join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
    where b.auth_user_id = (select auth.uid()) and b.is_active and r.role_code in ('super_admin','system_admin')))
  with check (exists (select 1 from public.emis_staff_auth_bindings b join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
    where b.auth_user_id = (select auth.uid()) and b.is_active and r.role_code in ('super_admin','system_admin')));

drop policy if exists "emis_invitations_admin_policy" on public.emis_invitations;
create policy "emis_invitations_admin_policy" on public.emis_invitations
  for all to authenticated
  using (exists (select 1 from public.emis_staff_auth_bindings b left join public.emis_staff_role_assignments r on r.staff_id = b.staff_id left join public.emis_access_grants g on g.staff_id = b.staff_id
    where b.auth_user_id = (select auth.uid()) and b.is_active and (r.role_code in ('super_admin','system_admin') or g.permission = 'system.super_admin.access'))
    or (select auth.role()) = 'service_role')
  with check (exists (select 1 from public.emis_staff_auth_bindings b left join public.emis_staff_role_assignments r on r.staff_id = b.staff_id left join public.emis_access_grants g on g.staff_id = b.staff_id
    where b.auth_user_id = (select auth.uid()) and b.is_active and (r.role_code in ('super_admin','system_admin') or g.permission = 'system.super_admin.access'))
    or (select auth.role()) = 'service_role');

-- 2. Mutable search_path fix
alter function public.emis_haversine_m(double precision, double precision, double precision, double precision) set search_path = public;

-- 3. Covering indexes for unindexed foreign keys
create index if not exists idx_eag_granted_by on public.emis_access_grants(granted_by);
create index if not exists idx_eah_actor on public.emis_application_history(actor_staff_id);
create index if not exists idx_eah_application on public.emis_application_history(application_id);
create index if not exists idx_eash_staff on public.emis_application_shares(staff_id);
create index if not exists idx_eapps_created_by on public.emis_applications(created_by_staff_id);
create index if not exists idx_ear_qr_location on public.emis_attendance_records(qr_location_id);
create index if not exists idx_ear_recorded_by on public.emis_attendance_records(recorded_by_staff_id);
create index if not exists idx_ecd_assigned_to on public.emis_content_deliverables(assigned_to_staff_id);
create index if not exists idx_ecd_content on public.emis_content_deliverables(content_id);
create index if not exists idx_eci_requested_by on public.emis_content_items(requested_by_staff_id);
create index if not exists idx_edep_lead on public.emis_departments(lead_staff_id);
create index if not exists idx_eed_decided_by on public.emis_enrollment_decisions(decided_by_staff_id);
create index if not exists idx_eeh_actor on public.emis_enterprise_history(actor_staff_id);
create index if not exists idx_eeh_request on public.emis_enterprise_history(request_id);
create index if not exists idx_eer_assigned_to on public.emis_enterprise_requests(assigned_to_staff_id);
create index if not exists idx_eer_created_by on public.emis_enterprise_requests(created_by_staff_id);
create index if not exists idx_eer_linked_fin on public.emis_enterprise_requests(linked_financial_request_id);
create index if not exists idx_eea_assigned_by on public.emis_executive_actions(assigned_by_staff_id);
create index if not exists idx_eex_reviewed_by on public.emis_executive_reports(reviewed_by);
create index if not exists idx_efr_linked_work on public.emis_financial_requests(linked_work_id);
create index if not exists idx_efr_requester on public.emis_financial_requests(requester_staff_id);
create index if not exists idx_efrev_request on public.emis_financial_reviews(request_id);
create index if not exists idx_efrev_reviewer on public.emis_financial_reviews(reviewer_staff_id);
create index if not exists idx_einv_invited_by on public.emis_invitations(invited_by);
create index if not exists idx_elch_actor on public.emis_learner_case_history(actor_staff_id);
create index if not exists idx_elch_case on public.emis_learner_case_history(case_id);
create index if not exists idx_elc_assigned_to on public.emis_learner_cases(assigned_to_staff_id);
create index if not exists idx_elc_created_by on public.emis_learner_cases(created_by_staff_id);
create index if not exists idx_elc_learner on public.emis_learner_cases(learner_id);
create index if not exists idx_eli_case on public.emis_learner_interactions(case_id);
create index if not exists idx_eli_recorded_by on public.emis_learner_interactions(recorded_by_staff_id);
create index if not exists idx_elr_staff on public.emis_leave_requests(staff_id);
create index if not exists idx_emc_activity on public.emis_meal_checks(activity_id);
create index if not exists idx_emc_checked_by on public.emis_meal_checks(checked_by_staff_id);
create index if not exists idx_enotif_recipient on public.emis_notifications(recipient_staff_id);
create index if not exists idx_enotif_work on public.emis_notifications(work_id);
create index if not exists idx_eopr_parent on public.emis_operational_reports(parent_report_id);
create index if not exists idx_eopr_reviewed_by on public.emis_operational_reports(reviewed_by);
create index if not exists idx_epa_submitted_by on public.emis_programme_activities(submitted_by_staff_id);
create index if not exists idx_eqae_token on public.emis_qr_attendance_events(token_id);
create index if not exists idx_eqev_location on public.emis_qr_events(location_id);
create index if not exists idx_eqev_staff on public.emis_qr_events(staff_id);
create index if not exists idx_eqev_token on public.emis_qr_events(token_id);
create index if not exists idx_eqloc_created_by on public.emis_qr_locations(created_by);
create index if not exists idx_erh_actor on public.emis_referral_history(actor_staff_id);
create index if not exists idx_erh_referral on public.emis_referral_history(referral_id);
create index if not exists idx_err_configured_by on public.emis_reporting_relationships(configured_by);
create index if not exists idx_esow_reviewed_by on public.emis_scope_of_work(reviewed_by);
create index if not exists idx_estaff_dept on public.emis_staff(department_code);
create index if not exists idx_esab_bound_by on public.emis_staff_auth_bindings(bound_by);
create index if not exists idx_esra_org_role on public.emis_staff_role_assignments(org_role_id);
create index if not exists idx_esc_updated_by on public.emis_system_config(updated_by_staff_id);
create index if not exists idx_esi_auth_user on public.emis_system_initialization(auth_user_id);
create index if not exists idx_esi_initial_superadmin on public.emis_system_initialization(initial_super_admin_id);
create index if not exists idx_etr_assigned_to on public.emis_technical_referrals(assigned_to_staff_id);
create index if not exists idx_etr_case on public.emis_technical_referrals(case_id);
create index if not exists idx_etr_created_by on public.emis_technical_referrals(created_by_staff_id);
create index if not exists idx_ewc_author on public.emis_work_comments(author_staff_id);
create index if not exists idx_ewc_work on public.emis_work_comments(work_id);
create index if not exists idx_ewe_uploaded_by on public.emis_work_evidence(uploaded_by_staff_id);
create index if not exists idx_ewh_actor on public.emis_work_history(actor_staff_id);
create index if not exists idx_ewh_work on public.emis_work_history(work_id);
create index if not exists idx_ewi_assigned_to on public.emis_work_items(assigned_to_staff_id);
create index if not exists idx_ewi_created_by on public.emis_work_items(created_by_staff_id);
create index if not exists idx_ewi_owner on public.emis_work_items(owner_staff_id);
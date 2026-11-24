-- Allow staff records to be deleted even when other tables reference them.
-- Account-specific tables (auth bindings, role assignments, access grants)
-- use CASCADE — deleting the staff member removes their account-level config.
-- Historical/operational tables use SET NULL — the record is preserved with
-- a blank staff reference so history is not lost.

-- ===== CASCADE (account-specific / junction tables) =====

-- emis_staff_auth_bindings: staff_id IS the primary key
ALTER TABLE public.emis_staff_auth_bindings
  DROP CONSTRAINT IF EXISTS emis_staff_auth_bindings_staff_id_fkey;
ALTER TABLE public.emis_staff_auth_bindings
  ADD CONSTRAINT emis_staff_auth_bindings_staff_id_fkey
  FOREIGN KEY (staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE CASCADE;

-- emis_staff_role_assignments
ALTER TABLE public.emis_staff_role_assignments
  DROP CONSTRAINT IF EXISTS emis_staff_role_assignments_staff_id_fkey;
ALTER TABLE public.emis_staff_role_assignments
  ADD CONSTRAINT emis_staff_role_assignments_staff_id_fkey
  FOREIGN KEY (staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE CASCADE;

-- emis_access_grants
ALTER TABLE public.emis_access_grants
  DROP CONSTRAINT IF EXISTS emis_access_grants_staff_id_fkey;
ALTER TABLE public.emis_access_grants
  ADD CONSTRAINT emis_access_grants_staff_id_fkey
  FOREIGN KEY (staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE CASCADE;

-- emis_application_shares: staff_id is part of composite PK, cannot be NULL → CASCADE
ALTER TABLE public.emis_application_shares
  DROP CONSTRAINT IF EXISTS emis_application_shares_staff_id_fkey;
ALTER TABLE public.emis_application_shares
  ADD CONSTRAINT emis_application_shares_staff_id_fkey
  FOREIGN KEY (staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE CASCADE;

-- ===== SET NULL (historical/operational records) =====

-- emis_applications.created_by_staff_id
ALTER TABLE public.emis_applications ALTER COLUMN created_by_staff_id DROP NOT NULL;
ALTER TABLE public.emis_applications
  DROP CONSTRAINT IF EXISTS emis_applications_created_by_staff_id_fkey;
ALTER TABLE public.emis_applications
  ADD CONSTRAINT emis_applications_created_by_staff_id_fkey
  FOREIGN KEY (created_by_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_attendance_records.staff_id
ALTER TABLE public.emis_attendance_records ALTER COLUMN staff_id DROP NOT NULL;
ALTER TABLE public.emis_attendance_records
  DROP CONSTRAINT IF EXISTS emis_attendance_records_staff_id_fkey;
ALTER TABLE public.emis_attendance_records
  ADD CONSTRAINT emis_attendance_records_staff_id_fkey
  FOREIGN KEY (staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_attendance_records.recorded_by_staff_id
ALTER TABLE public.emis_attendance_records ALTER COLUMN recorded_by_staff_id DROP NOT NULL;
ALTER TABLE public.emis_attendance_records
  DROP CONSTRAINT IF EXISTS emis_attendance_records_recorded_by_staff_id_fkey;
ALTER TABLE public.emis_attendance_records
  ADD CONSTRAINT emis_attendance_records_recorded_by_staff_id_fkey
  FOREIGN KEY (recorded_by_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_leave_requests.staff_id
ALTER TABLE public.emis_leave_requests ALTER COLUMN staff_id DROP NOT NULL;
ALTER TABLE public.emis_leave_requests
  DROP CONSTRAINT IF EXISTS emis_leave_requests_staff_id_fkey;
ALTER TABLE public.emis_leave_requests
  ADD CONSTRAINT emis_leave_requests_staff_id_fkey
  FOREIGN KEY (staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_notifications.recipient_staff_id
ALTER TABLE public.emis_notifications ALTER COLUMN recipient_staff_id DROP NOT NULL;
ALTER TABLE public.emis_notifications
  DROP CONSTRAINT IF EXISTS emis_notifications_recipient_staff_id_fkey;
ALTER TABLE public.emis_notifications
  ADD CONSTRAINT emis_notifications_recipient_staff_id_fkey
  FOREIGN KEY (recipient_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_work_items.owner_staff_id
ALTER TABLE public.emis_work_items ALTER COLUMN owner_staff_id DROP NOT NULL;
ALTER TABLE public.emis_work_items
  DROP CONSTRAINT IF EXISTS emis_work_items_owner_staff_id_fkey;
ALTER TABLE public.emis_work_items
  ADD CONSTRAINT emis_work_items_owner_staff_id_fkey
  FOREIGN KEY (owner_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_work_items.created_by_staff_id
ALTER TABLE public.emis_work_items ALTER COLUMN created_by_staff_id DROP NOT NULL;
ALTER TABLE public.emis_work_items
  DROP CONSTRAINT IF EXISTS emis_work_items_created_by_staff_id_fkey;
ALTER TABLE public.emis_work_items
  ADD CONSTRAINT emis_work_items_created_by_staff_id_fkey
  FOREIGN KEY (created_by_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_work_items.assigned_to_staff_id (already nullable)
ALTER TABLE public.emis_work_items
  DROP CONSTRAINT IF EXISTS emis_work_items_assigned_to_staff_id_fkey;
ALTER TABLE public.emis_work_items
  ADD CONSTRAINT emis_work_items_assigned_to_staff_id_fkey
  FOREIGN KEY (assigned_to_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_work_comments.author_staff_id
ALTER TABLE public.emis_work_comments ALTER COLUMN author_staff_id DROP NOT NULL;
ALTER TABLE public.emis_work_comments
  DROP CONSTRAINT IF EXISTS emis_work_comments_author_staff_id_fkey;
ALTER TABLE public.emis_work_comments
  ADD CONSTRAINT emis_work_comments_author_staff_id_fkey
  FOREIGN KEY (author_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_work_evidence.uploaded_by_staff_id
ALTER TABLE public.emis_work_evidence ALTER COLUMN uploaded_by_staff_id DROP NOT NULL;
ALTER TABLE public.emis_work_evidence
  DROP CONSTRAINT IF EXISTS emis_work_evidence_uploaded_by_staff_id_fkey;
ALTER TABLE public.emis_work_evidence
  ADD CONSTRAINT emis_work_evidence_uploaded_by_staff_id_fkey
  FOREIGN KEY (uploaded_by_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_work_history.actor_staff_id (already nullable)
ALTER TABLE public.emis_work_history
  DROP CONSTRAINT IF EXISTS emis_work_history_actor_staff_id_fkey;
ALTER TABLE public.emis_work_history
  ADD CONSTRAINT emis_work_history_actor_staff_id_fkey
  FOREIGN KEY (actor_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_learner_cases.created_by_staff_id
ALTER TABLE public.emis_learner_cases ALTER COLUMN created_by_staff_id DROP NOT NULL;
ALTER TABLE public.emis_learner_cases
  DROP CONSTRAINT IF EXISTS emis_learner_cases_created_by_staff_id_fkey;
ALTER TABLE public.emis_learner_cases
  ADD CONSTRAINT emis_learner_cases_created_by_staff_id_fkey
  FOREIGN KEY (created_by_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_learner_cases.assigned_to_staff_id (already nullable)
ALTER TABLE public.emis_learner_cases
  DROP CONSTRAINT IF EXISTS emis_learner_cases_assigned_to_staff_id_fkey;
ALTER TABLE public.emis_learner_cases
  ADD CONSTRAINT emis_learner_cases_assigned_to_staff_id_fkey
  FOREIGN KEY (assigned_to_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_learner_interactions.recorded_by_staff_id
ALTER TABLE public.emis_learner_interactions ALTER COLUMN recorded_by_staff_id DROP NOT NULL;
ALTER TABLE public.emis_learner_interactions
  DROP CONSTRAINT IF EXISTS emis_learner_interactions_recorded_by_staff_id_fkey;
ALTER TABLE public.emis_learner_interactions
  ADD CONSTRAINT emis_learner_interactions_recorded_by_staff_id_fkey
  FOREIGN KEY (recorded_by_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_technical_referrals.created_by_staff_id
ALTER TABLE public.emis_technical_referrals ALTER COLUMN created_by_staff_id DROP NOT NULL;
ALTER TABLE public.emis_technical_referrals
  DROP CONSTRAINT IF EXISTS emis_technical_referrals_created_by_staff_id_fkey;
ALTER TABLE public.emis_technical_referrals
  ADD CONSTRAINT emis_technical_referrals_created_by_staff_id_fkey
  FOREIGN KEY (created_by_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_technical_referrals.assigned_to_staff_id (already nullable)
ALTER TABLE public.emis_technical_referrals
  DROP CONSTRAINT IF EXISTS emis_technical_referrals_assigned_to_staff_id_fkey;
ALTER TABLE public.emis_technical_referrals
  ADD CONSTRAINT emis_technical_referrals_assigned_to_staff_id_fkey
  FOREIGN KEY (assigned_to_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_enrollment_decisions.decided_by_staff_id
ALTER TABLE public.emis_enrollment_decisions ALTER COLUMN decided_by_staff_id DROP NOT NULL;
ALTER TABLE public.emis_enrollment_decisions
  DROP CONSTRAINT IF EXISTS emis_enrollment_decisions_decided_by_staff_id_fkey;
ALTER TABLE public.emis_enrollment_decisions
  ADD CONSTRAINT emis_enrollment_decisions_decided_by_staff_id_fkey
  FOREIGN KEY (decided_by_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_financial_requests.requester_staff_id
ALTER TABLE public.emis_financial_requests ALTER COLUMN requester_staff_id DROP NOT NULL;
ALTER TABLE public.emis_financial_requests
  DROP CONSTRAINT IF EXISTS emis_financial_requests_requester_staff_id_fkey;
ALTER TABLE public.emis_financial_requests
  ADD CONSTRAINT emis_financial_requests_requester_staff_id_fkey
  FOREIGN KEY (requester_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_financial_reviews.reviewer_staff_id
ALTER TABLE public.emis_financial_reviews ALTER COLUMN reviewer_staff_id DROP NOT NULL;
ALTER TABLE public.emis_financial_reviews
  DROP CONSTRAINT IF EXISTS emis_financial_reviews_reviewer_staff_id_fkey;
ALTER TABLE public.emis_financial_reviews
  ADD CONSTRAINT emis_financial_reviews_reviewer_staff_id_fkey
  FOREIGN KEY (reviewer_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_enterprise_requests.created_by_staff_id
ALTER TABLE public.emis_enterprise_requests ALTER COLUMN created_by_staff_id DROP NOT NULL;
ALTER TABLE public.emis_enterprise_requests
  DROP CONSTRAINT IF EXISTS emis_enterprise_requests_created_by_staff_id_fkey;
ALTER TABLE public.emis_enterprise_requests
  ADD CONSTRAINT emis_enterprise_requests_created_by_staff_id_fkey
  FOREIGN KEY (created_by_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_enterprise_requests.assigned_to_staff_id (already nullable)
ALTER TABLE public.emis_enterprise_requests
  DROP CONSTRAINT IF EXISTS emis_enterprise_requests_assigned_to_staff_id_fkey;
ALTER TABLE public.emis_enterprise_requests
  ADD CONSTRAINT emis_enterprise_requests_assigned_to_staff_id_fkey
  FOREIGN KEY (assigned_to_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_programme_activities.submitted_by_staff_id
ALTER TABLE public.emis_programme_activities ALTER COLUMN submitted_by_staff_id DROP NOT NULL;
ALTER TABLE public.emis_programme_activities
  DROP CONSTRAINT IF EXISTS emis_programme_activities_submitted_by_staff_id_fkey;
ALTER TABLE public.emis_programme_activities
  ADD CONSTRAINT emis_programme_activities_submitted_by_staff_id_fkey
  FOREIGN KEY (submitted_by_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_meal_checks.checked_by_staff_id
ALTER TABLE public.emis_meal_checks ALTER COLUMN checked_by_staff_id DROP NOT NULL;
ALTER TABLE public.emis_meal_checks
  DROP CONSTRAINT IF EXISTS emis_meal_checks_checked_by_staff_id_fkey;
ALTER TABLE public.emis_meal_checks
  ADD CONSTRAINT emis_meal_checks_checked_by_staff_id_fkey
  FOREIGN KEY (checked_by_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_content_items.requested_by_staff_id
ALTER TABLE public.emis_content_items ALTER COLUMN requested_by_staff_id DROP NOT NULL;
ALTER TABLE public.emis_content_items
  DROP CONSTRAINT IF EXISTS emis_content_items_requested_by_staff_id_fkey;
ALTER TABLE public.emis_content_items
  ADD CONSTRAINT emis_content_items_requested_by_staff_id_fkey
  FOREIGN KEY (requested_by_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_content_deliverables.assigned_to_staff_id
ALTER TABLE public.emis_content_deliverables ALTER COLUMN assigned_to_staff_id DROP NOT NULL;
ALTER TABLE public.emis_content_deliverables
  DROP CONSTRAINT IF EXISTS emis_content_deliverables_assigned_to_staff_id_fkey;
ALTER TABLE public.emis_content_deliverables
  ADD CONSTRAINT emis_content_deliverables_assigned_to_staff_id_fkey
  FOREIGN KEY (assigned_to_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_departments.lead_staff_id (already nullable)
ALTER TABLE public.emis_departments
  DROP CONSTRAINT IF EXISTS emis_departments_lead_staff_id_fkey;
ALTER TABLE public.emis_departments
  ADD CONSTRAINT emis_departments_lead_staff_id_fkey
  FOREIGN KEY (lead_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_application_history.actor_staff_id (already nullable)
ALTER TABLE public.emis_application_history
  DROP CONSTRAINT IF EXISTS emis_application_history_actor_staff_id_fkey;
ALTER TABLE public.emis_application_history
  ADD CONSTRAINT emis_application_history_actor_staff_id_fkey
  FOREIGN KEY (actor_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_learner_case_history.actor_staff_id (already nullable)
ALTER TABLE public.emis_learner_case_history
  DROP CONSTRAINT IF EXISTS emis_learner_case_history_actor_staff_id_fkey;
ALTER TABLE public.emis_learner_case_history
  ADD CONSTRAINT emis_learner_case_history_actor_staff_id_fkey
  FOREIGN KEY (actor_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_referral_history.actor_staff_id (already nullable)
ALTER TABLE public.emis_referral_history
  DROP CONSTRAINT IF EXISTS emis_referral_history_actor_staff_id_fkey;
ALTER TABLE public.emis_referral_history
  ADD CONSTRAINT emis_referral_history_actor_staff_id_fkey
  FOREIGN KEY (actor_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_enterprise_history.actor_staff_id (already nullable)
ALTER TABLE public.emis_enterprise_history
  DROP CONSTRAINT IF EXISTS emis_enterprise_history_actor_staff_id_fkey;
ALTER TABLE public.emis_enterprise_history
  ADD CONSTRAINT emis_enterprise_history_actor_staff_id_fkey
  FOREIGN KEY (actor_staff_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;

-- emis_system_initialization.initial_super_admin_id
ALTER TABLE public.emis_system_initialization ALTER COLUMN initial_super_admin_id DROP NOT NULL;
ALTER TABLE public.emis_system_initialization
  DROP CONSTRAINT IF EXISTS emis_system_initialization_initial_super_admin_id_fkey;
ALTER TABLE public.emis_system_initialization
  ADD CONSTRAINT emis_system_initialization_initial_super_admin_id_fkey
  FOREIGN KEY (initial_super_admin_id) REFERENCES public.emis_staff(staff_id) ON DELETE SET NULL;
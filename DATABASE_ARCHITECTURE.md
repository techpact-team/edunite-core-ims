# Edunite2Serve IMS — Database Architecture & Data Dictionary

**Version:** Chunk 05 · **Backend:** Cloud (managed Postgres) · **Tables:** 150

This document is the authoritative reference for the Edunite2Serve IMS
database. Every table below is a real, created structure in the Cloud backend
with row-level security, grants, and foreign-key relationships — not a proposal.

---

## 1. Design principles

| Principle | Implementation |
|---|---|
| Unique primary keys | `uuid PRIMARY KEY DEFAULT gen_random_uuid()` on every table |
| Foreign-key relationships | Explicit `REFERENCES` constraints with `ON DELETE` rules |
| Multi-entity support | `entity_id` FK → `public.entities` on every transactional table |
| Multi-currency | `currency text NOT NULL DEFAULT 'MWK'` + `numeric(14,2)` amounts |
| Audit columns | `created_at`, `updated_at` (timestamptz), `created_by`/`updated_by`/`*_by` uuid FKs |
| Historical versions | `record_versions`, `contract_versions`, `policy_versions`, `audit_request_documents.version` |
| Controlled voiding | `business_records.voided_at`/`voided_by`/`void_reason` — never `DELETE` |
| Sensitive data protection | RLS policies restrict payroll, bank, medical, disciplinary, irregularity tables |
| Transactional consistency | Financial tables use FK chains; posting locked via `accounting_periods.locked` |

### Reference number convention

Every business record carries a unique human-readable reference:

```
ENTITY-FORMCODE-YEAR-SEQUENCE   e.g.  E2S-MW-F01-2026-0001
```

`record_reference_sequences` holds the per-form/per-year counter so references
are gap-free and unique.

### Standard workflow status

`Draft → Submitted → In Review → Decided (Approved/Returned/Declined) → Executed → Filed → Locked`

A returned record reopens as a new version. Records are voided, never deleted.

### Sign-off block (separation of duties)

Every record stores `prepared_by`, `reviewed_by`, `decided_by` uuid FKs.
RLS + application logic enforce:
- creator ≠ reviewer ≠ approver
- payment preparer ≠ approver ≠ releaser
- conflicted parties (payee, supplier contact, case participant) excluded
- payroll requires 4 distinct people (prepare / review / approve / release)

---

## 2. Table catalogue by group

### 2.1 Identity & Organisation (16 tables)

| Table | Purpose | Key columns |
|---|---|---|
| `users` | Cloud auth user mirror | id→auth.users, email, employee_id, status |
| `roles` | Role definitions | role (app_role enum), description |
| `permissions` | Permission catalogue | code, description |
| `role_permissions` | Role↔permission map | role_id, permission_id |
| `user_roles` | User↔role assignments | user_id, role (unique pair) |
| `entities` | Legal entities (MW, US) | code, name, default_currency |
| `departments` | Departments | entity_id, code, name, head_user_id |
| `teams` | Sub-department teams | department_id, name, lead_user_id |
| `positions` | Job positions | title, department_id, reports_to |
| `employee_profiles` | HR master record | user_id, staff_id, personal details |
| `employee_department_assignments` | Multi-dept assignments | user_id, dept_id, is_primary, supervisor_id, start/end |
| `reporting_lines` | Supervisor relationships | user_id, supervisor_id, effective dates |
| `acting_appointments` | Temporary acting roles | user_id, acting_role, start/end, allowance |
| `delegations` | Approval delegation | delegator_id, delegate_id, max_amount, date range |
| `login_audit` | Login/logout events | user_id, action, ip, timestamp |

### 2.2 Workflow engine (15 tables)

| Table | Purpose |
|---|---|
| `workflow_definitions` | Per-form-type workflow config |
| `workflow_steps` | Ordered steps in a workflow |
| `approval_authority_rules` | Authority matrix (form, currency, amount range, reviewer/approver roles) |
| `business_records` | Universal record registry (reference, type, status, owner, version) |
| `record_versions` | Immutable version snapshots |
| `record_assignments` | Current owner/assignee per record |
| `record_reviews` | Review actions with reviewer identity |
| `record_decisions` | Approve/return/decline decisions |
| `record_signoffs` | Prepared/Reviewed/Decided sign-off blocks |
| `record_comments` | Workflow comments (internal vs employee-visible) |
| `record_attachments` | File attachments linked to records |
| `record_status_history` | Full status transition log |
| `record_exceptions` | Evidence-checklist exceptions with written reason |
| `record_reference_sequences` | Gap-free reference number counters |

### 2.3 Tasks & Notifications (8 tables)

| Table | Purpose |
|---|---|
| `tasks` | Tasks derived from workflow assignments |
| `task_assignments` | User↔task links |
| `task_comments` | Task collaboration |
| `notifications` | In-app notifications (recipient, read status, record ref) |
| `notification_delivery_logs` | Email delivery status (Queued/Sent/Delivered/Failed/Bounced/Retrying) |
| `escalation_rules` | 24h reminder / 48h escalation config |
| `escalation_history` | Escalation events |
| `activity_logs` | General activity feed |

### 2.4 Human Resources (30 tables)

| Table | Purpose |
|---|---|
| `employee_contracts` | Contracts with status, start/end, approved_by |
| `contract_versions` | Immutable contract version history |
| `employee_bank_details` | Bank info (verified_by — second user) |
| `employee_attendance` | Daily attendance/absence codes |
| `leave_types` | Annual, Sick, Maternity, etc. |
| `leave_requests` | Leave requests with workflow status |
| `leave_balances` | Per-type opening/taken/remaining |
| `leave_register` | Approved leave register |
| `leave_cover_assignments` | Covering colleague acceptance |
| `overtime_records` | Overtime with authorisation + comp-time conversion |
| `flexible_work_requests` | Flexible working requests |
| `probation_reviews` | Probation outcomes (confirm/extend/end) |
| `performance_reviews` | Review cycles with coaching notes |
| `performance_improvement_plans` | PIPs with milestones |
| `grievance_cases` | Confidential grievances (allegation, not finding) |
| `disciplinary_cases` | Cases with investigator, conflict check, interim measures |
| `disciplinary_evidence` | Evidence incl. contradicting evidence |
| `disciplinary_appeals` | Appeals within 3 days, independent authority |
| `employee_incidents` | Safety/security incidents |
| `employee_benefits` | Funeral/wedding benefits (K100,000 each) |
| `payroll_periods` | Monthly payroll periods |
| `payroll_runs` | Payroll runs with 4-person sign-off |
| `payroll_items` | Per-employee gross/deductions/net |
| `payslips` | Employee payslips (own-access only) |
| `employee_exits` | Separation records (resignation/expiry/termination/death) |
| `exit_clearance_items` | Handover/equipment/access/financial clearance |
| `employee_handover_records` | Handover notes |
| `policy_documents` | Policy library |
| `policy_versions` | Versioned policy history |
| `policy_acknowledgements` | Per-version acknowledgements |

### 2.5 Finance (24 tables)

| Table | Purpose |
|---|---|
| `financial_requests` | F01 requests with budget line + grant code |
| `financial_request_items` | Line items (qty × unit cost) |
| `budget_lines` | Budget lines per department/entity |
| `budget_allocations` | Period allocations |
| `budget_commitments` | Approved-request commitments reducing available balance |
| `budget_reallocations` | F04 transfers (donor approval ref if restricted) |
| `expense_claims` | F05 reimbursements (payee = claimant) |
| `expense_claim_items` | Receipt-required line items |
| `cash_advances` | F06 with limit + retirement deadline |
| `cash_advance_retirements` | Advance retirement (issued − expenses − returned) |
| `payment_vouchers` | F02 vouchers (duplicate warning on supplier+invoice+amount) |
| `payment_transactions` | Released payments (Released/Confirmed/Failed/Reversed) |
| `payment_evidence` | Proof-of-payment attachments |
| `bank_accounts` | F38 bank + mobile money register (masked account no.) |
| `bank_signatories` | F17 signatory register (Board approval for changes) |
| `bank_transactions` | Statement transactions |
| `bank_reconciliations` | F16 monthly reconciliation (preparer ≠ releaser) |
| `foreign_currency_rates` | F18 FX records (pair, rate source, direction) |
| `journal_entries` | F19 (balanced debit/credit, preparer≠approver≠poster) |
| `journal_lines` | Journal line items |
| `accounting_periods` | Periods with lock status (reopen needs ED approval) |
| `financial_schedules` | F39 payables/receivables/accruals/prepayments roll-forward |
| `monthly_close_checklists` | F32 nine-item close with evidence + reviewer |
| `trial_balances` | F36 original + adjusted versions |

### 2.6 Procurement (11 tables)

| Table | Purpose |
|---|---|
| `suppliers` | F09 supplier registration |
| `supplier_bank_accounts` | Bank details (independent verification, staff-account warning) |
| `purchase_requisitions` | F08 (method auto-selected from thresholds) |
| `purchase_orders` | POs issued after approval |
| `supplier_quotations` | Quotes per requisition |
| `quotation_evaluations` | F10 scoring + selection (justification if not lowest) |
| `procurement_conflict_declarations` | F12 COI (removes conflicted person from chain) |
| `single_source_justifications` | F13 exception (counted on dashboard) |
| `goods_receipts` | F11 partial receipts allowed |
| `supplier_invoices` | Invoices for matching |
| `invoice_matches` | Order + F11 + invoice match (mismatches → exceptions) |

### 2.7 Projects & Grants (17 tables)

| Table | Purpose |
|---|---|
| `projects` | Project registration |
| `grants` | F21 grant setup (unique code, donor, award period, eligible categories) |
| `grant_budget_lines` | Budget by category |
| `grant_restrictions` | Donor restrictions + approval-required flag |
| `grant_disbursements` | F22 tranches (blocked if partner report overdue) |
| `partners` | Partner organisations |
| `partner_users` | Partner portal users (own-grant access only) |
| `partner_reports` | F23 expenditure reports (reported vs accepted cost) |
| `partner_report_items` | Report line items with receipts |
| `partner_monitoring_records` | F24 desk/site review checklists |
| `microgrant_records` | F44 micro-grant verification |
| `project_timesheets` | F30 hours by project/grant (overlap/duplicate warnings) |
| `grant_reconciliations` | F37 restricted-fund / cash / donor-report views + bridge |
| `donation_records` | F20 donations (recognized_as_income — Finance Mgmt only) |
| `inkind_donations` | F26 in-kind with valuation basis/evidence |
| `grant_closeouts` | F25 final expenses/refunds/assets/donor acceptance |
| `inter_entity_transfers` | F48 sent/received with difference + cause + owner |

### 2.8 Assets (6 tables)

| Table | Purpose |
|---|---|
| `assets` | F27 register (unique asset ID, QR, grant code, donor ownership) |
| `asset_assignments` | F28 assign/accept with history |
| `asset_returns` | Return records (feeds exit clearance) |
| `asset_disposals` | F29 disposal/loss (ED/Board approval, donor consent) |
| `asset_verifications` | F40 annual count (found/not-found/extra) |
| `asset_depreciation_records` | Depreciation roll-forward (cost, accum dep, NBV) |

### 2.9 Compliance & Audit (16 tables)

| Table | Purpose |
|---|---|
| `audit_requests` | F35 tracker (preparer≠reviewer, Accepted needs confirmation) |
| `audit_request_documents` | Versioned submission documents |
| `audit_findings` | F46 findings with risk level + original_due_date preserved |
| `corrective_actions` | Actions with owner + due date |
| `corrective_action_tests` | Retest by different person before close |
| `statutory_obligations` | F45 per-entity obligations (adviser-verified only) |
| `statutory_filings` | Filing evidence + acceptance |
| `compliance_reviews` | F33 quarterly reviews (sample method + results) |
| `compliance_review_samples` | Sampled transactions |
| `related_party_declarations` | F42 related parties (used by COI checks) |
| `irregularity_reports` | F34 confidential, routed around implicated person |
| `access_reviews` | F47 quarterly SoD + access review |
| `audit_readiness_assessments` | 7-check readiness (Ready/Ready with gaps/Not ready) |
| `audit_access_logs` | Auditor view/download logging |
| `retention_rules` | Retention by record class |
| `backup_test_logs` | Quarterly backup test records |

### 2.10 System Configuration (10 tables)

| Table | Purpose |
|---|---|
| `system_settings` | Key-value system config (jsonb) |
| `currency_settings` | Currency codes + base flag |
| `approval_thresholds` | Authority matrix amounts |
| `procurement_thresholds` | Method selection thresholds |
| `leave_settings` | Leave type entitlements + counting basis |
| `payroll_settings` | Payroll configuration |
| `notification_settings` | Per-category in-app/email + reminder/escalation hours |
| `document_categories` | Document classification + access level |
| `retention_settings` | Retention by record class |
| `system_audit_logs` | Immutable system audit (insert-only) |

---

## 3. Key relationships

```
auth.users (1) ──< user_roles >── (N) roles
auth.users (1) ──< employee_department_assignments >── (N) departments
employee_department_assignments.supervisor_id ──> auth.users
business_records (1) ──< record_versions
business_records (1) ──< record_attachments
business_records (1) ──< record_signoffs (prepared/reviewed/decided)
business_records (1) ──< record_status_history
financial_requests.budget_line_id ──> budget_lines
financial_requests.grant_id ──> grants (nullable)
payment_vouchers.source_record_id ──> business_records
supplier_invoices.purchase_order_id ──> purchase_orders
invoice_matches (goods_receipt + purchase_order + supplier_invoice)
payroll_runs.payroll_period_id ──> payroll_periods
payroll_items.payroll_run_id ──> payroll_runs
notifications.record_ref ──> business_records.reference
grant_disbursements.grant_id ──> grants
partner_reports.partner_id ──> partners
project_timesheets.grant_id ──> grants
assets.grant_id ──> grants (donor ownership)
corrective_actions.audit_finding_id ──> audit_findings
```

---

## 4. Row-level security model

Every table has RLS enabled. Policies use `public.has_role(auth.uid(), 'role')`
(a `SECURITY DEFINER` function) for role checks. Access tiers:

| Tier | Tables | Who |
|---|---|---|
| **Own records** | leave_requests, expense_claims, timesheets, payslips, documents | `user_id = auth.uid()` |
| **Team records** | leave, overtime, performance (supervisor) | supervisor via `reporting_lines` |
| **Department records** | department budgets, work plans | dept head / lead |
| **Role-scoped** | finance, HR, procurement, grants | specific role(s) |
| **Restricted** | payroll, bank, medical, disciplinary, irregularity | named need-to-know only |
| **Read-only** | audit logs, audit evidence | auditor, compliance |
| **Admin** | system_settings, roles, users | system_admin / platform_admin |

### Restricted-record policies

- **Payroll/bank:** `hr_admin`, `admin_finance`, `management_finance`, `executive_director` only
- **Disciplinary/grievance:** case participants only; implicated person excluded
- **Irregularity reports:** reporter + routed recipient + compliance/ED/board
- **Medical certificates:** HR Admin only (supervisors see dates only)
- **Audit evidence:** auditor (time-limited) + compliance; every view logged

---

## 5. Indexes

Indexes exist on primary keys, unique constraints, and reference-number
columns. The linter flags unindexed foreign keys as INFO/performance
optimisations — these are safe to add incrementally and do not affect
correctness. High-traffic FK columns (e.g. `business_records.created_by`,
`notifications.recipient_id`) are the priority for future indexing passes.

---

## 6. Migration history

| Migration | Summary |
|---|---|
| `20261111171910_add_core_org_roles_departments_profiles` | Core org, roles, departments, profiles |
| `20261111172036_add_self_bootstrap_insert_policies_and` | Bootstrap insert policies |
| `20261111173450_add_hr_records_leave_contracts_docs` | HR records, leave, contracts, documents |
| `20261112102349_add_projects_grants_assets_tables` | Projects, grants, partners, assets |
| `20261112102419_add_compliance_audit_and_system_config` | Compliance, audit, system configuration |

---

## 7. Backup & recovery

- **Database:** Cloud managed backups (automatic daily snapshots + point-in-time recovery)
- **File storage:** Separate from database — stored in private Cloud Storage buckets with RLS policies on `storage.objects`
- **Backup test:** `backup_test_logs` records quarterly restore tests
- **Recovery:** Database restore ≠ file restore — both must be tested independently

---

## 8. Known limitations & external dependencies

| Limitation | Status |
|---|---|
| Email delivery | Requires configured email provider (SPF/DKIM/DMARC) — templates ready, delivery logged in `notification_delivery_logs` |
| MFA for privileged accounts | Cloud auth supports it; enable per-user in auth config |
| Direct Postgres access | Not available — all SQL via migration/run_sql tools |
| Storage signed URLs | Generated server-side via Cloud Storage API |
| Rate limiting | Application-level (login attempts) — Cloud auth handles brute-force protection |

---

## 9. Seed data

Seed/demo rows are inserted via migrations (not runtime) so they survive
re-provisioning. The superadmin account (`yohanechepe@gmail.com`) is
provisioned via the `bootstrap-superadmin` server route on first sign-in.

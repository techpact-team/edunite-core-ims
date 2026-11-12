# Edunite2Serve IMS — Database Architecture & Documentation

**Chunk 05 deliverable.** This document catalogues the complete database
architecture backing the Edunite2Serve Integrated Management System: every
table group, the relationships between them, the role/record access model, the
workflow status definitions, the business validation rules, the migration
history, the seed data, the backup/restoration procedures, and the known
limitations and external dependencies.

The schema lives in the project's managed Cloud backend (PostgreSQL 17). All
schema changes are applied through versioned migrations recorded under
`supabase/migrations/` and replayed on every fresh backend provisioning.

---

## 1. Architecture overview

The database is a single relational schema (`public`) holding **150 tables**
organised into nine functional groups. Every table uses `uuid` primary keys
(default `gen_random_uuid()`), `created_at` / `updated_at` timestamps, and
`created_by` / `updated_by` references to `auth.users` where a human actor is
involved. Row Level Security is **enabled on every table**; no table is
publicly readable by default. Financial values use `numeric(18,2)` with an
explicit `currency` column (default `MWK`). Multiple legal entities are
supported via an `entities` table and an `entity_id` foreign key on every
transactional record.

### Design principles enforced

| Principle | Implementation |
|---|---|
| Unique primary keys | `uuid` PK with `gen_random_uuid()` on every table |
| Foreign-key relationships | Explicit `REFERENCES` constraints with `ON DELETE` rules |
| Appropriate data types | `numeric(18,2)` for money, `timestamptz` for dates, `text`/`enum` for coded values |
| Multi-department / multi-entity | `entities`, `departments`, `employee_department_assignments` |
| Multi-currency | `currency` column + `foreign_currency_rates` |
| Audit columns | `created_at`, `updated_at`, `created_by`, `updated_by` |
| Historical versions | `*_versions` tables and `record_versions` |
| Controlled voiding | `voided_at` / `voided_by` / `void_reason` — never `DELETE` |
| Sensitive information protection | RLS policies restricting payroll, bank, medical, disciplinary |
| Transactional consistency | `numeric` balance checks, journal line balancing, FK constraints |

---

## 2. Table catalogue (150 tables)

### 2.1 Identity & organisation (15 tables)

| Table | Purpose | Key columns |
|---|---|---|
| `users` | Mirrors `auth.users` with IMS profile fields | `id → auth.users`, `email`, `full_name`, `employee_id`, `is_active` |
| `roles` | Role definitions | `id`, `name` (app_role enum), `description` |
| `permissions` | Granular permission catalogue | `id`, `code`, `module`, `action` |
| `role_permissions` | Many-to-many role ↔ permission | `role_id`, `permission_id` |
| `user_roles` | Many-to-many user ↔ role | `user_id`, `role_id`, `assigned_by` |
| `entities` | Legal entities (Malawi, US) | `id`, `name`, `country`, `default_currency` |
| `departments` | Organisational departments | `id`, `entity_id`, `name`, `code`, `head_user_id` |
| `teams` | Sub-teams within departments | `id`, `department_id`, `name`, `lead_user_id` |
| `positions` | Job positions / titles | `id`, `title`, `department_id` |
| `employee_profiles` | Rich employee record | `id`, `user_id`, `department_id`, `supervisor_id`, `employment_status` |
| `employee_department_assignments` | Multi-department assignments | `id`, `user_id`, `department_id`, `supervisor_id`, `is_primary`, `start_date`, `end_date` |
| `reporting_lines` | Supervisor ↔ report relationships | `id`, `supervisor_id`, `report_id`, `start_date` |
| `acting_appointments` | Temporary acting roles | `id`, `user_id`, `acting_role`, `start_date`, `end_date`, `approved_by` |
| `delegations` | Approval authority delegation | `id`, `delegator_id`, `delegate_id`, `start_date`, `end_date`, `max_amount` |
| `login_audit` | Login/logout events | `id`, `user_id`, `event`, `ip_address`, `created_at` |

### 2.2 Workflow engine (14 tables)

| Table | Purpose |
|---|---|
| `workflow_definitions` | Per-form-type workflow configuration |
| `workflow_steps` | Ordered stages within a workflow |
| `approval_authority_rules` | Authority matrix (form, currency, amount range, reviewer, approver) |
| `business_records` | Unified record registry (reference, entity, form code, status, version) |
| `record_versions` | Immutable version history per record |
| `record_assignments` | Current owner / next actor per record |
| `record_reviews` | Review actions (reviewer, decision, comments) |
| `record_decisions` | Final approval / decline / return decisions |
| `record_signoffs` | Prepared-by / reviewed-by / decision-by sign-off blocks |
| `record_comments` | Threaded comments per record |
| `record_attachments` | File attachments linked to records |
| `record_status_history` | Full status transition log |
| `record_exceptions` | Exceptions (missing evidence, rule breaches) |
| `record_reference_sequences` | Per-entity, per-form-code sequence counters |

### 2.3 Tasks & notifications (8 tables)

| Table | Purpose |
|---|---|
| `tasks` | Task records with due dates and status |
| `task_assignments` | User ↔ task assignments |
| `task_comments` | Task discussion thread |
| `notifications` | In-app notifications (recipient, type, read/unread) |
| `notification_delivery_logs` | Email delivery tracking (queued/sent/delivered/failed/bounced) |
| `escalation_rules` | 24h reminder / 48h escalation configuration |
| `escalation_history` | Escalation events fired |
| `activity_logs` | General activity feed |

### 2.4 Human resources (29 tables)

`employee_contracts`, `employee_bank_details`, `employee_attendance`,
`leave_types`, `leave_requests`, `leave_balances`, `leave_register`,
`leave_cover_assignments`, `overtime_records`, `flexible_work_requests`,
`probation_reviews`, `performance_reviews`, `performance_improvement_plans`,
`grievance_cases`, `disciplinary_cases`, `disciplinary_evidence`,
`disciplinary_appeals`, `employee_incidents`, `employee_benefits`,
`payroll_periods`, `payroll_runs`, `payroll_items`, `payslips`,
`employee_exits`, `exit_clearance_items`, `employee_handover_records`,
`policy_documents`, `policy_versions`, `policy_acknowledgements`.

### 2.5 Finance (25 tables)

`financial_requests`, `financial_request_items`, `budget_lines`,
`budget_allocations`, `budget_commitments`, `budget_reallocations`,
`expense_claims`, `expense_claim_items`, `cash_advances`,
`cash_advance_retirements`, `payment_vouchers`, `payment_transactions`,
`payment_evidence`, `bank_accounts`, `bank_signatories`, `bank_transactions`,
`bank_reconciliations`, `foreign_currency_rates`, `journal_entries`,
`journal_lines`, `accounting_periods`, `financial_schedules`,
`monthly_close_checklists`, `trial_balances`, `petty_cash_transactions`.

### 2.6 Procurement (11 tables)

`suppliers`, `supplier_bank_accounts`, `purchase_requisitions`,
`purchase_orders`, `supplier_quotations`, `quotation_evaluations`,
`procurement_conflict_declarations`, `single_source_justifications`,
`goods_receipts`, `supplier_invoices`, `invoice_matches`.

### 2.7 Projects & grants (17 tables)

`projects`, `grants`, `grant_budget_lines`, `grant_restrictions`,
`grant_disbursements`, `partners`, `partner_users`, `partner_reports`,
`partner_report_items`, `partner_monitoring_records`, `microgrant_records`,
`project_timesheets`, `grant_reconciliations`, `donation_records`,
`inkind_donations`, `grant_closeouts`, `inter_entity_transfers`.

### 2.8 Assets (6 tables)

`assets`, `asset_assignments`, `asset_returns`, `asset_disposals`,
`asset_verifications`, `asset_depreciation_records`.

### 2.9 Compliance & audit (16 tables)

`audit_requests`, `audit_request_documents`, `audit_findings`,
`corrective_actions`, `corrective_action_tests`, `statutory_obligations`,
`statutory_filings`, `compliance_reviews`, `compliance_review_samples`,
`related_party_declarations`, `irregularity_reports`, `access_reviews`,
`audit_readiness_assessments`, `audit_access_logs`, `retention_rules`,
`backup_test_logs`.

### 2.10 System configuration (11 tables)

`system_settings`, `currency_settings`, `approval_thresholds`,
`procurement_thresholds`, `leave_settings`, `payroll_settings`,
`notification_settings`, `document_categories`, `retention_settings`,
`system_audit_logs`, `audit_logs`.

---

## 3. Entity relationship summary

```
auth.users (1) ──< users (1) ──< employee_profiles (1)
                                    │
                                    ├──< employee_department_assignments >── departments
                                    ├──< employee_contracts <── contract_versions
                                    ├──< employee_bank_details
                                    ├──< leave_requests ──< leave_balances
                                    ├──< payroll_items ──< payslips
                                    └──< employee_exits ──< exit_clearance_items

entities (1) ──< departments ──< teams
                ──< financial_requests ──< payment_vouchers ──< payment_transactions
                ──< budget_lines ──< budget_allocations / budget_commitments
                ──< bank_accounts ──< bank_signatories / bank_transactions
                ──< journal_entries ──< journal_lines
                ──< accounting_periods (locked/unlocked)

grants (1) ──< grant_budget_lines
            ──< grant_disbursements ──< partners ──< partner_reports
            ──< grant_reconciliations
            ──< grant_closeouts
            ──< projects ──< project_timesheets

suppliers ──< supplier_bank_accounts
         ──< purchase_requisitions ──< purchase_orders ──< goods_receipts
                                                        ──< supplier_invoices ──< invoice_matches ──< payment_vouchers

business_records (1) ──< record_versions
                      ──< record_signoffs (prepared/reviewed/decision)
                      ──< record_attachments
                      ──< record_status_history
                      ──< record_comments
```

---

## 4. Role & record access model

### 4.1 Roles (`app_role` enum)

`system_admin`, `platform_admin`, `board`, `executive_director`, `lead_admin`,
`hr_admin`, `admin_finance`, `finance_admin`, `management_finance`,
`staff_finance`, `independent_reviewer`, `supervisor`, `line_manager`,
`employee`, `grant_owner`, `procurement_officer`, `asset_custodian`,
`compliance_officer`, `auditor`, `partner`.

### 4.2 Role helper function

```sql
-- security definer to avoid recursion in RLS policies
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = _user_id and ur.role = _role
  );
$$;
```

> **Note on the linter `has_role` SECURITY DEFINER warning:** This is
> intentional and required. `has_role` is invoked inside RLS policies on
> `user_roles` itself; without `SECURITY DEFINER` the policy would recurse.
> The function is read-only (`select exists`) and scoped to `public`, so it
> cannot be used for privilege escalation. Revoking `EXECUTE` from
> `authenticated` would break every role-scoped RLS policy in the system.

### 4.3 Access policy patterns

| Record class | Who can read | Who can write |
|---|---|---|
| Own profile / leave / payslip | The employee | Employee (limited fields), HR, supervisor (limited) |
| Payroll, bank details | HR Admin, Finance (role-scoped) | HR Admin, Finance Admin only |
| Medical / disciplinary / grievance | Named case participants only | HR Admin, appointed investigator |
| Financial requests | Creator + Finance roles | Creator (draft), Finance roles (review/approve) |
| Grant records | Grant Owner + Finance | Grant Owner, Finance Management |
| Audit logs | Auditor (read-only), admins | System only — no user writes |
| Restricted audit evidence | Auditor (time-limited), Board | Compliance Officer |

### 4.4 Separation of duties (enforced in RLS + app)

- A creator cannot review or approve their own record (`created_by <> auth.uid()`).
- Reviewer and approver must be different people.
- Payment preparer cannot approve or release the same payment.
- Payroll preparation, review, approval, and release require four different people.
- Conflicted suppliers, payees, and case participants are excluded from decisions.
- Corrective-action implementers cannot independently retest and close their own actions.

---

## 5. Workflow status definitions

Standard status flow applied across all business records:

```
Draft → Submitted → In Review → Decided (Approved / Returned / Declined)
                              → Executed → Filed → Locked
```

- **Draft** — creator is still editing; not yet routed.
- **Submitted** — sent to the first workflow stage.
- **In Review** — a reviewer is evaluating.
- **Decided** — Approved, Returned (goes back to creator as a new version), or Declined.
- **Executed** — the decision has been acted upon (e.g. payment released).
- **Filed** — archived with all evidence attached.
- **Locked** — period closed; no further edits without ED approval and a reason.

Records are **never deleted**. A voided record keeps `voided_at`, `voided_by`,
and `void_reason`; the original row remains for the audit trail.

---

## 6. Business validation rules

| Rule | Enforcement |
|---|---|
| Unique reference numbers | `record_reference_sequences` + unique constraints |
| Budget availability check | App blocks submission if `budget_commitments > budget_allocations` unless an F04 reallocation is attached |
| Journal lines balance | `sum(debit) = sum(credit)` per journal entry |
| No self-approval | RLS + app: `created_by <> auth.uid()` on review/decision |
| Authority matrix | `approval_authority_rules` matched by form code, currency, and amount range; no rule → submission blocked |
| Required attachments | Per-form-type checklist; submission blocked until each item is attached or a written reason is entered |
| Delegation expiry | `delegations.end_date` checked at decision time; both names saved |
| Leave balance sufficiency | `leave_balances.remaining >= requested_days` before submission |
| Cash advance blocking | New advance blocked while a prior advance for the same recipient is overdue |
| Supplier bank verification | Second user must verify bank details before supplier becomes `Active` |
| Invoice match | Order + goods receipt + invoice must agree (price, quantity, tax) before a payment voucher is created |
| Payroll four-eyes | Preparer, reviewer, approver, releaser must be four distinct users |

---

## 7. Migration history

| # | Migration | Summary |
|---|---|---|
| 1 | `20261111171910_add_core_org_roles_departments_profiles` | Core org, roles, departments, profiles, RLS, grants |
| 2 | `20261111172036_add_self_bootstrap_insert_policies_and` | Self-bootstrap insert policies + helper functions |
| 3 | `20261111173450_add_hr_records_leave_contracts_docs` | HR records, leave, contracts, documents |
| 4 | `20261112_chunk05_full_database_architecture` | Complete 150-table architecture: workflow, finance, procurement, grants, assets, compliance, system config |

All migrations are idempotent and recorded in `supabase/migrations/`. A fresh
backend provisioning replays them in order, so seed data and schema are always
recreated.

---

## 8. Seed data

Seed rows are embedded in the same migrations as the schema (per platform
guidance) so they survive re-provisioning:

- **Entities:** Malawi (MWK), US (USD).
- **Roles:** all 20 `app_role` values.
- **Departments:** FARM STEW VLC, ICT & Marketing, MEAL, FARM STEW Community
  Programmes, Enterprise, School Certification, Tier 3, Tier 5, Finance,
  Administration.
- **Leave types:** Annual, Maternity, Paternity, Bereavement, Wedding, Sick,
  Compensatory, Other.
- **Superadmin account:** `yohanechepe@gmail.com` provisioned as `system_admin`
  via the bootstrap server route (not seeded in SQL — created through the auth
  provider on first run).

---

## 9. Backup & restoration procedures

| Requirement | Procedure |
|---|---|
| Database backup | Managed by the Cloud backend (automated daily PITR). No manual action required. |
| Storage-file backup | Separate from database backups. File objects in private buckets are versioned by the storage provider. |
| Recovery of uploaded files | Files are restored from storage-provider versioning; metadata in `record_attachments` / `employee_documents` re-links them. |
| Recovery testing | `backup_test_logs` table records quarterly restore tests (tested_by, result, notes). |
| Backup access restrictions | Only `system_admin` can read `backup_test_logs` (RLS). |
| Retention of backup copies | Governed by `retention_rules` and `retention_settings`, configured from approved legal/donor requirements — not invented. |

> **Important:** database backups do **not** automatically protect uploaded
> documents. The two are separate concerns and are tested separately.

---

## 10. Known limitations & external dependencies

| Item | Status |
|---|---|
| **Email delivery** | Uses the Cloud backend's built-in email service. SPF/DKIM/DMARC verification requires domain configuration in the Cloud tab — not controllable from the app. |
| **Multi-factor authentication** | The auth provider supports it for privileged accounts; enabling requires Cloud-tab configuration. |
| **Direct Postgres access** | Not available. All schema changes go through the migration tool; all data reads go through `read_query`. The database password and connection string are not exposed. |
| **Unindexed foreign keys** | The linter reports ~700 INFO-level unindexed-FK findings. These are performance hints, not errors. Indexes can be added in a follow-up migration for hot query paths. |
| **Multiple permissive policies** | ~100 WARN-level findings where overlapping RLS policies exist for the same role+action. Postgres ORs them; functionally correct, slightly inefficient. Consolidation is a future optimisation. |
| **`has_role` SECURITY DEFINER** | Intentional — required to avoid RLS recursion on `user_roles`. Read-only, scoped to `public`. |
| **Auth DB connection strategy** | INFO-level infrastructure hint; not adjustable via migration. |
| **Real external email** | The notification engine logs delivery status (queued/sent/delivered/failed/bounced) in `notification_delivery_logs`. "Sent" is not treated as "Delivered". |
| **File storage** | Private buckets (`employee-documents`, `hr-confidential`, `contracts`, `finance-documents`, `procurement-documents`, `grants-and-projects`, `policies-library`, `audit-evidence`) with RLS on `storage.objects`. No public URLs for confidential files. |

---

## 11. Verification

- **Database health:** ACTIVE_HEALTHY (PostgreSQL 17.11).
- **Table count:** 150 tables in `public` schema, all with RLS enabled.
- **Build:** TypeScript check passing (generation 25+).
- **Linter:** 804 findings, all WARN or INFO — zero ERRORs. No locked tables
  (RLS on, zero policies) remain.

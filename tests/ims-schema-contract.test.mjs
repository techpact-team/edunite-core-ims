import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(path, "utf8");

test("Finance migration retains all CFO, Executive and invoice states used by the UI", () => {
  const sql = read("supabase/migrations/20261211195000_finance_cross_dept_integrity.sql");
  const components = [
    read("src/lib/components/finance-lead/FinanceRequisitions.tsx"),
    read("src/lib/components/finance-lead/FinanceInvoices.tsx"),
    read("src/lib/components/exec-lead/ExecutiveFinanceRequisitions.tsx"),
    read("src/lib/components/vlc-lead/VlcFinanceRequests.tsx"),
  ].join("\n");
  const statuses = [
    "Submitted", "Resubmitted", "Under CFO Review", "Returned for Correction",
    "Forwarded to Executive Director", "Approved by Executive Director",
    "Rejected by Executive Director", "Returned by Executive Director",
    "Invoice Requested", "Invoice Submitted", "Invoice Received",
  ];
  for (const status of statuses) {
    assert.ok(sql.includes("'" + status + "'"), "Missing SQL status: " + status);
    assert.ok(components.includes('"' + status + '"'), "Missing UI status: " + status);
  }
});

test("cross-department read policy no longer treats global work.read as authorization", () => {
  const sql = read("supabase/migrations/20261211195000_finance_cross_dept_integrity.sql");
  assert.match(sql, /DROP POLICY IF EXISTS "Staff read own cross-dept requests"/);
  assert.match(sql, /CREATE POLICY ims_cross_dept_scoped_read/);
  assert.ok(!sql.includes("emis_has_permission('work.read')"));
});

test("submission notification service requires persisted source records", () => {
  const file = read("src/lib/staff-submission-notifications.functions.ts");
  assert.match(file, /A persisted submission record is required/);
  for (const table of [
    "emis_attendance_records", "emis_leave_requests",
    "emis_hr_requests", "emis_operational_reports",
  ]) assert.ok(file.includes(table), "Missing source: " + table);
  assert.match(file, /emis_hr_recent_form_submission/);
});

test("workflow and Finance status updates have dedicated database audit triggers", () => {
  const workflow = read("supabase/migrations/20261211191000_ims_workflow_authority_and_audit.sql");
  const finance = read("supabase/migrations/20261211195000_finance_cross_dept_integrity.sql");
  assert.match(workflow, /CREATE TRIGGER ims_workflow_audit_update_trg/);
  assert.match(finance, /CREATE TRIGGER ims_finance_request_audit_trg/);
  assert.match(finance, /CREATE TRIGGER ims_finance_request_guard_trg/);
});

test("procurement finalization requires authoritative Finance budget and payment links", () => {
  const sql = read("supabase/migrations/20261211196000_procurement_finance_links.sql");
  const screen = read("src/lib/components/operations/OpsProcurement.tsx");
  assert.match(sql, /public\.ops_approved_budget_choices/);
  assert.match(sql, /public\.finance_eligible_procurements/);
  assert.match(sql, /p\.procurement_request_id IS DISTINCT FROM NEW\.id/);
  assert.match(sql, /p\.status <> 'confirmed'/);
  assert.ok(screen.includes('payload["budget_id"] = v.budget_id'));
  assert.ok(screen.includes('payload["payment_id"] = v.payment_id'));
});

test("procurement roles cannot grant access to confidential Operations management", () => {
  const sql = read("supabase/migrations/20261211190000_ims_authorization_hardening.sql");
  const block = sql.split("CREATE OR REPLACE FUNCTION public.ops_is_manager()")[1]
    ?.split("CREATE OR REPLACE FUNCTION public.ops_can_manage_procurement()")[0];
  assert.ok(block, "Manager and procurement functions must be independently defined.");
  assert.ok(!block.includes("'procurement_officer'"), "Procurement is not a blanket Operations management role.");
});

test("validated department notifications attempt both in-app and email delivery", () => {
  const fn = read("src/lib/staff-submission-notifications.functions.ts");
  assert.match(fn, /const dualChannel = new Set/);
  assert.match(fn, /targetIds\.add\(context\.staff\.staffId\)/);
  assert.match(fn, /await notifyStaffMember\(/);
  assert.match(fn, /emis_notification_delivery_attempts/);
});


test("deadline reminders have a unique ledger and authenticated scheduler", () => {
  const sql = read("supabase/migrations/20261211197000_scheduled_reminder_attempts.sql");
  const route = read("src/routes/api/ims-reminders.ts");
  const workflow = read(".github/workflows/ims-reminders.yml");
  assert.match(sql, /UNIQUE\(source_type,source_id,recipient_staff_id,reminder_date,reminder_kind\)/);
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(route, /IMS_REMINDER_SECRET/);
  assert.match(route, /timingSafeEqual/);
  assert.match(route, /claimError\.code === "23505"/);
  assert.match(route, /emis_reporting_relationships/);
  assert.match(route, /notifyStaffMember/);
  assert.match(workflow, /0 4 \* \* \*/);
  assert.match(workflow, /secrets\.IMS_REMINDER_SECRET/);
});

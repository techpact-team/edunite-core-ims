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

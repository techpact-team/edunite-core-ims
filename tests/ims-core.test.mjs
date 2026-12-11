import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveDashboardForStaff } from "../src/lib/dashboard-resolver.server.ts";
import {
  nextStatuses,
  classifyInbox,
  isOverdue,
} from "../src/lib/components/unified-workflow/unifiedWorkflowTypes.ts";

test("the unified workflow requires review before approval and verification before closure", () => {
  assert.deepEqual(nextStatuses("Submitted"), [
    "Under Review", "Returned for Correction", "Rejected",
  ]);
  assert.deepEqual(nextStatuses("Completed"), ["Verified"]);
  assert.deepEqual(nextStatuses("Verified"), ["Closed"]);
  assert.deepEqual(nextStatuses("Closed"), []);
});

test("overdue actions exclude completed work", () => {
  const yesterday = new Date(Date.now() - 86_400_000).toISOString();
  assert.equal(isOverdue(yesterday, null), true);
  assert.equal(isOverdue(yesterday, new Date().toISOString()), false);
  assert.equal(isOverdue(null, null), false);
});

test("department inbox does not include unrelated departmental requests", () => {
  const request = (id, origin, received, status) => ({
    id, reference:id, original_reference:null, parent_request_id:null,
    originating_department_code:origin, receiving_department_code:received,
    requesting_employee:null, request_category:"General", assigned_reviewer:null,
    responsible_officer:null, priority:"Normal", title:"Fixture",
    description:"", status, due_date:null, required_completion_date:null,
    rejection_reason:null, created_at:"", updated_at:"", completed_at:null,
    created_by_staff_id:null, supporting_docs:[], comments:[],
  });
  const requests = [
    request("R1", "VLC", "FINANCE", "Submitted"),
    request("R2", "MEAL", "HR", "Submitted"),
    request("R3", "VLC", "EXEC", "Completed"),
  ];
  const result = classifyInbox(requests, [], "VLC");
  assert.deepEqual(result.pendingReviews.map((r) => r.id), ["R1"]);
  assert.deepEqual(result.awaitingVerification.map((r) => r.id), ["R3"]);
  assert.deepEqual(result.pendingApprovals, []);
});

test("position hints never confuse Executive Assistants with the Executive Director", () => {
  assert.equal(resolveDashboardForStaff({ position: "FARM STEW Executive Assistant" }).dashboardKey, "personal_assistant");
  assert.equal(resolveDashboardForStaff({ position: "Executive Director" }).dashboardKey, "executive-dashboard");
  assert.equal(resolveDashboardForStaff({ position: "National Coordinator" }).dashboardKey, "national_coordinator");
  assert.equal(resolveDashboardForStaff({ position: "Regional Field Trainer" }).dashboardKey, "regional_field_trainer");
});

test("department membership alone does not assign a privileged dashboard", () => {
  assert.equal(resolveDashboardForStaff({ position: "Receptionist", departmentCode: "FIN" }).dashboardKey, "staff-dashboard");
  assert.equal(resolveDashboardForStaff({ position: "Program Assistant", departmentCode: "ADM" }).dashboardKey, "staff-dashboard");
});

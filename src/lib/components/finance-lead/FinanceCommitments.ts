/**
 * Pending commitments for budgets.
 *
 * A requisition forwarded to / approved by the Executive Director is a pending
 * commitment until it has been recorded as expenditure (linked_requisition_id)
 * or paid. Requisitions are attributed to a budget by department; organisation-
 * wide budgets (no department) receive commitments from all departments.
 */
import type { BudgetRow, ExpenditureRow } from "./FinanceExpansionShared";
import type { FinanceRequisition } from "./FinanceShared";

const PENDING_REQUISITION_STATUSES = [
  "Forwarded to Executive Director",
  "Approved by Executive Director",
];

export function pendingRequisitionsFor(
  budget: BudgetRow,
  requisitions: FinanceRequisition[],
  expenditures: ExpenditureRow[],
): number {
  const recordedIds = new Set(
    expenditures
      .map((e) => e.linked_requisition_id)
      .filter((id): id is string => typeof id === "string" && id.length > 0),
  );
  return requisitions
    .filter((r) => PENDING_REQUISITION_STATUSES.includes(r.status))
    .filter((r) => (r.currency || "MWK") === budget.currency)
    .filter((r) => !recordedIds.has(r.id))
    .filter(
      (r) => !budget.department_code || r.originating_department_code === budget.department_code,
    )
    .reduce((sum, r) => sum + (r.amount ?? 0), 0);
}

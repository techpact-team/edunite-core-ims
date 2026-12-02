/**
 * Finance workflow actions — engine-backed (Chunk 08)
 * ===========================================================================
 * Extracted from ims-context.tsx so the central workflow engine can gate
 * financial submission (authority matrix + evidence) and decisions
 * (separation of duties) without expanding the large context file.
 *
 * These are pure state-transform helpers: they take the current state slice
 * and return a patch the caller applies via setState.
 * ===========================================================================
 */
import type { FinancialRequest, UserAccount } from "../ims-types";
import type { IMSState } from "../ims-store";
import { createAuditLog } from "./profile-actions";
import { guardSubmission, guardDecision } from "../workflow/engine-integration";
import { toast } from "sonner";

export interface SubmitFinancialRequestInput {
  formCode: string;
  formName: string;
  amount: number;
  currency: "USD" | "KES" | "EUR" | "GBP" | "MWK";
  payee: string;
  purpose: string;
  budgetLine: string;
  projectOrGrantId?: string;
}

export function buildFinancialSubmission(
  state: IMSState,
  currentUser: UserAccount,
  data: SubmitFinancialRequestInput,
): { patch: Partial<IMSState>; ref: string } | null {
  // Central workflow engine — authority matrix + evidence gate (Chunk 08)
  const guard = guardSubmission({
    formCode: data.formCode,
    entityId: "E2S-MW",
    currency: data.currency,
    amount: data.amount,
    attachments: [],
  });
  if (!guard.ok) {
    toast.error(guard.error ?? "Submission blocked by the workflow engine.");
    return null;
  }

  const ref = `E2S-FIN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const newReq: FinancialRequest = {
    id: `fin-req-${Date.now()}`,
    formCode: data.formCode,
    formName: data.formName,
    reference: ref,
    requesterId: currentUser.employeeId,
    requesterName: currentUser.name,
    departmentId: currentUser.departmentId,
    ...(data.projectOrGrantId ? { projectOrGrantId: data.projectOrGrantId } : {}),
    amount: data.amount,
    currency: data.currency,
    payee: data.payee,
    purpose: data.purpose,
    budgetLine: data.budgetLine,
    status: "Submitted to Staff Finance",
    supportingDocsCount: 2,
    createdAt: new Date().toISOString().replace("T", " ").substring(0, 10),
    approvalHistory: [
      {
        stepName: "Request Submission",
        actorName: currentUser.name,
        role: currentUser.role,
        action: "Submitted",
        date: new Date().toISOString().replace("T", " ").substring(0, 16),
        comments: `Requisition initiated for ${data.currency} ${data.amount.toLocaleString()}`,
      },
    ],
  };

  const audit = createAuditLog(
    currentUser,
    "FINANCIAL_REQUISITION_SUBMITTED",
    "FINANCE_DISBURSEMENT",
    ref,
    `Requested ${data.currency} ${data.amount} for ${data.payee} on budget line ${data.budgetLine}`,
  );

  return {
    ref,
    patch: {
      financialRequests: [newReq, ...state.financialRequests],
      auditLogs: [audit, ...state.auditLogs],
    },
  };
}

export function buildFinancialAdvance(
  state: IMSState,
  currentUser: UserAccount,
  requestId: string,
  action:
    | "Staff Recommended"
    | "Admin Recommended"
    | "Management Recommended"
    | "ED Approved"
    | "Rejected"
    | "Returned",
  comments: string,
): Partial<IMSState> | null {
  const req = state.financialRequests.find((f: FinancialRequest) => f.id === requestId);
  if (!req) return null;

  // Central workflow engine — separation-of-duties gate (Chunk 08)
  const sod = guardDecision({
    actor: currentUser,
    creatorId: req.requesterId,
    payeeName: req.payee,
  });
  if (!sod.ok) {
    toast.error(sod.error ?? "Action blocked by separation of duties.");
    return null;
  }

  let newStatus = req.status;
  if (action === "Staff Recommended") newStatus = "Admin Finance Review";
  else if (action === "Admin Recommended" || action === "Management Recommended")
    newStatus = "Awaiting Executive Director Approval";
  else if (action === "ED Approved") {
    if (
      currentUser.role !== "executive_director" &&
      (currentUser.role as string) !== "executive_lead"
    ) {
      toast.error(
        "Authority Matrix Violation: Final financial approval is restricted to the Executive Lead!",
      );
      return null;
    }
    newStatus = "Approved by Executive Director";
  } else if (action === "Rejected") newStatus = "Rejected";
  else if (action === "Returned") newStatus = "Returned for Correction";

  const historyEntry = {
    stepName: `${currentUser.role.toUpperCase()} Action`,
    actorName: currentUser.name,
    role: currentUser.role,
    action: action === "ED Approved" ? ("Approved" as const) : ("Recommended" as const),
    date: new Date().toISOString().replace("T", " ").substring(0, 16),
    comments,
  };

  const updated = state.financialRequests.map((f: FinancialRequest) =>
    f.id === requestId
      ? {
          ...f,
          status: newStatus,
          approvalHistory: [...f.approvalHistory, historyEntry],
        }
      : f,
  );

  const audit = createAuditLog(
    currentUser,
    `FINANCE_${action.toUpperCase().replace(/\s+/g, "_")}`,
    "FINANCE_DISBURSEMENT",
    req.reference,
    `Action ${action} by ${currentUser.name} (${currentUser.role}). Comments: ${comments}`,
  );

  return {
    financialRequests: updated,
    auditLogs: [audit, ...state.auditLogs],
  };
}

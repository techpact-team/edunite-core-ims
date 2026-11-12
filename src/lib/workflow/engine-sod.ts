/**
 * Workflow Engine — Separation of Duties (Chunk 06)
 * ===========================================================================
 * Pure checks enforcing the SoD rules from chunk 06. Each returns
 * { ok, reason? } so callers can surface a precise block message.
 * ===========================================================================
 */

import type { WorkflowRecord, WorkflowActionContext } from "./engine-types";

export interface SoDCheckResult {
  ok: boolean;
  reason?: string;
}

export function checkCreatorNotActor(
  record: WorkflowRecord,
  ctx: WorkflowActionContext,
): SoDCheckResult {
  if (record.creatorUserId === ctx.actorUserId) {
    return {
      ok: false,
      reason: "Separation of duties: you cannot review or approve a record you created.",
    };
  }
  return { ok: true };
}

export function checkReviewerDiffersFromApprover(
  record: WorkflowRecord,
  ctx: WorkflowActionContext,
): SoDCheckResult {
  if (record.signOff.reviewedBy?.userId === ctx.actorUserId) {
    return {
      ok: false,
      reason: "Separation of duties: the reviewer and the approver must be different people.",
    };
  }
  return { ok: true };
}

export function checkPreparerNotApprover(
  record: WorkflowRecord,
  ctx: WorkflowActionContext,
): SoDCheckResult {
  if (record.signOff.preparedBy?.userId === ctx.actorUserId) {
    return {
      ok: false,
      reason:
        "Separation of duties: the person who prepared this record cannot approve or release it.",
    };
  }
  return { ok: true };
}

export function checkActorNotPayee(
  record: WorkflowRecord,
  ctx: WorkflowActionContext,
): SoDCheckResult {
  if (
    record.payeeName &&
    record.payeeName.trim().toLowerCase() === ctx.actorName.trim().toLowerCase()
  ) {
    return {
      ok: false,
      reason:
        "Conflict of interest: you are named as the payee on this record and may not act on it.",
    };
  }
  if (record.supplierContactUserId && record.supplierContactUserId === ctx.actorUserId) {
    return {
      ok: false,
      reason:
        "Conflict of interest: you are the supplier contact for this record and may not act on it.",
    };
  }
  return { ok: true };
}

export function checkPayrollFourEyes(
  record: WorkflowRecord,
  ctx: WorkflowActionContext,
  stage: "review" | "approve" | "release",
): SoDCheckResult {
  const preparedBy = record.signOff.preparedBy?.userId;
  const reviewedBy = record.signOff.reviewedBy?.userId;
  const decidedBy = record.signOff.decidedBy?.userId;
  const actor = ctx.actorUserId;
  if (stage === "review" && actor === preparedBy) {
    return {
      ok: false,
      reason: "Payroll separation of duties: reviewer must differ from preparer.",
    };
  }
  if (stage === "approve" && (actor === preparedBy || actor === reviewedBy)) {
    return {
      ok: false,
      reason: "Payroll separation of duties: approver must differ from preparer and reviewer.",
    };
  }
  if (
    stage === "release" &&
    (actor === preparedBy || actor === reviewedBy || actor === decidedBy)
  ) {
    return {
      ok: false,
      reason:
        "Payroll separation of duties: releaser must differ from preparer, reviewer, and approver.",
    };
  }
  return { ok: true };
}

export function checkImplementerNotCloser(
  implementerUserId: string,
  ctx: WorkflowActionContext,
): SoDCheckResult {
  if (implementerUserId === ctx.actorUserId) {
    return {
      ok: false,
      reason:
        "Separation of duties: the implementer of a corrective action cannot independently retest and close it.",
    };
  }
  return { ok: true };
}

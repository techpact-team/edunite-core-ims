/**
 * Workflow Engine — Lifecycle Transitions (Chunk 06)
 * ===========================================================================
 * The state-machine actions: submit, review, decide, execute, file, lock,
 * void, return-as-new-version. Each validates status + SoD + authority +
 * evidence, then returns a {@link WorkflowActionResult} the caller applies to
 * state. Pure — no React, no side effects.
 * ===========================================================================
 */

import type { StandardWorkflowStatus } from "../types/master-workflow";
import type {
  WorkflowRecord,
  WorkflowActionContext,
  WorkflowActionResult,
  DecisionStatus,
} from "./engine-types";
import { matchAuthorityRule, resolveDelegation, validateEvidence } from "./engine-authority";
import {
  checkActorNotPayee,
  checkCreatorNotActor,
  checkPreparerNotApprover,
  checkReviewerDiffersFromApprover,
} from "./engine-sod";
import type {
  ApprovalAuthorityRule,
  RequiredEvidenceChecklist,
  DelegationRecord,
} from "../types/master-workflow";

export function submitRecord(params: {
  record: WorkflowRecord;
  ctx: WorkflowActionContext;
  rules: ApprovalAuthorityRule[];
  checklists: RequiredEvidenceChecklist[];
}): WorkflowActionResult {
  const { record, ctx, rules, checklists } = params;
  if (record.status !== "Draft") {
    return { ok: false, error: `Only Draft records can be submitted (current: ${record.status}).` };
  }
  const rule = matchAuthorityRule({
    rules,
    entityId: record.entityId ?? "E2S-MW",
    formCode: record.formCode,
    currency: record.currency,
    amount: record.amount,
  });
  if (!rule) return { ok: false, error: "No approval rule configured" };

  const evidence = validateEvidence({
    checklists,
    formCode: record.formCode,
    attachments: record.attachments,
    ...(record.missingEvidenceReason
      ? { missingEvidenceReason: record.missingEvidenceReason }
      : {}),
  });
  if (!evidence.satisfied) {
    return {
      ok: false,
      error: `Missing required evidence: ${evidence.missing.map((m) => m.label).join(", ")}. Attach the document or record a written justification.`,
    };
  }
  const newStatus: StandardWorkflowStatus = "Submitted";
  return {
    ok: true,
    newStatus,
    signOffPatch: {
      preparedBy: {
        name: ctx.actorName,
        role: ctx.actorRole,
        userId: ctx.actorUserId,
        signedAt: ctx.now,
      },
    },
    audit: {
      actorUserId: ctx.actorUserId,
      actorName: ctx.actorName,
      actorRole: ctx.actorRole,
      action: "SUBMIT",
      recordReference: record.reference,
      formCode: record.formCode,
      previousStatus: record.status,
      newStatus,
      timestamp: ctx.now,
    },
  };
}

export function reviewRecord(params: {
  record: WorkflowRecord;
  ctx: WorkflowActionContext;
  comments: string;
}): WorkflowActionResult {
  const { record, ctx, comments } = params;
  if (record.status !== "Submitted") {
    return {
      ok: false,
      error: `Only Submitted records can be reviewed (current: ${record.status}).`,
    };
  }
  const sod = checkCreatorNotActor(record, ctx);
  if (!sod.ok) return { ok: false, error: sod.reason ?? "Action blocked." };
  const newStatus: StandardWorkflowStatus = "In Review";
  return {
    ok: true,
    newStatus,
    signOffPatch: {
      reviewedBy: {
        name: ctx.actorName,
        role: ctx.actorRole,
        userId: ctx.actorUserId,
        signedAt: ctx.now,
        comments,
      },
    },
    audit: {
      actorUserId: ctx.actorUserId,
      actorName: ctx.actorName,
      actorRole: ctx.actorRole,
      action: "REVIEW",
      recordReference: record.reference,
      formCode: record.formCode,
      previousStatus: record.status,
      newStatus,
      comments,
      timestamp: ctx.now,
    },
  };
}

export function decideRecord(params: {
  record: WorkflowRecord;
  ctx: WorkflowActionContext;
  decision: DecisionStatus;
  comments: string;
  rules: ApprovalAuthorityRule[];
  delegations: DelegationRecord[];
}): WorkflowActionResult {
  const { record, ctx, decision, comments, rules, delegations } = params;
  if (record.status !== "In Review") {
    return {
      ok: false,
      error: `Only records In Review can be decided (current: ${record.status}).`,
    };
  }
  for (const c of [
    checkCreatorNotActor(record, ctx),
    checkReviewerDiffersFromApprover(record, ctx),
    checkPreparerNotApprover(record, ctx),
    checkActorNotPayee(record, ctx),
  ]) {
    if (!c.ok) return { ok: false, error: c.reason ?? "Action blocked." };
  }
  const rule = matchAuthorityRule({
    rules,
    entityId: record.entityId ?? "E2S-MW",
    formCode: record.formCode,
    currency: record.currency,
    amount: record.amount,
  });
  if (!rule) return { ok: false, error: "No approval rule configured" };
  const approverRoleMatches =
    ctx.actorRole === rule.approverRole || ctx.actorRole === rule.secondApproverRole;
  const delegation = resolveDelegation({
    delegations,
    approverRole: rule.approverRole,
    amount: record.amount,
    currency: record.currency,
    now: ctx.now,
  });
  if (!approverRoleMatches && !delegation) {
    return {
      ok: false,
      error: `Authority matrix: your role (${ctx.actorRole}) is not the configured approver (${rule.approverRole}) for this record.`,
    };
  }
  const newStatus: StandardWorkflowStatus =
    decision === "Approved" ? "Approved" : decision === "Returned" ? "Returned" : "Declined";
  return {
    ok: true,
    newStatus,
    signOffPatch: {
      decidedBy: {
        name: ctx.actorName,
        role: ctx.actorRole,
        userId: ctx.actorUserId,
        decision,
        signedAt: ctx.now,
        comments,
      },
    },
    audit: {
      actorUserId: ctx.actorUserId,
      actorName: ctx.actorName,
      actorRole: ctx.actorRole,
      action: `DECIDE_${decision.toUpperCase()}`,
      recordReference: record.reference,
      formCode: record.formCode,
      previousStatus: record.status,
      newStatus,
      comments,
      timestamp: ctx.now,
    },
  };
}

export function executeRecord(params: {
  record: WorkflowRecord;
  ctx: WorkflowActionContext;
  evidenceRef?: string;
}): WorkflowActionResult {
  const { record, ctx, evidenceRef } = params;
  if (record.status !== "Approved") {
    return {
      ok: false,
      error: `Only Approved records can be executed (current: ${record.status}).`,
    };
  }
  const sod = checkPreparerNotApprover(record, ctx);
  if (!sod.ok) return { ok: false, error: sod.reason ?? "Action blocked." };
  const newStatus: StandardWorkflowStatus = "Executed";
  return {
    ok: true,
    newStatus,
    signOffPatch: {
      executedBy: {
        name: ctx.actorName,
        role: ctx.actorRole,
        userId: ctx.actorUserId,
        signedAt: ctx.now,
        ...(evidenceRef ? { evidenceRef } : {}),
      },
    },
    audit: {
      actorUserId: ctx.actorUserId,
      actorName: ctx.actorName,
      actorRole: ctx.actorRole,
      action: "EXECUTE",
      recordReference: record.reference,
      formCode: record.formCode,
      previousStatus: record.status,
      newStatus,
      ...(evidenceRef ? { comments: `Evidence ref: ${evidenceRef}` } : {}),
      timestamp: ctx.now,
    },
  };
}

export function fileRecord(params: {
  record: WorkflowRecord;
  ctx: WorkflowActionContext;
}): WorkflowActionResult {
  const { record, ctx } = params;
  if (record.status !== "Executed") {
    return { ok: false, error: `Only Executed records can be filed (current: ${record.status}).` };
  }
  const newStatus: StandardWorkflowStatus = "Filed";
  return {
    ok: true,
    newStatus,
    audit: {
      actorUserId: ctx.actorUserId,
      actorName: ctx.actorName,
      actorRole: ctx.actorRole,
      action: "FILE",
      recordReference: record.reference,
      formCode: record.formCode,
      previousStatus: record.status,
      newStatus,
      timestamp: ctx.now,
    },
  };
}

export function lockRecord(params: {
  record: WorkflowRecord;
  ctx: WorkflowActionContext;
  reason: string;
}): WorkflowActionResult {
  const { record, ctx, reason } = params;
  if (record.status !== "Filed") {
    return { ok: false, error: `Only Filed records can be locked (current: ${record.status}).` };
  }
  const newStatus: StandardWorkflowStatus = "Locked";
  return {
    ok: true,
    newStatus,
    audit: {
      actorUserId: ctx.actorUserId,
      actorName: ctx.actorName,
      actorRole: ctx.actorRole,
      action: "LOCK",
      recordReference: record.reference,
      formCode: record.formCode,
      previousStatus: record.status,
      newStatus,
      comments: reason,
      timestamp: ctx.now,
    },
  };
}

export function voidRecord(params: {
  record: WorkflowRecord;
  ctx: WorkflowActionContext;
  reason: string;
}): WorkflowActionResult {
  const { record, ctx, reason } = params;
  if (record.status === "Locked" || record.status === "Voided") {
    return { ok: false, error: `Record is already terminal (${record.status}).` };
  }
  if (!reason.trim()) return { ok: false, error: "A void reason is required." };
  const newStatus: StandardWorkflowStatus = "Voided";
  return {
    ok: true,
    newStatus,
    audit: {
      actorUserId: ctx.actorUserId,
      actorName: ctx.actorName,
      actorRole: ctx.actorRole,
      action: "VOID",
      recordReference: record.reference,
      formCode: record.formCode,
      previousStatus: record.status,
      newStatus,
      comments: reason,
      timestamp: ctx.now,
    },
  };
}

export function returnAsNewVersion(params: {
  record: WorkflowRecord;
  ctx: WorkflowActionContext;
  reason: string;
}): WorkflowActionResult {
  const { record, ctx, reason } = params;
  if (record.status !== "Returned") {
    return {
      ok: false,
      error: `Only Returned records reopen as a new version (current: ${record.status}).`,
    };
  }
  return {
    ok: true,
    newStatus: "Draft",
    audit: {
      actorUserId: ctx.actorUserId,
      actorName: ctx.actorName,
      actorRole: ctx.actorRole,
      action: "RETURN_NEW_VERSION",
      recordReference: record.reference,
      formCode: record.formCode,
      previousStatus: record.status,
      newStatus: "Draft",
      comments: reason,
      timestamp: ctx.now,
    },
  };
}

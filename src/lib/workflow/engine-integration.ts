/**
 * Workflow Engine — live integration bridge (Chunk 08)
 * ===========================================================================
 * Connects the pure Chunk-06 workflow engine (authority matrix, evidence
 * validation, separation-of-duties) to the live IMS action layer so that
 * record submission is actually gated by configured approval rules and
 * required evidence, and so transitions are logged.
 *
 * This module is intentionally tiny and side-effect free: it returns a set of
 * guard functions the context layer calls before mutating state. Keeping the
 * integration here avoids expanding the already-large ims-context file.
 * ===========================================================================
 */
import { matchAuthorityRule, validateEvidence } from "./engine-authority";
import {
  checkActorNotPayee,
  checkCreatorNotActor,
  checkPreparerNotApprover,
  checkReviewerDiffersFromApprover,
} from "./engine-sod";
import { INITIAL_APPROVAL_RULES, INITIAL_EVIDENCE_CHECKLISTS } from "../data/approval-authority";
import type { UserAccount } from "../ims-types";
import type { ApprovalAuthorityRule, RequiredEvidenceChecklist } from "../types/master-workflow";

export interface SubmissionGuardInput {
  formCode: string;
  entityId: string;
  currency: string;
  amount: number;
  attachments: { id: string; name: string }[];
  missingEvidenceReason?: string;
  payeeName?: string;
}

export interface SubmissionGuardResult {
  ok: boolean;
  error?: string;
  matchedRule?: ApprovalAuthorityRule;
}

/**
 * Pre-submission guard for any business record. Enforces:
 *  - "No approval rule configured" when no authority rule matches.
 *  - Required-evidence checklist satisfaction (or a written exception).
 * Returns the matched rule so the caller can route to the correct reviewer.
 */
export function guardSubmission(
  input: SubmissionGuardInput,
  rules: ApprovalAuthorityRule[] = INITIAL_APPROVAL_RULES,
  checklists: RequiredEvidenceChecklist[] = INITIAL_EVIDENCE_CHECKLISTS,
): SubmissionGuardResult {
  const rule = matchAuthorityRule({
    rules,
    entityId: input.entityId as never,
    formCode: input.formCode,
    currency: input.currency,
    amount: input.amount,
  });
  if (!rule) {
    return {
      ok: false,
      error:
        "No approval rule configured for this form type, currency and amount. Ask an administrator to configure an authority rule before submitting.",
    };
  }

  const evidence = validateEvidence({
    checklists,
    formCode: input.formCode,
    attachments: input.attachments,
    ...(input.missingEvidenceReason ? { missingEvidenceReason: input.missingEvidenceReason } : {}),
  });
  if (!evidence.satisfied) {
    return {
      ok: false,
      error: `Missing required evidence: ${evidence.missing
        .map((m) => m.label)
        .join(", ")}. Attach the document or record a written justification.`,
    };
  }

  return { ok: true, matchedRule: rule };
}

/**
 * Separation-of-duties guard for a decision (review / approve) action.
 * Runs the four standard SoD checks against the acting user and returns the
 * first failure. A null result means the action is permitted.
 */
export function guardDecision(params: {
  actor: UserAccount;
  creatorId: string;
  reviewedByUserId?: string;
  preparedByUserId?: string;
  payeeName?: string;
}): { ok: boolean; error?: string } {
  const actor = {
    actorUserId: params.actor.employeeId,
    actorName: params.actor.name,
    actorRole: params.actor.role,
    now: new Date().toISOString(),
  };
  const recordStub = {
    creatorUserId: params.creatorId,
    signOff: {
      reviewedBy: params.reviewedByUserId ? { userId: params.reviewedByUserId } : undefined,
      preparedBy: params.preparedByUserId ? { userId: params.preparedByUserId } : undefined,
    },
    ...(params.payeeName ? { payeeName: params.payeeName } : {}),
  } as never;

  const checks = [
    checkCreatorNotActor(recordStub, actor),
    checkReviewerDiffersFromApprover(recordStub, actor),
    checkPreparerNotApprover(recordStub, actor),
    checkActorNotPayee(recordStub, actor),
  ];
  for (const c of checks) {
    if (!c.ok) return { ok: false, error: c.reason ?? "Action blocked by separation of duties." };
  }
  return { ok: true };
}

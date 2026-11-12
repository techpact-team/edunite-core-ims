/**
 * Workflow Engine — Types & Lifecycle (Chunk 06)
 * ===========================================================================
 * Pure types and the canonical record-lifecycle state machine. No React, no
 * side effects. Consumed by the authority/evidence/SoD modules and the IMS
 * context layer.
 * ===========================================================================
 */

import type { StandardWorkflowStatus, SignOffBlock, LegalEntityId } from "../types/master-workflow";

export type DecisionStatus = "Approved" | "Returned" | "Declined";

/** Canonical lifecycle order. A record moves forward, or back to Draft on
 *  return. Locked and Voided are terminal. */
export const LIFECYCLE: StandardWorkflowStatus[] = [
  "Draft",
  "Submitted",
  "In Review",
  "Approved",
  "Returned",
  "Declined",
  "Executed",
  "Filed",
  "Locked",
  "Voided",
];

const FORWARD: Partial<Record<StandardWorkflowStatus, StandardWorkflowStatus>> = {
  Draft: "Submitted",
  Submitted: "In Review",
  "In Review": "Approved",
  Approved: "Executed",
  Executed: "Filed",
  Filed: "Locked",
};

/** Minimal projection of any business record the engine reasons about. */
export interface WorkflowRecord {
  id: string;
  reference: string;
  entityId?: LegalEntityId;
  formCode: string;
  currency: string;
  amount: number;
  creatorUserId: string;
  creatorName: string;
  status: StandardWorkflowStatus;
  version: number;
  signOff: SignOffBlock;
  attachments: { id: string; name: string }[];
  payeeName?: string;
  supplierContactUserId?: string;
  missingEvidenceReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowActionContext {
  actorUserId: string;
  actorName: string;
  actorRole: string;
  now: string;
}

export interface WorkflowActionResult {
  ok: boolean;
  newStatus?: StandardWorkflowStatus;
  error?: string;
  signOffPatch?: Partial<SignOffBlock>;
  audit?: WorkflowAuditEntry;
}

export interface WorkflowAuditEntry {
  actorUserId: string;
  actorName: string;
  actorRole: string;
  action: string;
  recordReference: string;
  formCode: string;
  previousStatus: StandardWorkflowStatus;
  newStatus: StandardWorkflowStatus;
  comments?: string;
  timestamp: string;
}

/** Is the record in a terminal state (no further transitions)? */
export function isTerminal(status: StandardWorkflowStatus): boolean {
  return status === "Locked" || status === "Voided";
}

export function canTransition(from: StandardWorkflowStatus, to: StandardWorkflowStatus): boolean {
  if (isTerminal(from)) return false;
  if (from === to) return false;
  if (to === "Voided") return true;
  if (to === "Returned") return from === "In Review";
  if (to === "Draft") return from === "Returned";
  return FORWARD[from] === to;
}

export function nextStatus(status: StandardWorkflowStatus): StandardWorkflowStatus | null {
  if (isTerminal(status)) return null;
  return FORWARD[status] ?? null;
}

/** Reference number: ENTITY-FORMCODE-YEAR-SEQUENCE */
export function generateReference(params: {
  entityId: LegalEntityId;
  formCode: string;
  year: number;
  currentSequence: number;
}): { reference: string; nextSequence: number } {
  const seq = params.currentSequence + 1;
  return {
    reference: `${params.entityId}-${params.formCode}-${params.year}-${String(seq).padStart(4, "0")}`,
    nextSequence: seq,
  };
}

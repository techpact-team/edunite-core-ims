/**
 * Workflow Engine — Authority Matrix & Evidence (Chunk 06)
 * ===========================================================================
 * Matches a record against the configured approval-authority rules and
 * validates required-evidence checklists. Returns "No approval rule
 * configured" when no rule matches, per chunk 06.
 * ===========================================================================
 */

import type {
  ApprovalAuthorityRule,
  RequiredEvidenceChecklist,
  DelegationRecord,
  LegalEntityId,
} from "../types/master-workflow";

export interface AuthorityMatch {
  rule: ApprovalAuthorityRule;
  delegation?: DelegationRecord;
}

export function matchAuthorityRule(params: {
  rules: ApprovalAuthorityRule[];
  entityId: LegalEntityId;
  formCode: string;
  currency: string;
  amount: number;
}): ApprovalAuthorityRule | null {
  const { rules, entityId, formCode, currency, amount } = params;
  const candidates = rules.filter(
    (r) =>
      r.formCode === formCode &&
      r.currency === currency &&
      amount >= r.amountFrom &&
      amount <= r.amountTo &&
      (r.entityId === "ALL" || r.entityId === entityId),
  );
  if (candidates.length === 0) return null;
  const specific = candidates.find((r) => r.entityId === entityId);
  return specific ?? candidates[0]!;
}

export function resolveDelegation(params: {
  delegations: DelegationRecord[];
  approverRole: string;
  amount: number;
  currency: string;
  now: string;
}): DelegationRecord | null {
  const { delegations, approverRole, amount, currency, now } = params;
  const approverLabel = approverRole.replace(/_/g, " ").toLowerCase();
  return (
    delegations.find(
      (d) =>
        d.status === "Active" &&
        d.delegateeRole.toLowerCase().includes(approverLabel) &&
        d.currency === currency &&
        amount <= d.maxAmount &&
        d.startDate <= now &&
        d.endDate >= now,
    ) ?? null
  );
}

export function expireDelegations(
  delegations: DelegationRecord[],
  now: string,
): DelegationRecord[] {
  return delegations.map((d) =>
    d.status === "Active" && d.endDate < now ? { ...d, status: "Expired" as const } : d,
  );
}

export interface EvidenceValidationResult {
  satisfied: boolean;
  missing: { id: string; label: string; description: string }[];
}

export function validateEvidence(params: {
  checklists: RequiredEvidenceChecklist[];
  formCode: string;
  attachments: { id: string; name: string }[];
  missingEvidenceReason?: string;
}): EvidenceValidationResult {
  const { checklists, formCode, attachments, missingEvidenceReason } = params;
  const checklist = checklists.find((c) => c.formCode === formCode);
  if (!checklist) return { satisfied: true, missing: [] };
  const mandatory = checklist.requiredAttachments.filter((a) => a.mandatory);
  const hasReason = Boolean(missingEvidenceReason && missingEvidenceReason.trim().length > 0);
  const missing = mandatory.filter((req) => {
    const attached = attachments.some(
      (a) =>
        a.id === req.id ||
        a.name.toLowerCase().includes(req.label.toLowerCase()) ||
        a.name.toLowerCase().includes(req.id.toLowerCase()),
    );
    return !attached && !hasReason;
  });
  return {
    satisfied: missing.length === 0,
    missing: missing.map((m) => ({ id: m.id, label: m.label, description: m.description })),
  };
}

export type LegalEntityId = "E2S-MW" | "E2S-US";

export interface LegalEntity {
  id: LegalEntityId;
  name: string;
  country: string;
  defaultCurrency: "MWK" | "USD";
  registrationNumber: string;
  taxPin: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
}

export const LEGAL_ENTITIES: LegalEntity[] = [
  {
    id: "E2S-MW",
    name: "Edunite2Serve Malawi (Trust)",
    country: "Malawi",
    defaultCurrency: "MWK",
    registrationNumber: "TR/MW/2021/0488",
    taxPin: "TP-30119284",
    address: "Area 14, Plot 218, Off Presidential Way, Lilongwe, Malawi",
    contactEmail: "malawi@edunite2serve.org",
    contactPhone: "+265 1 772 490",
  },
  {
    id: "E2S-US",
    name: "Edunite2Serve International Inc. (501(c)(3))",
    country: "United States",
    defaultCurrency: "USD",
    registrationNumber: "US-EIN-84-3910284",
    taxPin: "EIN-8439102",
    address: "712 H Street NE, Suite 1042, Washington, DC 20002, USA",
    contactEmail: "us@edunite2serve.org",
    contactPhone: "+1 (202) 555-0194",
  },
];

export type StandardWorkflowStatus =
  | "Draft"
  | "Submitted"
  | "In Review"
  | "Approved"
  | "Returned"
  | "Declined"
  | "Executed"
  | "Filed"
  | "Locked"
  | "Voided";

export interface SignOffBlock {
  preparedBy?: {
    name: string;
    role: string;
    userId: string;
    signedAt: string;
  };
  reviewedBy?: {
    name: string;
    role: string;
    userId: string;
    signedAt: string;
    comments?: string;
  };
  decidedBy?: {
    name: string;
    role: string;
    userId: string;
    decision: "Approved" | "Declined" | "Returned";
    signedAt: string;
    comments?: string;
  };
  secondDecisionBy?: {
    name: string;
    role: string;
    userId: string;
    decision: "Approved" | "Declined";
    signedAt: string;
    comments?: string;
  };
  executedBy?: {
    name: string;
    role: string;
    userId: string;
    signedAt: string;
    evidenceRef?: string;
  };
}

export interface ApprovalAuthorityRule {
  id: string;
  entityId: LegalEntityId | "ALL";
  formCode: string; // e.g. "F01", "F02", "PRC", "LV"
  formTitle: string;
  currency: string;
  amountFrom: number;
  amountTo: number; // e.g. Infinity for unbounded
  reviewerRole: string;
  approverRole: string;
  requiresSecondApprover: boolean;
  secondApproverRole?: string;
}

export interface DelegationRecord {
  id: string;
  delegatorUserId: string;
  delegatorName: string;
  delegatorRole: string;
  delegateeUserId: string;
  delegateeName: string;
  delegateeRole: string;
  scope: string; // e.g. "All Financial & Procurement Approvals"
  maxAmount: number;
  currency: string;
  startDate: string;
  endDate: string;
  status: "Active" | "Expired" | "Revoked";
  reason: string;
}

export interface RequiredEvidenceChecklist {
  formCode: string;
  requiredAttachments: {
    id: string;
    label: string;
    description: string;
    mandatory: boolean;
  }[];
}

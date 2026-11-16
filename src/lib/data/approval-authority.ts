import {
  ApprovalAuthorityRule,
  RequiredEvidenceChecklist,
  DelegationRecord,
} from "../types/master-workflow";

/**
 * No approval authority rules are pre-seeded.
 *
 * The Superadmin (or a delegated Finance administrator) configures the
 * authority matrix from the Settings → Workflow Management screen. Per
 * the system rules, submitting a record for a form code that has no
 * configured authority rule is blocked with the message:
 *   "No approval rule configured"
 */
export const INITIAL_APPROVAL_RULES: ApprovalAuthorityRule[] = [];
export const INITIAL_EVIDENCE_CHECKLISTS: RequiredEvidenceChecklist[] = [
    id: "aar-03",
    entityId: "ALL",
    formCode: "F01",
    formTitle: "F01 Payment Voucher (USD)",
    currency: "USD",
    amountFrom: 0,
    amountTo: 1000,
    reviewerRole: "staff_finance",
    approverRole: "management_finance",
    requiresSecondApprover: false,
  },
  {
    id: "aar-04",
    entityId: "ALL",
    formCode: "F01",
    formTitle: "F01 Payment Voucher (USD High Value)",
    currency: "USD",
    amountFrom: 1001,
    amountTo: 1000000,
    reviewerRole: "management_finance",
    approverRole: "executive_director",
    requiresSecondApprover: false,
  },
  {
    id: "aar-05",
    entityId: "ALL",
    formCode: "F04",
    formTitle: "F04 Cash Advance Request & Retirement",
    currency: "MWK",
    amountFrom: 0,
    amountTo: 1000000,
    reviewerRole: "line_manager",
    approverRole: "management_finance",
    requiresSecondApprover: false,
  },
  {
    id: "aar-06",
    entityId: "ALL",
    formCode: "F08",
    formTitle: "F08 Purchase Requisition",
    currency: "MWK",
    amountFrom: 0,
    amountTo: 1500000,
    reviewerRole: "procurement_officer",
    approverRole: "management_finance",
    requiresSecondApprover: false,
  },
  {
    id: "aar-07",
    entityId: "ALL",
    formCode: "F08",
    formTitle: "F08 Purchase Requisition (Major Procurement)",
    currency: "MWK",
    amountFrom: 1500001,
    amountTo: 100000000,
    reviewerRole: "procurement_officer",
    approverRole: "executive_director",
    requiresSecondApprover: false,
  },
  {
    id: "aar-08",
    entityId: "ALL",
    formCode: "LV",
    formTitle: "Staff Leave & Time Off Request",
    currency: "MWK",
    amountFrom: 0,
    amountTo: 0,
    reviewerRole: "line_manager",
    approverRole: "hr_admin",
    requiresSecondApprover: false,
  },
];

export const INITIAL_EVIDENCE_CHECKLISTS: RequiredEvidenceChecklist[] = [
  {
    formCode: "F01",
    requiredAttachments: [
      {
        id: "f01-1",
        label: "Signed Invoice or Payment Request",
        description: "Original supplier invoice with matching bank details",
        mandatory: true,
      },
      {
        id: "f01-2",
        label: "Goods Received Note or Certificate of Service",
        description: "Proof of delivery or completion signed by receiver",
        mandatory: true,
      },
      {
        id: "f01-3",
        label: "Budget Allocation Code",
        description: "Approved grant code & ledger line sign-off",
        mandatory: true,
      },
    ],
  },
  {
    formCode: "F04",
    requiredAttachments: [
      {
        id: "f04-1",
        label: "Activity Budget / Travel Itinerary",
        description: "Detailed cost breakdown for field trip or event",
        mandatory: true,
      },
      {
        id: "f04-2",
        label: "Prior Advance Retirement Status",
        description: "Evidence that all previous advances are fully retired",
        mandatory: true,
      },
    ],
  },
  {
    formCode: "F08",
    requiredAttachments: [
      {
        id: "f08-1",
        label: "3 Competitive Quotations",
        description: "Minimum three formal vendor bids with date and validity",
        mandatory: true,
      },
      {
        id: "f08-2",
        label: "Bid Evaluation Matrix",
        description: "Comparative score sheet justifying selected supplier",
        mandatory: true,
      },
      {
        id: "f08-3",
        label: "Conflict of Interest Declaration",
        description: "Signed declaration by all procurement committee members",
        mandatory: true,
      },
    ],
  },
  {
    formCode: "LV",
    requiredAttachments: [
      {
        id: "lv-1",
        label: "Handover Notes / Colleague Cover Confirmation",
        description: "Handover tasks signed by covering staff",
        mandatory: true,
      },
      {
        id: "lv-2",
        label: "Medical Certificate (if Sick Leave > 2 days)",
        description: "Certified doctor note for sick absence",
        mandatory: false,
      },
    ],
  },
];

export const INITIAL_DELEGATIONS: DelegationRecord[] = [];

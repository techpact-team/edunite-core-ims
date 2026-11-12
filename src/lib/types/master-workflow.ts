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
  formCode: string; // e.g. "F01", "F02", "F04", "F05", "F06", "F07", "F08", "LV"
  formTitle: string;
  currency: string;
  amountFrom: number;
  amountTo: number;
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
  scope: string;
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

/* ============================================================== */
/* SPENDING FLOW TYPES (F01, F02, F04, F05, F06, F07)             */
/* ============================================================== */

export interface BudgetLineItem {
  code: string;
  name: string;
  allocated: number;
  committed: number;
  spent: number;
  currency: string;
  isRestricted: boolean;
  donorRef?: string;
}

export interface RequestItemLine {
  id: string;
  description: string;
  quantity: number;
  unitCost: number;
  total: number;
}

export interface DetailedFinancialRequestF01 {
  id: string;
  reference: string; // ENTITY-F01-YEAR-SEQ
  entityId: LegalEntityId;
  version: number;
  requesterId: string;
  requesterName: string;
  departmentOrProject: string;
  purpose: string;
  beneficiaries: string;
  requiredDate: string;
  currency: "MWK" | "USD";
  items: RequestItemLine[];
  totalAmount: number;
  budgetLineCode: string;
  fundingRestrictionOrGrantCode: string;
  attachedBudgetReallocationRef?: string;
  attachments: { id: string; name: string; url?: string }[];
  missingEvidenceReason?: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetReallocationF04 {
  id: string;
  reference: string; // ENTITY-F04-YEAR-SEQ
  entityId: LegalEntityId;
  version: number;
  requesterId: string;
  requesterName: string;
  sourceBudgetLine: string;
  destinationBudgetLine: string;
  amount: number;
  currency: "MWK" | "USD";
  justification: string;
  isDonorRestricted: boolean;
  donorApprovalReference?: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

export interface ExpenseClaimLine {
  id: string;
  expenseDate: string;
  description: string;
  amount: number;
  hasReceipt: boolean;
  receiptFileName?: string;
  missingReceiptReason?: string;
  approvedException?: boolean;
}

export interface ExpenseReimbursementF05 {
  id: string;
  reference: string; // ENTITY-F05-YEAR-SEQ
  entityId: LegalEntityId;
  version: number;
  claimantId: string;
  claimantName: string;
  payee: string; // Must equal claimant
  department: string;
  purpose: string;
  currency: "MWK" | "USD";
  lines: ExpenseClaimLine[];
  totalAmount: number;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

export interface CashAdvanceF06 {
  id: string;
  reference: string; // ENTITY-F06-YEAR-SEQ
  entityId: LegalEntityId;
  version: number;
  employeeId: string;
  employeeName: string;
  purpose: string;
  amountIssued: number;
  currency: "MWK" | "USD";
  issueDate: string;
  retirementDeadline: string; // Configured deadline in settings
  supportedExpensesAmount: number;
  cashReturnedAmount: number;
  outstandingBalance: number;
  status: StandardWorkflowStatus | "Overdue" | "Fully Retired";
  receiptsAttachedCount: number;
  signOff: SignOffBlock;
  createdAt: string;
}

export interface EmergencyExpenditureF07 {
  id: string;
  reference: string; // ENTITY-F07-YEAR-SEQ
  entityId: LegalEntityId;
  version: number;
  requesterId: string;
  requesterName: string;
  supplierName: string;
  emergencyReason: string;
  amount: number;
  currency: "MWK" | "USD";
  emergencyCap: number; // e.g. MWK 1,500,000
  reviewTaskDueDate: string;
  reviewCompleted: boolean;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

export type PaymentVoucherStatus =
  | StandardWorkflowStatus
  | "Released"
  | "Confirmed"
  | "Failed"
  | "Reversed";

export interface PaymentVoucherF02 {
  id: string;
  reference: string; // ENTITY-F02-YEAR-SEQ
  entityId: LegalEntityId;
  version: number;
  sourceType: "F01" | "F05" | "F06" | "F07" | "INVOICE";
  sourceReference: string;
  payee: string;
  paymentMethod: "Bank Wire / EFT" | "Mobile Money" | "Cheque" | "Petty Cash";
  bankOrMobileReference: string;
  amount: number;
  currency: "MWK" | "USD";
  taxTreatment: "Standard (Withholding 3%)" | "Exempt / Zero Rated" | "VAT Inclusive";
  taxAmount: number;
  netPayable: number;
  accountCode: string;
  grantCode: string;
  invoiceNumber?: string;
  possibleDuplicateWarning?: string;
  status: PaymentVoucherStatus;
  paymentProofUrl?: string;
  releasedAt?: string;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* PROCUREMENT FLOW TYPES (F08, F09, F10, F11, F12, F13, MATCH)   */
/* ============================================================== */

export type ProcurementMethod = "Single Quote" | "Three Quotes" | "Formal Tender";

export interface PurchaseRequisitionF08 {
  id: string;
  reference: string; // ENTITY-F08-YEAR-SEQ
  entityId: LegalEntityId;
  version: number;
  requesterId: string;
  requesterName: string;
  department: string;
  justification: string;
  specifications: string;
  budgetLine: string;
  estimatedTotal: number;
  currency: "MWK" | "USD";
  recommendedMethod: ProcurementMethod;
  splitThresholdWarning?: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

export interface SupplierRecordF09 {
  id: string;
  reference: string; // ENTITY-F09-YEAR-SEQ
  entityId: LegalEntityId;
  supplierName: string;
  registrationNumber: string;
  taxPin: string;
  category: string;
  contactPerson: string;
  email: string;
  phone: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  branchSwift: string;
  registeredBy: string;
  verifiedBy?: string; // Independent 2nd user verification
  verificationDate?: string;
  bankMatchWarning?: string; // Warns if bank account matches staff or another supplier
  status: "Pending Verification" | "Active" | "Suspended" | "Deactivated";
  createdAt: string;
}

export interface ConflictOfInterestF12 {
  id: string;
  reference: string; // ENTITY-F12-YEAR-SEQ
  entityId: LegalEntityId;
  procurementReference: string;
  declarantId: string;
  declarantName: string;
  declarantRole: string;
  hasConflict: boolean;
  conflictDetails?: string;
  mitigationApplied?: string;
  signedAt: string;
}

export interface QuotationLine {
  id: string;
  supplierName: string;
  quoteAmount: number;
  currency: string;
  technicalScore: number; // 0-100
  deliveryTimelineDays: number;
  isLowestQuote: boolean;
}

export interface QuotationsComparisonF10 {
  id: string;
  reference: string; // ENTITY-F10-YEAR-SEQ
  entityId: LegalEntityId;
  procurementRef: string;
  quotes: QuotationLine[];
  selectedSupplier: string;
  justificationIfNotLowest?: string;
  evaluatorName: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

export interface SingleSourceJustificationF13 {
  id: string;
  reference: string; // ENTITY-F13-YEAR-SEQ
  entityId: LegalEntityId;
  supplierName: string;
  estimatedAmount: number;
  currency: "MWK" | "USD";
  soleSourceReason:
    | "Proprietary / Exclusive Distributor"
    | "Emergency Urgency"
    | "Standardization with Existing System"
    | "Specific Donor Mandate";
  details: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

export interface GoodsReceivedInspectionF11 {
  id: string;
  reference: string; // ENTITY-F11-YEAR-SEQ
  entityId: LegalEntityId;
  poReference: string;
  supplierName: string;
  deliveryNoteNumber: string;
  deliveredDate: string;
  quantityOrdered: number;
  quantityReceived: number;
  quantityAccepted: number;
  isPartialReceipt: boolean;
  qualityPassed: boolean;
  inspectionNotes: string;
  inspectorName: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

export interface InvoiceMatchRecord {
  id: string;
  reference: string; // ENTITY-INV-YEAR-SEQ
  entityId: LegalEntityId;
  poReference: string;
  grnReference: string;
  invoiceNumber: string;
  supplierName: string;
  poAmount: number;
  grnAcceptedAmount: number;
  invoiceAmount: number;
  currency: "MWK" | "USD";
  isMatched: boolean;
  mismatchReason?: string;
  assignedExceptionOwner?: string;
  canProceedToVoucher: boolean;
  status: "Matched" | "Exception Flagged" | "Resolved" | "Voucher Created";
  createdAt: string;
}

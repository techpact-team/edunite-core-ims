import { LegalEntityId, StandardWorkflowStatus, SignOffBlock } from "./master-workflow";

/* ============================================================== */
/* 1. DONATION RECEIPT & ACKNOWLEDGEMENT (F20)                    */
/* ============================================================== */
export interface DonationReceiptF20 {
  id: string;
  reference: string; // ENTITY-F20-YEAR-SEQ
  entityId: LegalEntityId;
  donorName: string;
  donorEmail: string;
  donorTaxId?: string;
  amount: number;
  currency: "MWK" | "USD";
  receivedDate: string;
  bankAccountId: string;
  paymentMethod: "Bank Wire" | "Cheque" | "Online / Card" | "Direct Deposit";
  purposeDescription: string;
  grantRestrictionCode?: string | undefined; // Optional donor restriction
  recognizedAsIncome: boolean; // Only Finance Management can set; cash received != automatic income
  recognizedBy?: string | undefined;
  recognizedAt?: string | undefined;
  recognitionNotes?: string | undefined;
  acknowledgementPdfGenerated: boolean;
  acknowledgementIssuedAt?: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 2. IN-KIND DONATION (F26)                                      */
/* ============================================================== */
export interface InKindDonationF26 {
  id: string;
  reference: string; // ENTITY-F26-YEAR-SEQ
  entityId: LegalEntityId;
  donorName: string;
  donorContact: string;
  itemDescription: string;
  category:
    "Vehicle" | "IT / Equipment" | "Medical / Supplies" | "Office Furniture" | "Services / Labor";
  quantity: number;
  unit: string;
  valuationBasis:
    "Independent Appraisal" | "Market Fair Value" | "Donor Invoiced Value" | "Replacement Cost";
  valuationAmount: number;
  currency: "MWK" | "USD";
  valuationEvidenceFileName: string;
  intendedDepartmentOrProject: string;
  assetTagAssigned?: string;
  reviewedBy: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 3. GRANT SETUP & CONDITIONS (F21)                              */
/* ============================================================== */
export interface GrantBudgetLine {
  id: string;
  code: string;
  category: string;
  description: string;
  budgetAmount: number;
  spentAmount: number;
}

export interface GrantSetupF21 {
  id: string;
  grantCode: string; // unique code, e.g., GNT-DANIDA-2024-01
  reference: string; // ENTITY-F21-YEAR-SEQ
  entityId: LegalEntityId;
  title: string;
  donorName: string;
  donorContactEmail: string;
  currency: "MWK" | "USD";
  totalAwardAmount: number;
  awardStartDate: string;
  awardEndDate: string;
  eligibleCostCategories: string[]; // e.g., Personnel, Travel, Equipment, Training, Direct Operating
  budgetLines: GrantBudgetLine[];
  budgetFlexibilityRule: string; // e.g., "Up to 10% between lines without prior donor approval"
  procurementRules: string; // e.g., "3 quotes > MWK 5,000,000; formal tender > MWK 25,000,000"
  costAllocationRules: string; // e.g., "Timesheet allocation basis max 40% FTE for project officers"
  reportingSchedule: {
    periodName: string;
    dueDate: string;
    reportType: "Financial & Narrative" | "Quarterly Interim" | "Annual Final";
    status: "Upcoming" | "Submitted" | "Overdue" | "Accepted";
  }[];
  assetOwnershipTerms:
    "Retained by E2S after closeout" | "Transferred to Community Partners" | "Returned to Donor";
  refundTerms: "Unspent funds returned within 30 days of audit" | "Reallocated with donor consent";
  agreementFileName: string;
  status: "Active" | "Closed" | "Suspended";
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 4. GRANT DISBURSEMENT TRANCHES (F22)                           */
/* ============================================================== */
export interface GrantDisbursementF22 {
  id: string;
  reference: string; // ENTITY-F22-YEAR-SEQ
  entityId: LegalEntityId;
  grantCode: string;
  partnerId: string;
  partnerName: string;
  trancheNumber: number;
  amount: number;
  currency: "MWK" | "USD";
  scheduledDate: string;
  // Prerequisites before release:
  dueDiligenceCompleted: boolean;
  subGrantAgreementSigned: boolean;
  partnerBudgetApproved: boolean;
  paymentDetailsVerified: boolean;
  previousReportOverdueOrUnaccepted: boolean; // if true, release is BLOCKED
  blockingReason?: string;
  disbursedDate?: string;
  bankVoucherRef?: string;
  status: StandardWorkflowStatus | "Blocked" | "Disbursed";
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 5. PARTNER PORTAL & GRANT EXPENDITURE REPORT (F23)             */
/* ============================================================== */
export interface PartnerExpenditureLine {
  id: string;
  date: string;
  description: string;
  budgetCategory: string;
  reportedAmount: number;
  acceptedAmount: number;
  varianceReason?: string;
  receiptAttachmentName: string;
  isAccepted: boolean;
}

export interface PartnerReportF23 {
  id: string;
  reference: string; // ENTITY-F23-YEAR-SEQ
  entityId: LegalEntityId;
  grantCode: string;
  partnerId: string;
  partnerName: string;
  reportingPeriod: string;
  submissionDate: string;
  totalReportedCosts: number;
  totalAcceptedCosts: number;
  lines: PartnerExpenditureLine[];
  grantOwnerReviewerId: string;
  grantOwnerReviewerName: string;
  reviewNotes?: string;
  status: StandardWorkflowStatus | "Under Review" | "Accepted with Adjustments";
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 6. PARTNER MONITORING (F24) & MICRO-GRANT VERIFICATION (F44)   */
/* ============================================================== */
export interface MonitoringChecklistItem {
  id: string;
  area: string;
  requirement: string;
  isCompliant: boolean;
  findings: string;
  riskRating: "Low" | "Medium" | "High";
  flagToAuditRegister: boolean;
}

export interface PartnerMonitoringF24 {
  id: string;
  reference: string; // ENTITY-F24-YEAR-SEQ
  entityId: LegalEntityId;
  type:
    | "F24 Partner Desk/Site Review"
    | "F44 Micro-Grant Verification"
    | "F44 Micro-Grant Accountability Verification";
  grantCode: string;
  partnerName: string;
  reviewType: "Desk Review" | "Field Site Visit" | "Random Sample Voucher Audit";
  reviewDate: string;
  monitorName: string;
  monitorRole: string;
  checklist: MonitoringChecklistItem[];
  overallConclusion: string;
  correctiveActionsRequired: string[];
  findingsSentToAuditCount: number;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 7. PROJECT TIMESHEET & COST ALLOCATION (F30)                   */
/* ============================================================== */
export interface TimesheetDayAllocation {
  date: string;
  grantCode: string;
  projectActivity: string;
  hours: number;
}

export interface ProjectTimesheetF30 {
  id: string;
  reference: string; // ENTITY-F30-YEAR-SEQ
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  monthPeriod: string; // e.g., "2025-03"
  availableWorkingHours: number; // e.g. 160 hrs
  totalLoggedHours: number;
  monthlyBaseSalary: number;
  currency: "MWK" | "USD";
  hourlyRate: number;
  allocatedGrossCost: number;
  allocations: {
    grantCode: string;
    grantTitle: string;
    hours: number;
    allocatedCost: number;
    percentage: number;
  }[];
  warningExceedsAvailableHours: boolean;
  warningDuplicateHoursLogged: boolean;
  warningCostExceedsPayroll: boolean;
  supervisorName: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 8. GRANT FUND RECONCILIATION (F37)                             */
/* ============================================================== */
export interface GrantFundReconciliationF37 {
  id: string;
  reference: string; // ENTITY-F37-YEAR-SEQ
  entityId: LegalEntityId;
  grantCode: string;
  grantTitle: string;
  period: string; // e.g., "2025-03"
  currency: "MWK" | "USD";

  // View 1: Restricted Fund View
  fundOpeningBalance: number;
  fundRecognizedIncome: number;
  fundEligibleSpend: number;
  fundAdjustments: number;
  fundClosingBalance: number;

  // View 2: Cash View
  cashOpeningBalance: number;
  cashReceipts: number;
  cashPayments: number;
  cashClosingBalance: number;

  // View 3: Donor Report View & Bridge
  donorReportedTotal: number;
  timingDifferences: number;
  exchangeRateDifferences: number;
  bridgeTotal: number; // donorReported + timing + fx === fundEligibleSpend

  reconciledBy: string;
  reviewedBy: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 9. INTER-ORGANIZATION TRANSFER RECONCILIATION (F48)            */
/* ============================================================== */
export interface InterOrgTransferF48 {
  id: string;
  reference: string; // ENTITY-F48-YEAR-SEQ
  transferId: string;
  originatingEntity: LegalEntityId;
  destinationEntity: LegalEntityId;
  transferDate: string;
  sentAmount: number;
  sentCurrency: "USD" | "MWK";
  senderBankRef: string;
  receivedAmount: number;
  receivedCurrency: "MWK" | "USD";
  receiverBankRef: string;
  bankTransferFee: number;
  exchangeRateApplied: number;
  expectedConvertedAmount: number;
  varianceDifference: number;
  varianceCause:
    | "Bank intermediary wire fee deduction"
    | "Exchange rate spread variance"
    | "Timing value date delay"
    | "None";
  assignedOwner: string;
  resolutionDueDate: string;
  counterpartyConfirmed: boolean;
  counterpartyConfirmationDate?: string;
  status: "Confirmed Matched" | "Variance Under Investigation" | "Adjusted & Reconciled";
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 10. GRANT CLOSEOUT (F25)                                       */
/* ============================================================== */
export interface GrantCloseoutF25 {
  id: string;
  reference: string; // ENTITY-F25-YEAR-SEQ
  entityId: LegalEntityId;
  grantCode: string;
  grantTitle: string;
  donorName: string;
  awardBudget: number;
  finalEligibleExpenses: number;
  unspentBalance: number;
  currency: "MWK" | "USD";
  refundAmountDueToDonor: number;
  refundProofReference?: string;
  assetDisposalCompleted: boolean;
  assetDispositionList: { assetTag: string; item: string; disposalAction: string }[];
  allPartnerReportsAccepted: boolean;
  finalAuditCompleted: boolean;
  donorAcceptanceLetterAttached: boolean;
  donorAcceptanceDate?: string;
  closeoutReconciliationCompleted: boolean; // Requires F37 final complete
  status: StandardWorkflowStatus | "Closed Out & Archived";
  signOff: SignOffBlock;
  createdAt: string;
}

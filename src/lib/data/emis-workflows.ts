/**
 * EMIS Core Workflows (W01 - W08) Shared Records & State Engine
 *
 * W01 — Learner Journey (Bridget -> John -> Jane -> Moses S. -> Tonneck/Tech -> Joyce -> MEAL)
 * W02 — FARM STEW Delivery (Peter/Dr. Mwale -> Grey/Tier 3 -> Mary -> Bertha -> Mollen -> Harry -> Trina)
 * W03 — Content Production (Emmanuel -> Anton/Aubrey -> John/Lusungu)
 * W04 — Enterprise / Afripads (Chrissy -> Arnold -> Wezie -> Zinenani)
 * W05 — Financial Request (Staff -> Dept Lead -> Alex -> Yankho -> Approver)
 * W06 — Personal Leave (Employee -> Supervisor -> HR/Records)
 * W07 — Give-Hope (Moses Chikopa -> Operations/Finance -> MEAL)
 * W08 — Reporting Hub (Scoped summaries across departments, MEAL, Finance, Executive)
 */

export type EMISWorkflowStatus =
  | "Open"
  | "Assigned"
  | "In Progress"
  | "Blocked"
  | "Submitted for Review"
  | "Returned"
  | "Verified Complete"
  | "Cancelled";

export interface EMISBaseRecord {
  id: string;
  reference: string;
  createdAt: string;
  updatedAt: string;
  createdByStaffId: string;
  createdByName: string;
  departmentCode: string;
  status: EMISWorkflowStatus;
  currentAssigneeStaffId?: string;
  currentAssigneeName?: string;
  returnReason?: string;
  notes?: string;
  evidenceRef?: string;
  history: {
    timestamp: string;
    staffId: string;
    staffName: string;
    action: string;
    notes?: string;
  }[];
}

// W01: Learner Journey
export interface W01LearnerRecord extends EMISBaseRecord {
  workflow: "W01";
  applicantName: string;
  applicantPhone: string;
  courseRequested: string;
  intakeCohort: string;
  enrollmentStatus:
    | "Enquiry"
    | "Application Captured"
    | "Missing Info"
    | "Admitted"
    | "Active"
    | "Completed"
    | "Dropped";
  onboardingChecklistDone: boolean;
  engagementMentorStaffId?: string; // D27 Moses Supuni or D26 Jane Meja
  lastContactDate?: string;
  lastContactNotes?: string;
  referredTechTicketId?: string; // Linked ticket for D23 Tonneck
  mealVerified: boolean;
}

// W02: FARM STEW Delivery
export interface W02FarmStewActivityRecord extends EMISBaseRecord {
  workflow: "W02";
  region: "Northern Region" | "Central Region" | "Southern Region";
  communityName: string;
  activityType:
    | "Nutrition Training"
    | "Community Farming"
    | "Sanitation/Enterprise"
    | "Tier 3 Household Certification";
  scheduledDate: string;
  deliveredDate?: string;
  attendeesCount?: number;
  trainerStaffId: string; // D12, D13, D14, D17
  trainerName: string;
  dataQueryStatus: "Clean" | "Queries Pending" | "Corrected & Resubmitted" | "Verified by Mollen";
  mealVerified: boolean;
  operationalBlockerReported?: string;
}

// W03: Content Production
export interface W03ContentRecord extends EMISBaseRecord {
  workflow: "W03";
  title: string;
  episodeNumber?: string;
  contentType: "Podcast Episode" | "Campaign Graphic" | "Localization/Translation";
  briefLeadStaffId: string; // D18 Emmanuel Mkombezi or D30 John Chepe
  scriptDraftUrl?: string;
  linkedDesignTicketId?: string; // D32 Anton Salijen
  linkedTranslationTicketId?: string; // D29 Aubrey Misolo
  targetLanguages?: string[];
  publicationStatus: "Draft" | "In Review" | "Approved For Release" | "Published with Evidence";
  evidenceOfRelease?: string;
}

// W04: Enterprise / Afripads
export interface W04EnterpriseOrderRecord extends EMISBaseRecord {
  workflow: "W04";
  customerName: string;
  customerContact: string;
  productType: "Afripads Menstrual Kit" | "Afripads Extra Liner" | "Enterprise General Service";
  quantity: number;
  deliveryLocation: string;
  fulfilmentStatus:
    "Order Captured" | "Stock Verified" | "Dispatched" | "Delivered & Signed" | "Delivery Blocker";
  financialStatus: "Awaiting Invoice" | "Invoiced" | "Paid" | "Waived / Sponsored";
  deliveryAcknowledgementRef?: string;
}

// W05: Financial Request
export interface W05FinancialRecord extends EMISBaseRecord {
  workflow: "W05";
  formCode: "F01" | "F02" | "F05" | "F06";
  amount: number;
  currency: "MWK" | "USD";
  purpose: string;
  budgetLine: string;
  requesterStaffId: string;
  requesterName: string;
  departmentEndorsementStatus: "Pending Lead" | "Endorsed" | "Returned for Justification";
  financeCompletenessStatus: "Pending Alex" | "Documents Complete" | "Missing Evidence Query";
  financeReviewStatus: "Pending Yankho" | "Reviewed & Compliant" | "Queries Raised";
  finalApprovalStatus: "Pending Executive" | "Approved" | "Declined";
  paymentExecutionStatus: "Unpaid" | "Voucher F02 Prepared" | "Payment Released" | "Reconciled";
  paymentReference?: string;
}

// W06: Personal Leave
export interface W06LeaveRecord extends EMISBaseRecord {
  workflow: "W06";
  applicantStaffId: string;
  applicantName: string;
  leaveType: "Annual" | "Sick" | "Compassionate" | "Maternity/Paternity";
  startDate: string;
  endDate: string;
  totalDays: number;
  coveringStaffName: string;
  supervisorApprovalStatus: "Pending" | "Approved" | "Returned";
  hrRecordsNoted: boolean;
}

// W07: Give-Hope
export interface W07GiveHopeRecord extends EMISBaseRecord {
  workflow: "W07";
  communityLocation: string;
  activityTitle: string;
  scheduledDate: string;
  beneficiariesTargeted: number;
  beneficiariesReached?: number;
  resourceNeedsSummary?: string;
  mealVerified: boolean;
}

// Initial Sample Seed for EMIS Live Operation
export const INITIAL_W01_LEARNERS: W01LearnerRecord[] = [
];

export const INITIAL_W02_ACTIVITIES: W02FarmStewActivityRecord[] = [
];

export const INITIAL_W03_CONTENT: W03ContentRecord[] = [
];

export const INITIAL_W04_ENTERPRISE: W04EnterpriseOrderRecord[] = [
];

export const INITIAL_W05_FINANCE: W05FinancialRecord[] = [
];

export const INITIAL_W07_GIVEHOPE: W07GiveHopeRecord[] = [
];

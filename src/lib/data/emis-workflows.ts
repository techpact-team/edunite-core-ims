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
  {
    id: "w01-001",
    reference: "VLC-LRN-2026-001",
    workflow: "W01",
    applicantName: "Thokozani Phiri",
    applicantPhone: "+265 991 234 567",
    courseRequested: "FARM STEW Community Wellness & Nutrition",
    intakeCohort: "Cohort 2026-B",
    enrollmentStatus: "Application Captured",
    onboardingChecklistDone: false,
    engagementMentorStaffId: "D27",
    createdByStaffId: "D28",
    createdByName: "Bridget Chibambo",
    departmentCode: "vlc",
    status: "Open",
    currentAssigneeStaffId: "D28",
    currentAssigneeName: "Bridget Chibambo",
    createdAt: "2026-04-10T08:30:00Z",
    updatedAt: "2026-04-10T08:30:00Z",
    mealVerified: false,
    history: [
      {
        timestamp: "2026-04-10T08:30:00Z",
        staffId: "D28",
        staffName: "Bridget Chibambo",
        action: "Application captured from online enquiry form",
      },
    ],
  },
  {
    id: "w01-002",
    reference: "VLC-LRN-2026-002",
    workflow: "W01",
    applicantName: "Madalitso Banda",
    applicantPhone: "+265 888 765 432",
    courseRequested: "Sustainable Kitchen Gardening",
    intakeCohort: "Cohort 2026-B",
    enrollmentStatus: "Admitted",
    onboardingChecklistDone: true,
    engagementMentorStaffId: "D27",
    createdByStaffId: "D28",
    createdByName: "Bridget Chibambo",
    departmentCode: "vlc",
    status: "In Progress",
    currentAssigneeStaffId: "D27",
    currentAssigneeName: "Moses Supuni",
    createdAt: "2026-04-08T10:15:00Z",
    updatedAt: "2026-04-09T14:00:00Z",
    lastContactDate: "2026-04-09",
    lastContactNotes: "Welcome call completed. Orientation module link sent.",
    mealVerified: false,
    history: [
      {
        timestamp: "2026-04-08T10:15:00Z",
        staffId: "D28",
        staffName: "Bridget Chibambo",
        action: "Application captured & verified",
      },
      {
        timestamp: "2026-04-09T11:00:00Z",
        staffId: "D30",
        staffName: "John Chepe",
        action: "Enrollment pipeline approved for Cohort 2026-B",
      },
      {
        timestamp: "2026-04-09T14:00:00Z",
        staffId: "D26",
        staffName: "Jane Meja",
        action: "Assigned to Moses Supuni for onboarding engagement",
      },
    ],
  },
];

export const INITIAL_W02_ACTIVITIES: W02FarmStewActivityRecord[] = [
  {
    id: "w02-001",
    reference: "FS-ACT-2026-012",
    workflow: "W02",
    region: "Central Region",
    communityName: "Mchinji Boma / Mkanda Cluster",
    activityType: "Nutrition Training",
    scheduledDate: "2026-04-12",
    trainerStaffId: "D12",
    trainerName: "Peter Kaniye",
    createdByStaffId: "D12",
    createdByName: "Peter Kaniye",
    departmentCode: "farmstew",
    status: "In Progress",
    dataQueryStatus: "Clean",
    mealVerified: false,
    createdAt: "2026-04-06T09:00:00Z",
    updatedAt: "2026-04-08T16:00:00Z",
    history: [
      {
        timestamp: "2026-04-06T09:00:00Z",
        staffId: "D12",
        staffName: "Peter Kaniye",
        action: "Regional activity scheduled for Mchinji cluster",
      },
    ],
  },
  {
    id: "w02-002",
    reference: "FS-ACT-2026-011",
    workflow: "W02",
    region: "Northern Region",
    communityName: "Mzimba South / Ekwendeni",
    activityType: "Tier 3 Household Certification",
    scheduledDate: "2026-04-05",
    deliveredDate: "2026-04-05",
    attendeesCount: 42,
    trainerStaffId: "D13",
    trainerName: "Dr. Mwale",
    createdByStaffId: "D13",
    createdByName: "Dr. Mwale",
    departmentCode: "farmstew",
    status: "Submitted for Review",
    dataQueryStatus: "Clean",
    mealVerified: true,
    evidenceRef: "ATTENDANCE_SHEET_EKWENDENI_APR26.pdf",
    createdAt: "2026-04-04T11:00:00Z",
    updatedAt: "2026-04-07T14:30:00Z",
    history: [
      {
        timestamp: "2026-04-05T17:00:00Z",
        staffId: "D13",
        staffName: "Dr. Mwale",
        action: "Activity completed with 42 households certified",
      },
      {
        timestamp: "2026-04-07T11:00:00Z",
        staffId: "D15",
        staffName: "Mollen Sinthani",
        action: "FARM STEW dataset checked and verified without errors",
      },
      {
        timestamp: "2026-04-07T14:30:00Z",
        staffId: "D19",
        staffName: "Harry Soko",
        action: "MEAL review complete: dataset logged in Q2 indicators",
      },
    ],
  },
];

export const INITIAL_W03_CONTENT: W03ContentRecord[] = [
  {
    id: "w03-001",
    reference: "MEDIA-POD-2026-004",
    workflow: "W03",
    title: "Episode 14: Wholeness in Malawian Kitchen Gardens",
    episodeNumber: "14",
    contentType: "Podcast Episode",
    briefLeadStaffId: "D18",
    scriptDraftUrl: "BRIEF_EPISODE_14_FINAL.docx",
    linkedDesignTicketId: "w03-des-001",
    linkedTranslationTicketId: "w03-trans-001",
    targetLanguages: ["Chichewa", "Tumbuka"],
    publicationStatus: "In Review",
    createdByStaffId: "D18",
    createdByName: "Emmanuel Mkombezi",
    departmentCode: "farmstew",
    status: "Submitted for Review",
    currentAssigneeStaffId: "D30",
    currentAssigneeName: "John Chepe",
    createdAt: "2026-04-02T10:00:00Z",
    updatedAt: "2026-04-08T15:20:00Z",
    history: [
      {
        timestamp: "2026-04-02T10:00:00Z",
        staffId: "D18",
        staffName: "Emmanuel Mkombezi",
        action: "Draft episode brief and script submitted",
      },
    ],
  },
];

export const INITIAL_W04_ENTERPRISE: W04EnterpriseOrderRecord[] = [
  {
    id: "w04-001",
    reference: "ENT-AFR-2026-008",
    workflow: "W04",
    customerName: "Chitukuko Community Day Secondary School",
    customerContact: "Head Teacher - +265 999 444 321",
    productType: "Afripads Menstrual Kit",
    quantity: 120,
    deliveryLocation: "Salima District Education Zone",
    fulfilmentStatus: "Stock Verified",
    financialStatus: "Invoiced",
    createdByStaffId: "D10",
    createdByName: "Chrissy Gondwe",
    departmentCode: "enterprise",
    status: "In Progress",
    currentAssigneeStaffId: "D08",
    currentAssigneeName: "Wezie Basikolo",
    createdAt: "2026-04-07T08:45:00Z",
    updatedAt: "2026-04-09T11:15:00Z",
    history: [
      {
        timestamp: "2026-04-07T08:45:00Z",
        staffId: "D10",
        staffName: "Chrissy Gondwe",
        action: "Order request captured and verified with school",
      },
      {
        timestamp: "2026-04-08T10:00:00Z",
        staffId: "D09",
        staffName: "Arnold Banda",
        action: "Afripads inventory confirmed in central stock",
      },
      {
        timestamp: "2026-04-09T11:15:00Z",
        staffId: "D08",
        staffName: "Wezie Basikolo",
        action: "Dispatched coordination assigned to courier driver",
      },
    ],
  },
];

export const INITIAL_W05_FINANCE: W05FinancialRecord[] = [
  {
    id: "w05-001",
    reference: "E2S-F01-2026-041",
    workflow: "W05",
    formCode: "F01",
    amount: 185000,
    currency: "MWK",
    purpose: "Stationery & Training Materials for Central Region Workshop",
    budgetLine: "7210 - Community Workshop Logistics",
    requesterStaffId: "D12",
    requesterName: "Peter Kaniye",
    departmentEndorsementStatus: "Endorsed",
    financeCompletenessStatus: "Documents Complete",
    financeReviewStatus: "Reviewed & Compliant",
    finalApprovalStatus: "Approved",
    paymentExecutionStatus: "Voucher F02 Prepared",
    createdByStaffId: "D12",
    createdByName: "Peter Kaniye",
    departmentCode: "farmstew",
    status: "In Progress",
    currentAssigneeStaffId: "D05",
    currentAssigneeName: "Alex Kamwendo",
    createdAt: "2026-04-06T14:00:00Z",
    updatedAt: "2026-04-09T16:00:00Z",
    history: [
      {
        timestamp: "2026-04-06T14:00:00Z",
        staffId: "D12",
        staffName: "Peter Kaniye",
        action: "Submitted F01 Financial Request with 3 quotes attached",
      },
      {
        timestamp: "2026-04-07T09:30:00Z",
        staffId: "D11",
        staffName: "Bertha Malonda",
        action: "Department Lead endorsed against Central training workplan",
      },
      {
        timestamp: "2026-04-08T11:00:00Z",
        staffId: "D05",
        staffName: "Alex Kamwendo",
        action: "Invoices verified & completeness confirmed",
      },
      {
        timestamp: "2026-04-09T14:15:00Z",
        staffId: "D04",
        staffName: "Yankho Chimala",
        action: "Finance Lead review completed: budget line has sufficient headroom",
      },
    ],
  },
];

export const INITIAL_W07_GIVEHOPE: W07GiveHopeRecord[] = [
  {
    id: "w07-001",
    reference: "GH-ACT-2026-003",
    workflow: "W07",
    communityLocation: "Dowa District / Dzaleka Community",
    activityTitle: "Emergency Relief & Nutrition Distribution",
    scheduledDate: "2026-04-14",
    beneficiariesTargeted: 85,
    resourceNeedsSummary: "Transport logistics and dry ration kits coordination",
    mealVerified: false,
    createdByStaffId: "D33",
    createdByName: "Moses Chikopa",
    departmentCode: "givehope",
    status: "In Progress",
    currentAssigneeStaffId: "D33",
    currentAssigneeName: "Moses Chikopa",
    createdAt: "2026-04-07T09:00:00Z",
    updatedAt: "2026-04-08T12:00:00Z",
    history: [
      {
        timestamp: "2026-04-07T09:00:00Z",
        staffId: "D33",
        staffName: "Moses Chikopa",
        action: "Give-Hope activity registered with local community committee",
      },
    ],
  },
];

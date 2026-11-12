import type {
  PerformanceReviewHR12,
  PerformanceImprovementPlanHR13,
  GrievanceReportHR14,
  InvestigationCaseHR15,
  DisciplinaryOutcomeHR16,
  DisciplinaryAppealHR17,
  SafetyIncidentHR18,
  ActingAppointmentHR19,
  StaffBenefitHR20,
  PayrollRunHR21,
  PayrollReconciliation,
  SeparationClearanceHR22,
  HandoverNotesHR23,
  ExitInterviewHR24,
  FinalEntitlements,
  IdCardRecordHR25,
  PolicyAmendmentHR26,
} from "../types/hr-extended-records";

export const INITIAL_PERFORMANCE_REVIEWS: PerformanceReviewHR12[] = [
  {
    id: "pr12-001",
    reference: "E2S-MW-HR12-2025-1201",
    entityId: "E2S-MW",
    employeeId: "E2S-030",
    employeeName: "Thandiwe Banda",
    department: "ICT & Marketing",
    reviewerId: "E2S-VLC",
    reviewerName: "VLC Lead Coordinator",
    reviewCycle: "2025 Mid-Year",
    reviewDate: "2025-06-30",
    employeeSection:
      "Completed VLC platform migration and stabilised learner portal ahead of schedule.",
    supervisorSection:
      "Strong technical delivery. Coaching focus on stakeholder communication and sprint estimation.",
    coachingNotes:
      "Q1: pair on capacity planning. Q2: introduced code review cadence. Demonstrated ownership of the migration.",
    nextManagerSignedOff: true,
    nextManagerSignedBy: "Executive Director",
    status: "Approved",
    signOff: {
      preparedBy: {
        name: "VLC Lead Coordinator",
        role: "line_manager",
        userId: "vlc",
        signedAt: "2025-06-30 11:00",
      },
      reviewedBy: {
        name: "Executive Director",
        role: "executive_director",
        userId: "exed",
        signedAt: "2025-07-02 09:00",
        comments: "Next-manager sign-off confirmed.",
      },
    },
    createdAt: "2025-06-30",
  },
];

export const INITIAL_PIPS: PerformanceImprovementPlanHR13[] = [
  {
    id: "pip13-001",
    reference: "E2S-MW-HR13-2025-1301",
    entityId: "E2S-MW",
    employeeId: "E2S-052",
    employeeName: "Grace Nkhoma",
    sourceReviewRef: "E2S-MW-HR12-2025-1202",
    performanceGaps: "Recurring absenteeism and missed reporting deadlines during Q1.",
    improvementGoals:
      "Achieve 95% attendance and submit all weekly reports on time for two consecutive months.",
    supportProvided:
      "Mentor pairing with MEAL Lead, adjusted reporting template, and flexible start time for 4 weeks.",
    reviewStartDate: "2025-02-01",
    reviewEndDate: "2025-04-01",
    milestones: [
      {
        id: "m1",
        label: "Attendance above 95% in February",
        dueDate: "2025-02-28",
        achieved: true,
      },
      {
        id: "m2",
        label: "All weekly reports on time in March",
        dueDate: "2025-03-31",
        achieved: true,
      },
      {
        id: "m3",
        label: "Sustained performance through April",
        dueDate: "2025-04-01",
        achieved: true,
      },
    ],
    outcome: "Achieved",
    status: "Filed",
    signOff: {
      preparedBy: {
        name: "MEAL Lead",
        role: "line_manager",
        userId: "meal",
        signedAt: "2025-02-01 08:00",
      },
      reviewedBy: {
        name: "HR Admin",
        role: "hr_admin",
        userId: "hr",
        signedAt: "2025-04-02 10:00",
        comments: "Plan achieved — closed and filed.",
      },
    },
    createdAt: "2025-02-01",
  },
];

export const INITIAL_GRIEVANCE_REPORTS: GrievanceReportHR14[] = [
  {
    id: "gr14-001",
    reference: "E2S-MW-HR14-2025-1401",
    entityId: "E2S-MW",
    reporterId: "E2S-045",
    reporterName: "Confidential Reporter",
    subjectEmployeeId: "E2S-061",
    subjectEmployeeName: "A staff member (name redacted)",
    allegationCategory: "Workplace Misconduct",
    allegationSummary:
      "Allegation (not a finding) of inappropriate conduct during a regional field visit. Pending investigation.",
    incidentDate: "2025-05-12",
    isConfidential: true,
    legalHold: true,
    status: "In Review",
    signOff: {
      preparedBy: {
        name: "Confidential Reporter",
        role: "employee",
        userId: "45",
        signedAt: "2025-05-14 09:00",
      },
    },
    createdAt: "2025-05-14",
  },
];

export const INITIAL_INVESTIGATION_CASES: InvestigationCaseHR15[] = [
  {
    id: "ic15-001",
    reference: "E2S-MW-HR15-2025-1501",
    entityId: "E2S-MW",
    appointingAuthorityName: "Executive Director",
    investigatorId: "E2S-COMPL",
    investigatorName: "Compliance Officer",
    conflictCheckRecorded: true,
    interimMeasures: "Temporary reassignment away from field visits pending outcome.",
    interimMeasuresAuthorizedBy: "Executive Director",
    evidenceAttachments: [
      { id: "ev1", name: "Witness statement A.pdf", contradictsAllegation: false },
      { id: "ev2", name: "Witness statement B.pdf", contradictsAllegation: true },
    ],
    allegationCommunicatedDate: "2025-05-18",
    responseDueDate: "2025-05-25",
    legalHold: true,
    status: "In Review",
    signOff: {
      preparedBy: {
        name: "Executive Director",
        role: "executive_director",
        userId: "exed",
        signedAt: "2025-05-16 14:00",
      },
    },
    createdAt: "2025-05-16",
  },
];

export const INITIAL_DISCIPLINARY_OUTCOMES: DisciplinaryOutcomeHR16[] = [
  {
    id: "do16-001",
    reference: "E2S-MW-HR16-2025-1601",
    entityId: "E2S-MW",
    caseRef: "E2S-MW-HR15-2025-1501",
    employeeId: "E2S-061",
    employeeName: "A staff member (name redacted)",
    decision: "Written warning issued following investigation.",
    decisionMakerId: "E2S-EXED",
    decisionMakerName: "Executive Director",
    outcomeLetterTemplate: "TPL-OUTCOME-WARNING-V1",
    letterGenerated: true,
    status: "Filed",
    signOff: {
      preparedBy: {
        name: "HR Admin",
        role: "hr_admin",
        userId: "hr",
        signedAt: "2025-06-05 10:00",
      },
      decidedBy: {
        name: "Executive Director",
        role: "executive_director",
        userId: "exed",
        decision: "Approved",
        signedAt: "2025-06-06 09:00",
        comments: "Letter generated and signed.",
      },
    },
    createdAt: "2025-06-05",
  },
];

export const INITIAL_DISCIPLINARY_APPEALS: DisciplinaryAppealHR17[] = [
  {
    id: "da17-001",
    reference: "E2S-MW-HR17-2025-1701",
    entityId: "E2S-MW",
    caseRef: "E2S-MW-HR15-2025-1501",
    employeeId: "E2S-061",
    employeeName: "A staff member (name redacted)",
    outcomeRef: "E2S-MW-HR16-2025-1601",
    decisionReceivedDate: "2025-06-07",
    appealDeadline: "2025-06-10",
    appealSubmittedDate: "2025-06-09",
    appealReason: "Employee contests the factual basis of the warning.",
    appealAuthorityId: "E2S-COO",
    appealAuthorityName: "COO (Acting HR) — not involved in the case",
    conflictRecordedBeforeDecision: true,
    outcome: "Pending",
    status: "Submitted",
    signOff: {
      preparedBy: {
        name: "A staff member (name redacted)",
        role: "employee",
        userId: "61",
        signedAt: "2025-06-09 08:00",
      },
    },
    createdAt: "2025-06-09",
  },
];

export const INITIAL_SAFETY_INCIDENTS: SafetyIncidentHR18[] = [
  {
    id: "si18-001",
    reference: "E2S-MW-HR18-2025-1801",
    entityId: "E2S-MW",
    reporterId: "E2S-001",
    reporterName: "Yohanechepe Mwale",
    incidentDate: "2025-04-22",
    location: "Lilongwe Field Office — storeroom",
    description:
      "Roof leak damaged two laptops in the storeroom. No personnel injured. Equipment powered off.",
    severity: "Serious",
    followUpActions: [
      { id: "f1", action: "Replace damaged laptops", owner: "ICT & Marketing Lead", done: true },
      { id: "f2", action: "Roof repair quotation", owner: "Lead Admin", done: false },
      { id: "f3", action: "Move equipment off the floor", owner: "Facilities", done: true },
    ],
    status: "In Review",
    signOff: {
      preparedBy: {
        name: "Yohanechepe Mwale",
        role: "system_admin",
        userId: "1",
        signedAt: "2025-04-22 15:00",
      },
    },
    createdAt: "2025-04-22",
  },
];

export const INITIAL_ACTING_APPOINTMENTS: ActingAppointmentHR19[] = [
  {
    id: "aa19-001",
    reference: "E2S-MW-HR19-2025-1901",
    entityId: "E2S-MW",
    employeeId: "E2S-030",
    employeeName: "Thandiwe Banda",
    actingRoleId: "E2S-VLC",
    actingRoleTitle: "VLC Lead Coordinator (Acting)",
    ownSalary: 1450000,
    higherRoleSalary: 2100000,
    salaryCurrency: "MWK",
    allowanceMethod: "75% of pay differential, prorated",
    allowanceAmount: 487500,
    startDate: "2025-03-01",
    endDate: "2025-04-15",
    durationWorkingDays: 33,
    durationValid: true,
    financeReviewed: true,
    adminReviewed: true,
    edApproved: true,
    edApprovedBy: "Executive Director",
    approvalRightsGranted: true,
    status: "Approved",
    signOff: {
      preparedBy: {
        name: "VLC Lead Coordinator",
        role: "line_manager",
        userId: "vlc",
        signedAt: "2025-02-25 09:00",
      },
      decidedBy: {
        name: "Executive Director",
        role: "executive_director",
        userId: "exed",
        decision: "Approved",
        signedAt: "2025-02-27 14:00",
        comments:
          "Duration 33 working days within 15-day min / 6-month max. Rights granted for dates only.",
      },
    },
    createdAt: "2025-02-25",
  },
];

export const INITIAL_STAFF_BENEFITS: StaffBenefitHR20[] = [
  {
    id: "sb20-001",
    reference: "E2S-MW-HR20-2025-2001",
    entityId: "E2S-MW",
    employeeId: "E2S-052",
    employeeName: "Grace Nkhoma",
    benefitType: "Funeral Assistance",
    amount: 100000,
    currency: "MWK",
    eligibilityVerified: true,
    eligibilityVerifiedBy: "HR Admin",
    approverDecision: "Approved",
    approverName: "Executive Director",
    paymentVoucherRef: "E2S-MW-F02-2025-2042",
    status: "Executed",
    signOff: {
      preparedBy: {
        name: "HR Admin",
        role: "hr_admin",
        userId: "hr",
        signedAt: "2025-03-18 09:00",
      },
      decidedBy: {
        name: "Executive Director",
        role: "executive_director",
        userId: "exed",
        decision: "Approved",
        signedAt: "2025-03-18 11:00",
        comments: "Funeral assistance approved at K100,000 per Settings.",
      },
    },
    createdAt: "2025-03-18",
  },
];

export const INITIAL_PAYROLL_RUNS: PayrollRunHR21[] = [
  {
    id: "pr21-001",
    reference: "E2S-MW-HR21-2025-2101",
    entityId: "E2S-MW",
    payPeriod: "2025-03",
    preparedById: "hr",
    preparedByName: "HR Admin",
    reviewedById: "finmgmt",
    reviewedByName: "Finance Management",
    approvedById: "exed",
    approvedByName: "Executive Director",
    releasedById: "finadmin",
    releasedByName: "Finance Admin",
    lines: [
      {
        id: "pl1",
        employeeId: "E2S-001",
        employeeName: "Yohanechepe Mwale",
        grossSalary: 1850000,
        actingAllowance: 0,
        bonus: 0,
        benefitPayment: 0,
        overtime: 0,
        deductions: 277500,
        absenceAdjustment: 0,
        netPay: 1572500,
      },
      {
        id: "pl2",
        employeeId: "E2S-030",
        employeeName: "Thandiwe Banda",
        grossSalary: 1450000,
        actingAllowance: 487500,
        bonus: 0,
        benefitPayment: 0,
        overtime: 22500,
        deductions: 291000,
        absenceAdjustment: 0,
        netPay: 1669000,
      },
      {
        id: "pl3",
        employeeId: "E2S-052",
        employeeName: "Grace Nkhoma",
        grossSalary: 920000,
        actingAllowance: 0,
        bonus: 0,
        benefitPayment: 100000,
        overtime: 0,
        deductions: 138000,
        absenceAdjustment: 0,
        netPay: 882000,
      },
    ],
    totalGross: 4220000,
    totalDeductions: 706500,
    totalNet: 2841500,
    currency: "MWK",
    checklist: [
      { id: "c1", label: "Starters processed", done: true, doneBy: "HR Admin" },
      { id: "c2", label: "Leavers processed", done: true, doneBy: "HR Admin" },
      { id: "c3", label: "Acting allowances (ED approval)", done: true, doneBy: "Finance Admin" },
      { id: "c4", label: "Bonuses (ED approval)", done: true, doneBy: "Finance Admin" },
      { id: "c5", label: "Benefit payments", done: true, doneBy: "HR Admin" },
      { id: "c6", label: "Overtime", done: true, doneBy: "HR Admin" },
      { id: "c7", label: "Deductions", done: true, doneBy: "HR Admin" },
      { id: "c8", label: "Absence adjustments", done: true, doneBy: "HR Admin" },
    ],
    payslipsPublished: true,
    status: "Locked",
    signOff: {
      preparedBy: {
        name: "HR Admin",
        role: "hr_admin",
        userId: "hr",
        signedAt: "2025-03-28 09:00",
      },
      reviewedBy: {
        name: "Finance Management",
        role: "finance_management",
        userId: "finmgmt",
        signedAt: "2025-03-28 14:00",
        comments: "Reviewed and reconciled.",
      },
      decidedBy: {
        name: "Executive Director",
        role: "executive_director",
        userId: "exed",
        decision: "Approved",
        signedAt: "2025-03-29 09:00",
        comments: "Payroll approved.",
      },
      executedBy: {
        name: "Finance Admin",
        role: "finance_admin",
        userId: "finadmin",
        signedAt: "2025-03-29 11:00",
        evidenceRef: "BANK-LOT-2025-031",
      },
    },
    createdAt: "2025-03-28",
  },
];

export const INITIAL_PAYROLL_RECONCILIATION: PayrollReconciliation = {
  gross: 4220000,
  deductions: 706500,
  net: 3513500,
  netEqualsBankPayments: true,
  openingLiability: 138000,
  charge: 706500,
  remittance: 706500,
  closingLiability: 138000,
};

export const INITIAL_SEPARATIONS: SeparationClearanceHR22[] = [
  {
    id: "sc22-001",
    reference: "E2S-MW-HR22-2025-2201",
    entityId: "E2S-MW",
    employeeId: "E2S-058",
    employeeName: "Former Staff (contract expiry)",
    reason: "Contract Expiry",
    effectiveDate: "2025-02-28",
    isDeathCase: false,
    clearanceTasks: [
      { id: "t1", label: "Handover of project files", owner: "Supervisor", done: true },
      { id: "t2", label: "Return of laptop & equipment", owner: "ICT", done: true },
      { id: "t3", label: "Return of Staff ID card", owner: "HR", done: true },
      { id: "t4", label: "Records transfer", owner: "Records", done: true },
      { id: "t5", label: "Access closure (system accounts)", owner: "Lead Admin", done: true },
      {
        id: "t6",
        label: "Financial clearance (outstanding advances: K120,000)",
        owner: "Finance",
        done: false,
      },
    ],
    outstandingAdvances: 120000,
    accessDisabled: true,
    status: "Filed",
    signOff: {
      preparedBy: {
        name: "HR Admin",
        role: "hr_admin",
        userId: "hr",
        signedAt: "2025-02-26 09:00",
      },
    },
    createdAt: "2025-02-26",
  },
];

export const INITIAL_HANDOVER_NOTES: HandoverNotesHR23[] = [
  {
    id: "hn23-001",
    reference: "E2S-MW-HR23-2025-2301",
    entityId: "E2S-MW",
    employeeId: "E2S-058",
    employeeName: "Former Staff (contract expiry)",
    receiverId: "E2S-030",
    receiverName: "Thandiwe Banda",
    notes:
      "Transferred all project repositories, credentials vault entries, and the deployment runbook.",
    template: "TPL-HANDOVER-V1",
    status: "Filed",
    signOff: {
      preparedBy: {
        name: "Former Staff (contract expiry)",
        role: "employee",
        userId: "58",
        signedAt: "2025-02-27 14:00",
      },
    },
    createdAt: "2025-02-27",
  },
];

export const INITIAL_EXIT_INTERVIEWS: ExitInterviewHR24[] = [
  {
    id: "ei24-001",
    reference: "E2S-MW-HR24-2025-2401",
    entityId: "E2S-MW",
    employeeId: "E2S-058",
    employeeName: "Former Staff (contract expiry)",
    interviewerId: "E2S-HR",
    interviewerName: "HR Admin (not the employee's own manager)",
    isOffered: true,
    conductedByNotOwnManager: true,
    responses: "Offered and accepted. Feedback centred on workload and tooling.",
    status: "Filed",
    signOff: {
      preparedBy: {
        name: "HR Admin",
        role: "hr_admin",
        userId: "hr",
        signedAt: "2025-02-27 10:00",
      },
    },
    createdAt: "2025-02-27",
  },
];

export const INITIAL_FINAL_ENTITLEMENTS: FinalEntitlements[] = [
  {
    id: "fe-001",
    reference: "E2S-MW-HR21-FE-2025-2501",
    entityId: "E2S-MW",
    employeeId: "E2S-058",
    employeeName: "Former Staff (contract expiry)",
    isDeathCase: false,
    finalSalary: 920000,
    accruedLeavePayment: 138000,
    otherEntitlements: 0,
    totalPayable: 1058000,
    deductions: 120000,
    netPayable: 938000,
    deductionApproved: true,
    deductionApprovedBy: "Executive Director",
    deductionReason: "Recovery of unretired cash advance.",
    currency: "MWK",
    status: "Executed",
    signOff: {
      preparedBy: {
        name: "HR Admin",
        role: "hr_admin",
        userId: "hr",
        signedAt: "2025-02-28 09:00",
      },
      decidedBy: {
        name: "Executive Director",
        role: "executive_director",
        userId: "exed",
        decision: "Approved",
        signedAt: "2025-02-28 11:00",
        comments: "Deduction approved with reason on file.",
      },
    },
    createdAt: "2025-02-28",
  },
];

export const INITIAL_ID_CARDS: IdCardRecordHR25[] = [
  {
    id: "id25-001",
    reference: "E2S-MW-HR25-2025-2501",
    entityId: "E2S-MW",
    employeeId: "E2S-058",
    employeeName: "Former Staff (contract expiry)",
    action: "Return",
    cardType: "Staff ID Card",
    date: "2025-02-28",
    isClearanceTask: true,
    status: "Filed",
    signOff: {
      preparedBy: {
        name: "HR Admin",
        role: "hr_admin",
        userId: "hr",
        signedAt: "2025-02-28 09:00",
      },
    },
    createdAt: "2025-02-28",
  },
];

export const INITIAL_POLICY_AMENDMENTS: PolicyAmendmentHR26[] = [
  {
    id: "pa26-001",
    reference: "E2S-MW-HR26-2025-2601",
    entityId: "E2S-MW",
    policyId: "pol-001",
    policyTitle: "HR Manual & Code of Conduct",
    currentVersion: "v3.2",
    newVersion: "v3.3",
    amendmentSummary: "Updated remote-work section and added safeguarding reporting route.",
    approvedBy: "Executive Director",
    approvalDate: "2025-07-10",
    triggersReAcknowledgement: true,
    status: "Approved",
    signOff: {
      preparedBy: {
        name: "HR Admin",
        role: "hr_admin",
        userId: "hr",
        signedAt: "2025-07-08 09:00",
      },
      decidedBy: {
        name: "Executive Director",
        role: "executive_director",
        userId: "exed",
        decision: "Approved",
        signedAt: "2025-07-10 14:00",
        comments: "New version published — re-acknowledgement required for all staff.",
      },
    },
    createdAt: "2025-07-08",
  },
];

export const BENEFIT_AMOUNTS: {
  type: "Funeral Assistance" | "Wedding Gift";
  amount: number;
  currency: "MWK";
}[] = [
  { type: "Funeral Assistance", amount: 100000, currency: "MWK" },
  { type: "Wedding Gift", amount: 100000, currency: "MWK" },
];

export const ACTING_ALLOWANCE_PCT = 0.75;
export const ACTING_MIN_WORKING_DAYS = 15;
export const ACTING_MAX_MONTHS = 6;
export const APPEAL_DAYS = 3;

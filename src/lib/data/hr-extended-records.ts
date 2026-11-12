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

export const INITIAL_PERFORMANCE_REVIEWS: PerformanceReviewHR12[] = [];

export const INITIAL_PIPS: PerformanceImprovementPlanHR13[] = [];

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

export const INITIAL_STAFF_BENEFITS: StaffBenefitHR20[] = [];

export const INITIAL_PAYROLL_RUNS: PayrollRunHR21[] = [];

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

export const INITIAL_SEPARATIONS: SeparationClearanceHR22[] = [];

export const INITIAL_HANDOVER_NOTES: HandoverNotesHR23[] = [];

export const INITIAL_EXIT_INTERVIEWS: ExitInterviewHR24[] = [];

export const INITIAL_FINAL_ENTITLEMENTS: FinalEntitlements[] = [];

export const INITIAL_ID_CARDS: IdCardRecordHR25[] = [];

export const INITIAL_POLICY_AMENDMENTS: PolicyAmendmentHR26[] = [];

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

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
];

export const INITIAL_INVESTIGATION_CASES: InvestigationCaseHR15[] = [
];

export const INITIAL_DISCIPLINARY_OUTCOMES: DisciplinaryOutcomeHR16[] = [
];

export const INITIAL_DISCIPLINARY_APPEALS: DisciplinaryAppealHR17[] = [
];

export const INITIAL_SAFETY_INCIDENTS: SafetyIncidentHR18[] = [
];

export const INITIAL_ACTING_APPOINTMENTS: ActingAppointmentHR19[] = [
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

import { LegalEntityId, StandardWorkflowStatus, SignOffBlock } from "./master-workflow";

/* ============================================================== */
/* PERFORMANCE (HR 12 – HR 13)                                      */
/* ============================================================== */

/** HR 12 — Performance Review and Coaching Record */
export interface PerformanceReviewHR12 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  department: string;
  reviewerId: string;
  reviewerName: string;
  reviewCycle: string;
  reviewDate: string;
  employeeSection: string;
  supervisorSection: string;
  coachingNotes: string;
  nextManagerSignedOff: boolean;
  nextManagerSignedBy?: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 13 — Performance Improvement Plan */
export type PIPStatus = "Draft" | "Achieved" | "Extended" | "Not Achieved";

export interface PIPMilestone {
  id: string;
  label: string;
  dueDate: string;
  achieved: boolean;
}

export interface PerformanceImprovementPlanHR13 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  sourceReviewRef: string;
  performanceGaps: string;
  improvementGoals: string;
  supportProvided: string;
  reviewStartDate: string;
  reviewEndDate: string;
  milestones: PIPMilestone[];
  outcome: PIPStatus;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* GRIEVANCE & DISCIPLINE (HR 14 – HR 17)                          */
/* ============================================================== */

/** HR 14 — Grievance or Misconduct Report (confidential) */
export interface GrievanceReportHR14 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  reporterId: string;
  reporterName: string;
  subjectEmployeeId: string;
  subjectEmployeeName: string;
  allegationCategory: string;
  allegationSummary: string;
  incidentDate: string;
  isConfidential: boolean;
  legalHold: boolean;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 15 — Investigation and Disciplinary Case */
export interface EvidenceAttachment {
  id: string;
  name: string;
  contradictsAllegation: boolean;
}

export interface InvestigationCaseHR15 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  appointingAuthorityName: string;
  investigatorId: string;
  investigatorName: string;
  conflictCheckRecorded: boolean;
  interimMeasures: string;
  interimMeasuresAuthorizedBy: string;
  evidenceAttachments: EvidenceAttachment[];
  allegationCommunicatedDate: string;
  responseDueDate: string;
  legalHold: boolean;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 16 — Disciplinary Outcome */
export interface DisciplinaryOutcomeHR16 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  caseRef: string;
  employeeId: string;
  employeeName: string;
  decision: string;
  decisionMakerId: string;
  decisionMakerName: string;
  outcomeLetterTemplate: string;
  letterGenerated: boolean;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 17 — Disciplinary Appeal */
export type AppealOutcome = "Pending" | "Upheld" | "Overturned" | "Varied";

export interface DisciplinaryAppealHR17 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  caseRef: string;
  employeeId: string;
  employeeName: string;
  outcomeRef: string;
  decisionReceivedDate: string;
  appealDeadline: string;
  appealSubmittedDate: string;
  appealReason: string;
  appealAuthorityId: string;
  appealAuthorityName: string;
  conflictRecordedBeforeDecision: boolean;
  outcome: AppealOutcome;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* INCIDENTS, ACTING & BENEFITS (HR 18 – HR 20)                    */
/* ============================================================== */

/** HR 18 — Safety and Security Incident */
export interface SafetyFollowUpAction {
  id: string;
  action: string;
  owner: string;
  done: boolean;
}

export interface SafetyIncidentHR18 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  reporterId: string;
  reporterName: string;
  incidentDate: string;
  location: string;
  description: string;
  severity: "Minor" | "Serious" | "Critical";
  followUpActions: SafetyFollowUpAction[];
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 19 — Acting Appointment Authorization */
export interface ActingAppointmentHR19 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  actingRoleId: string;
  actingRoleTitle: string;
  ownSalary: number;
  higherRoleSalary: number;
  salaryCurrency: "MWK" | "USD";
  allowanceMethod: string;
  allowanceAmount: number;
  startDate: string;
  endDate: string;
  durationWorkingDays: number;
  durationValid: boolean;
  financeReviewed: boolean;
  adminReviewed: boolean;
  edApproved: boolean;
  edApprovedBy?: string;
  approvalRightsGranted: boolean;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 20 — Staff Benefit Payment */
export type BenefitType = "Funeral Assistance" | "Wedding Gift";

export interface StaffBenefitHR20 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  benefitType: BenefitType;
  amount: number;
  currency: "MWK" | "USD";
  eligibilityVerified: boolean;
  eligibilityVerifiedBy?: string;
  approverDecision: "Pending" | "Approved" | "Declined";
  approverName?: string;
  paymentVoucherRef?: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* PAYROLL (HR 21)                                                  */
/* ============================================================== */

export interface PayrollLine {
  id: string;
  employeeId: string;
  employeeName: string;
  grossSalary: number;
  actingAllowance: number;
  bonus: number;
  benefitPayment: number;
  overtime: number;
  deductions: number;
  absenceAdjustment: number;
  netPay: number;
}

export interface PayrollChecklistItem {
  id: string;
  label: string;
  done: boolean;
  doneBy?: string;
}

/** HR 21 — Monthly Payroll */
export interface PayrollRunHR21 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  payPeriod: string;
  preparedById: string;
  preparedByName: string;
  reviewedById?: string;
  reviewedByName?: string;
  approvedById?: string;
  approvedByName?: string;
  releasedById?: string;
  releasedByName?: string;
  lines: PayrollLine[];
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
  currency: "MWK" | "USD";
  checklist: PayrollChecklistItem[];
  payslipsPublished: boolean;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 21 — Payroll Reconciliation */
export interface PayrollReconciliation {
  gross: number;
  deductions: number;
  net: number;
  netEqualsBankPayments: boolean;
  openingLiability: number;
  charge: number;
  remittance: number;
  closingLiability: number;
}

/* ============================================================== */
/* EXIT (HR 22 – HR 26)                                             */
/* ============================================================== */

export type SeparationReason =
  "Resignation" | "Contract Expiry" | "Termination" | "Retirement" | "Death" | "Other";

export interface ClearanceTask {
  id: string;
  label: string;
  owner: string;
  done: boolean;
}

/** HR 22 — Separation and Clearance */
export interface SeparationClearanceHR22 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  reason: SeparationReason;
  effectiveDate: string;
  isDeathCase: boolean;
  authorizedRepresentative?: string;
  authorityReference?: string;
  clearanceTasks: ClearanceTask[];
  outstandingAdvances: number;
  accessDisabled: boolean;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 23 — Handover Notes */
export interface HandoverNotesHR23 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  receiverId: string;
  receiverName: string;
  notes: string;
  template: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 24 — Exit Interview */
export interface ExitInterviewHR24 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  interviewerId: string;
  interviewerName: string;
  isOffered: boolean;
  conductedByNotOwnManager: boolean;
  responses: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 21 (part 2) — Final Entitlements */
export interface FinalEntitlements {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  isDeathCase: boolean;
  authorizedRepresentative?: string;
  authorityReference?: string;
  finalSalary: number;
  accruedLeavePayment: number;
  otherEntitlements: number;
  totalPayable: number;
  deductions: number;
  netPayable: number;
  deductionApproved: boolean;
  deductionApprovedBy?: string;
  deductionReason?: string;
  currency: "MWK" | "USD";
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 25 — Identity and Business Card Register */
export interface IdCardRecordHR25 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  action: "Issue" | "Replace" | "Return";
  cardType: string;
  date: string;
  isClearanceTask: boolean;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 26 — Policy Review and Amendment */
export interface PolicyAmendmentHR26 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  policyId: string;
  policyTitle: string;
  currentVersion: string;
  newVersion: string;
  amendmentSummary: string;
  approvedBy: string;
  approvalDate: string;
  triggersReAcknowledgement: boolean;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

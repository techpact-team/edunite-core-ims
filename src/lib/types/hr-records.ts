import { LegalEntityId, StandardWorkflowStatus, SignOffBlock } from "./master-workflow";

/* ============================================================== */
/* HIRE FLOW TYPES (HR 01 – HR 05)                                 */
/* ============================================================== */

export type Gender = "Male" | "Female" | "Other";

/** HR 01 — Employee Information */
export interface EmployeeInformationHR01 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  staffId: string;
  fullName: string;
  dateOfBirth?: string;
  nationalId?: string;
  gender: Gender;
  personalEmail: string;
  phone: string;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelationship: string;
  jobTitle: string;
  department: string;
  supervisorId?: string;
  supervisorName?: string;
  bankDetails: {
    bankName: string;
    accountNumber: string;
    accountName: string;
    branchSwift: string;
    verified: boolean;
    verifiedBy?: string;
    verifiedAt?: string;
  };
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 02 — Employment Contract & Renewal */
export type ContractType = "Fixed Term" | "Open Ended" | "Internship" | "Consultancy";

export interface EmploymentContractHR02 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  contractType: ContractType;
  startDate: string;
  endDate?: string;
  position: string;
  department: string;
  salaryCurrency: "MWK" | "USD";
  grossSalary: number;
  requiredTerms: {
    jobTitle: boolean;
    remuneration: boolean;
    startDate: boolean;
    endDate: boolean;
    noticePeriod: boolean;
    duties: boolean;
    placeOfWork: boolean;
  };
  templateRef: string;
  allTermsFilled: boolean;
  reminderDays90: boolean;
  reminderDays60: boolean;
  reminderDays30: boolean;
  edSigned: boolean;
  edSignedBy?: string;
  edSignedAt?: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 03 — Policy Acknowledgement */
export interface PolicyAcknowledgementHR03 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  policyId: string;
  policyTitle: string;
  policyVersion: string;
  employeeId: string;
  employeeName: string;
  acknowledged: boolean;
  acknowledgedAt?: string;
  status: "Acknowledged" | "Pending";
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 04 — Induction Checklist */
export interface InductionTask {
  id: string;
  label: string;
  ownerRole: "HR" | "Finance" | "Lead Admin" | "Supervisor";
  done: boolean;
  doneBy?: string;
  doneAt?: string;
}

export interface InductionChecklistHR04 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  startDate: string;
  tasks: InductionTask[];
  progressPct: number;
  completed: boolean;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 05 — Probation Review */
export type ProbationOutcome = "Confirmed" | "Extended" | "Ended";

export interface ProbationReviewHR05 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  reviewDate: string;
  supervisorCompleted: boolean;
  supervisorCompletedBy?: string;
  outcome: ProbationOutcome;
  notes: string;
  hrConfirmed: boolean;
  hrConfirmedBy?: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* ATTENDANCE & OVERTIME (HR 06 – HR 08)                            */
/* ============================================================== */

/** HR 06 — Attendance and Absence Register */
export type AttendanceStatus =
  | "Present"
  | "Absent - Unapproved"
  | "Absent - Approved Leave"
  | "Late"
  | "Remote"
  | "Field Work"
  | "Public Holiday"
  | "Weekend";

export interface AttendanceRecordHR06 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  department: string;
  date: string;
  status: AttendanceStatus;
  arrivalTime?: string;
  recordedBy: string;
  flagged: boolean;
  notes?: string;
  createdAt: string;
}

/** HR 07 — Overtime Authorization & Time Off */
export interface OvertimeRequestHR07 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  date: string;
  startTime: string;
  endTime: string;
  hoursRequested: number;
  hoursApproved: number;
  reason: string;
  supervisorAuthorized: boolean;
  supervisorAuthorizedBy?: string;
  actualHoursLogged: number;
  actualHoursVerified: boolean;
  compTimeEarned: number;
  compTimeConversionRate: number;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

export interface CompTimeOffRequest {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  date: string;
  hoursRequested: number;
  balanceBefore: number;
  balanceAfter: number;
  approved: boolean;
  approvedBy?: string;
  status: StandardWorkflowStatus;
  createdAt: string;
}

/** HR 08 — Flexible Working Request */
export interface FlexibleWorkRequestHR08 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  requestedArrangement: string;
  reason: string;
  requestedStartDate: string;
  supervisorDecision: "Approved" | "Not Approved" | "Pending";
  supervisorDecisionBy?: string;
  supervisorDecisionNotes?: string;
  hrRecorded: boolean;
  hrRecordedBy?: string;
  reviewDate: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* LEAVE (HR 09 – HR 11)                                           */
/* ============================================================== */

export type LeaveType =
  | "Annual"
  | "Maternity"
  | "Paternity"
  | "Bereavement"
  | "Wedding"
  | "Sick"
  | "Compensatory"
  | "Other Authorized";

export type CountingBasis = "Working Days" | "Calendar Days" | "Weeks";

export interface LeaveTypeConfig {
  type: LeaveType;
  yearlyEntitlement: number;
  countingBasis: CountingBasis;
  requiresNoticeDays: number;
  requiresMedicalCertificate: boolean;
  canCarryForward: boolean;
}

export interface PublicHoliday {
  date: string;
  name: string;
}

export type LeaveDecision = "Approved" | "Revised dates approved" | "Not approved";

export interface LeaveRequestHR09 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  department: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  expectedReturnDate: string;
  totalDays: number;
  reason: string;
  contactDuringLeave: string;
  coveringColleagueId: string;
  coveringColleagueName: string;
  handoverNotes: string;
  supportingDocAttached: boolean;
  balanceBefore: number;
  balanceAfter: number;
  checksPassed: {
    noticeMet: boolean;
    balanceSufficient: boolean;
    noOverlap: boolean;
    coveringColleagueAvailable: boolean;
    teamShareOK: boolean;
    notBlockedDate: boolean;
  };
  noticeUrgentExplanation?: string;
  coveringColleagueAccepted: boolean;
  supervisorDecision: LeaveDecision;
  supervisorDecisionBy?: string;
  supervisorDecisionReason?: string;
  additionalApproverRequired: boolean;
  additionalApproverDecision?: "Approved" | "Not approved";
  additionalApproverBy?: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** HR 10 — Leave Register */
export interface LeaveRegisterEntryHR10 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  leaveRequestRef: string;
  employeeId: string;
  employeeName: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  totalDays: number;
  balanceBefore: number;
  balanceAfter: number;
  corrected: boolean;
  correctionReason?: string;
  createdAt: string;
}

/** HR 11 — Extended / Recurring Sick Leave Review (restricted) */
export interface ExtendedSickLeaveReviewHR11 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  employeeId: string;
  employeeName: string;
  totalSickDays: number;
  reviewTriggered: boolean;
  reviewDate: string;
  hrNotes: string;
  medicalCertificateOnFile: boolean;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* SETTINGS                                                        */
/* ============================================================== */

export interface HRSettings {
  leaveTypes: LeaveTypeConfig[];
  publicHolidays: PublicHoliday[];
  maxTeamShareAbsentPct: number;
  blockedDates: string[];
  sickLeaveReviewThresholdDays: number;
  compTimeConversionRate: number;
  annualLeaveMinNoticeDays: number;
  contractReminderDays: [number, number, number];
}

/* ============================================================== */
/* NOTIFICATION HELPERS                                            */
/* ============================================================== */

export interface NotificationSpec {
  trigger: string;
  recipients: string[];
  subject: string;
  body: string;
  relatedRef: string;
}

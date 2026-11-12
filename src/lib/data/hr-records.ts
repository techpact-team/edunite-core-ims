import type {
  EmployeeInformationHR01,
  EmploymentContractHR02,
  PolicyAcknowledgementHR03,
  InductionChecklistHR04,
  ProbationReviewHR05,
  AttendanceRecordHR06,
  OvertimeRequestHR07,
  FlexibleWorkRequestHR08,
  LeaveRequestHR09,
  LeaveRegisterEntryHR10,
  ExtendedSickLeaveReviewHR11,
  HRSettings,
} from "../types/hr-records";

export const HR_SETTINGS: HRSettings = {
  leaveTypes: [
    {
      type: "Annual",
      yearlyEntitlement: 25,
      countingBasis: "Working Days",
      requiresNoticeDays: 7,
      requiresMedicalCertificate: false,
      canCarryForward: true,
    },
    {
      type: "Maternity",
      yearlyEntitlement: 84,
      countingBasis: "Calendar Days",
      requiresNoticeDays: 30,
      requiresMedicalCertificate: true,
      canCarryForward: false,
    },
    {
      type: "Paternity",
      yearlyEntitlement: 5,
      countingBasis: "Working Days",
      requiresNoticeDays: 3,
      requiresMedicalCertificate: false,
      canCarryForward: false,
    },
    {
      type: "Bereavement",
      yearlyEntitlement: 3,
      countingBasis: "Calendar Days",
      requiresNoticeDays: 0,
      requiresMedicalCertificate: false,
      canCarryForward: false,
    },
    {
      type: "Wedding",
      yearlyEntitlement: 2,
      countingBasis: "Calendar Days",
      requiresNoticeDays: 7,
      requiresMedicalCertificate: false,
      canCarryForward: false,
    },
    {
      type: "Sick",
      yearlyEntitlement: 30,
      countingBasis: "Calendar Days",
      requiresNoticeDays: 0,
      requiresMedicalCertificate: true,
      canCarryForward: false,
    },
    {
      type: "Compensatory",
      yearlyEntitlement: 0,
      countingBasis: "Working Days",
      requiresNoticeDays: 3,
      requiresMedicalCertificate: false,
      canCarryForward: false,
    },
    {
      type: "Other Authorized",
      yearlyEntitlement: 10,
      countingBasis: "Working Days",
      requiresNoticeDays: 7,
      requiresMedicalCertificate: false,
      canCarryForward: false,
    },
  ],
  publicHolidays: [
    { date: "2025-01-01", name: "New Year's Day" },
    { date: "2025-03-03", name: "Martyrs' Day" },
    { date: "2025-07-06", name: "Independence Day" },
    { date: "2025-12-25", name: "Christmas Day" },
    { date: "2025-12-26", name: "Boxing Day" },
  ],
  maxTeamShareAbsentPct: 30,
  blockedDates: ["2025-12-31", "2025-06-30"],
  sickLeaveReviewThresholdDays: 3,
  compTimeConversionRate: 1.5,
  annualLeaveMinNoticeDays: 7,
  contractReminderDays: [90, 60, 30],
};

export const INITIAL_EMPLOYEE_INFORMATION: EmployeeInformationHR01[] = [];

export const INITIAL_EMPLOYMENT_CONTRACTS: EmploymentContractHR02[] = [];

export const INITIAL_POLICY_ACKS: PolicyAcknowledgementHR03[] = [];

export const INITIAL_INDUCTION: InductionChecklistHR04[] = [];

export const INITIAL_PROBATION: ProbationReviewHR05[] = [];

export const INITIAL_ATTENDANCE: AttendanceRecordHR06[] = [];

export const INITIAL_OVERTIME: OvertimeRequestHR07[] = [];

export const INITIAL_FLEX_WORK: FlexibleWorkRequestHR08[] = [];

export const INITIAL_LEAVE_REQUESTS: LeaveRequestHR09[] = [];

export const INITIAL_LEAVE_REGISTER: LeaveRegisterEntryHR10[] = [];

export const INITIAL_SICK_LEAVE_REVIEWS: ExtendedSickLeaveReviewHR11[] = [];

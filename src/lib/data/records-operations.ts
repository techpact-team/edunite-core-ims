import {
  EmployeeDocument,
  LeaveRequest,
  FinancialRequest,
  ProcurementRequisition,
  ProjectGrant,
  AssetRecord,
  GrievanceCase,
  SystemNotification,
  AuditTrailLog,
} from "../ims-types";

// The IMS starts with no pre-seeded records. All records are created by
// users through the application workflows and persisted in the backend.
// Empty arrays keep the type shapes stable for the store initialiser.

export const INITIAL_EMPLOYEE_DOCS: EmployeeDocument[] = [];

export const INITIAL_LEAVE_REQUESTS: LeaveRequest[] = [];

export const INITIAL_FINANCIAL_REQUESTS: FinancialRequest[] = [];

export const INITIAL_PROCUREMENT: ProcurementRequisition[] = [];

export const INITIAL_PROJECTS: ProjectGrant[] = [];

export const INITIAL_ASSETS: AssetRecord[] = [];

export const INITIAL_GRIEVANCES: GrievanceCase[] = [];

export const INITIAL_NOTIFICATIONS: SystemNotification[] = [];

export const INITIAL_AUDIT_LOGS: AuditTrailLog[] = [];

import {
  UserAccount,
  Department,
  PolicyDocument,
  EmployeeDocument,
  ProfileChangeRequest,
  LeaveRequest,
  GrievanceCase,
  FinancialRequest,
  ProcurementRequisition,
  ProjectGrant,
  AssetRecord,
  SystemNotification,
  AuditTrailLog,
  FileAttachment,
} from "./ims-types";

import { INITIAL_USERS, INITIAL_DEPARTMENTS, INITIAL_POLICIES } from "./data/users-policies";
import {
  INITIAL_EMPLOYEE_DOCS,
  INITIAL_LEAVE_REQUESTS,
  INITIAL_FINANCIAL_REQUESTS,
  INITIAL_PROCUREMENT,
  INITIAL_PROJECTS,
  INITIAL_ASSETS,
  INITIAL_GRIEVANCES,
  INITIAL_NOTIFICATIONS,
  INITIAL_AUDIT_LOGS,
} from "./data/records-operations";

const STORAGE_KEY = "edunite2serve_ims_state_v2";

export interface IMSState {
  currentUserId: string;
  users: UserAccount[];
  departments: Department[];
  policies: PolicyDocument[];
  employeeDocs: EmployeeDocument[];
  profileChangeRequests: ProfileChangeRequest[];
  leaveRequests: LeaveRequest[];
  financialRequests: FinancialRequest[];
  procurementRequisitions: ProcurementRequisition[];
  projects: ProjectGrant[];
  assets: AssetRecord[];
  grievances: GrievanceCase[];
  notifications: SystemNotification[];
  auditLogs: AuditTrailLog[];
  attachments: FileAttachment[];
}

export function getInitialState(): IMSState {
  if (typeof window === "undefined") {
    return {
      currentUserId: "usr-06", // Default to Employee Emmanuel Baraka for self-service preview
      users: INITIAL_USERS,
      departments: INITIAL_DEPARTMENTS,
      policies: INITIAL_POLICIES,
      employeeDocs: INITIAL_EMPLOYEE_DOCS,
      profileChangeRequests: [
        {
          id: "pcr-01",
          employeeId: "E2S-006",
          employeeName: "Emmanuel Baraka",
          fieldName: "Phone Number",
          oldValue: "+254 700 123 456",
          newValue: "+254 766 006 006",
          reason: "Updated to current official Safaricom field line",
          submittedAt: "2025-03-20 14:10",
          status: "Approved" as const,
          reviewedBy: "Sarah Achieng (HR Lead)",
          reviewedAt: "2025-03-21 09:15",
          reviewNotes: "Verified with department supervisor.",
        },
      ],
      leaveRequests: INITIAL_LEAVE_REQUESTS,
      financialRequests: INITIAL_FINANCIAL_REQUESTS,
      procurementRequisitions: INITIAL_PROCUREMENT,
      projects: INITIAL_PROJECTS,
      assets: INITIAL_ASSETS,
      grievances: INITIAL_GRIEVANCES,
      notifications: INITIAL_NOTIFICATIONS,
      auditLogs: INITIAL_AUDIT_LOGS,
      attachments: [],
    };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.attachments)) parsed.attachments = [];
      return parsed;
    }
  } catch (e) {
    console.error("Failed to read IMS storage", e);
  }

  const fresh: IMSState = {
    currentUserId: "usr-06",
    users: INITIAL_USERS,
    departments: INITIAL_DEPARTMENTS,
    policies: INITIAL_POLICIES,
    employeeDocs: INITIAL_EMPLOYEE_DOCS,
    profileChangeRequests: [
      {
        id: "pcr-01",
        employeeId: "E2S-006",
        employeeName: "Emmanuel Baraka",
        fieldName: "Phone Number",
        oldValue: "+254 700 123 456",
        newValue: "+254 766 006 006",
        reason: "Updated to current official Safaricom field line",
        submittedAt: "2025-03-20 14:10",
        status: "Approved" as const,
        reviewedBy: "Sarah Achieng (HR Lead)",
        reviewedAt: "2025-03-21 09:15",
        reviewNotes: "Verified with department supervisor.",
      },
    ],
    leaveRequests: INITIAL_LEAVE_REQUESTS,
    financialRequests: INITIAL_FINANCIAL_REQUESTS,
    procurementRequisitions: INITIAL_PROCUREMENT,
    projects: INITIAL_PROJECTS,
    assets: INITIAL_ASSETS,
    grievances: INITIAL_GRIEVANCES,
    notifications: INITIAL_NOTIFICATIONS,
    auditLogs: INITIAL_AUDIT_LOGS,
    attachments: [],
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  } catch (err) {
    console.error("Failed to write initial state", err);
  }

  return fresh;
}

export function saveState(state: IMSState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error("Failed to save IMS state", err);
  }
}

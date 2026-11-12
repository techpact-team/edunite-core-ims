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
  ManagementDecision,
  DelegationOfAuthority,
  COIDeclaration,
  StrategicObjective,
  WorkPlanActivity,
  RiskItem,
  SafeguardingReport,
  ComplianceObligation,
  Announcement,
  ServiceRequest,
  SupplierContract,
  ProjectMilestone,
  AssetMaintenance,
  OrgSettings,
  EmployeeIdConfig,
  ManagedUser,
  RoleDefinition,
  EmailTemplate,
  EmailLog,
} from "./ims-types";

import { INITIAL_USERS } from "./data/users";
import { INITIAL_DEPARTMENTS } from "./data/departments";
import { INITIAL_POLICIES } from "./data/policies";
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
import {
  INITIAL_DECISIONS,
  INITIAL_DELEGATIONS,
  INITIAL_COI_DECLARATIONS,
  INITIAL_STRATEGIC_OBJECTIVES,
  INITIAL_WORK_PLANS,
  INITIAL_RISKS,
  INITIAL_SAFEGUARDING,
  INITIAL_COMPLIANCE,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_SERVICE_REQUESTS,
  INITIAL_SUPPLIER_CONTRACTS,
  INITIAL_PROJECT_MILESTONES,
  INITIAL_ASSET_MAINTENANCE,
} from "./data/org-governance";
import {
  INITIAL_ORG_SETTINGS,
  INITIAL_EMPLOYEE_ID_CONFIG,
  buildInitialManagedUsers,
  INITIAL_ROLE_DEFINITIONS,
  INITIAL_EMAIL_TEMPLATES,
  INITIAL_EMAIL_LOGS,
} from "./data/admin-settings";

const STORAGE_KEY = "edunite2serve_ims_state_v3";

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
  // Organisational governance, strategy, risk & compliance
  decisions: ManagementDecision[];
  delegations: DelegationOfAuthority[];
  coiDeclarations: COIDeclaration[];
  strategicObjectives: StrategicObjective[];
  workPlans: WorkPlanActivity[];
  risks: RiskItem[];
  safeguarding: SafeguardingReport[];
  compliance: ComplianceObligation[];
  announcements: Announcement[];
  serviceRequests: ServiceRequest[];
  supplierContracts: SupplierContract[];
  projectMilestones: ProjectMilestone[];
  assetMaintenance: AssetMaintenance[];
  // Superadmin Control Centre — org settings, user mgmt, roles, email
  orgSettings: OrgSettings;
  employeeIdConfig: EmployeeIdConfig;
  managedUsers: ManagedUser[];
  roleDefinitions: RoleDefinition[];
  emailTemplates: EmailTemplate[];
  emailLogs: EmailLog[];
}

function governanceDefaults() {
  return {
    decisions: INITIAL_DECISIONS,
    delegations: INITIAL_DELEGATIONS,
    coiDeclarations: INITIAL_COI_DECLARATIONS,
    strategicObjectives: INITIAL_STRATEGIC_OBJECTIVES,
    workPlans: INITIAL_WORK_PLANS,
    risks: INITIAL_RISKS,
    safeguarding: INITIAL_SAFEGUARDING,
    compliance: INITIAL_COMPLIANCE,
    announcements: INITIAL_ANNOUNCEMENTS,
    serviceRequests: INITIAL_SERVICE_REQUESTS,
    supplierContracts: INITIAL_SUPPLIER_CONTRACTS,
    projectMilestones: INITIAL_PROJECT_MILESTONES,
    assetMaintenance: INITIAL_ASSET_MAINTENANCE,
  };
}

function adminDefaults() {
  return {
    orgSettings: INITIAL_ORG_SETTINGS,
    employeeIdConfig: INITIAL_EMPLOYEE_ID_CONFIG,
    managedUsers: buildInitialManagedUsers(),
    roleDefinitions: INITIAL_ROLE_DEFINITIONS,
    emailTemplates: INITIAL_EMAIL_TEMPLATES,
    emailLogs: INITIAL_EMAIL_LOGS,
  };
}

export function getInitialState(): IMSState {
  if (typeof window === "undefined") {
    return {
      currentUserId: "usr-30", // Default to FARM STEW Coordinator Emmanuel Baraka for self-service preview
      users: INITIAL_USERS,
      departments: INITIAL_DEPARTMENTS,
      policies: INITIAL_POLICIES,
      employeeDocs: INITIAL_EMPLOYEE_DOCS,
      profileChangeRequests: [
        {
          id: "pcr-01",
          employeeId: "E2S-030",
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
      ...governanceDefaults(),
      ...adminDefaults(),
    };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.attachments)) parsed.attachments = [];
      // Backfill new governance slices for older persisted states
      const defaults = governanceDefaults();
      for (const key of Object.keys(defaults) as (keyof typeof defaults)[]) {
        if (!Array.isArray(parsed[key])) parsed[key] = defaults[key];
      }
      // Backfill admin slices (non-array scalars handled individually)
      const admin = adminDefaults();
      if (!parsed.orgSettings) parsed.orgSettings = admin.orgSettings;
      if (!parsed.employeeIdConfig) parsed.employeeIdConfig = admin.employeeIdConfig;
      if (!Array.isArray(parsed.managedUsers)) parsed.managedUsers = admin.managedUsers;
      if (!Array.isArray(parsed.roleDefinitions)) parsed.roleDefinitions = admin.roleDefinitions;
      if (!Array.isArray(parsed.emailTemplates)) parsed.emailTemplates = admin.emailTemplates;
      if (!Array.isArray(parsed.emailLogs)) parsed.emailLogs = admin.emailLogs;
      return parsed as IMSState;
    }
  } catch (e) {
    console.error("Failed to read IMS storage", e);
  }

  const fresh: IMSState = {
    currentUserId: "usr-30",
    users: INITIAL_USERS,
    departments: INITIAL_DEPARTMENTS,
    policies: INITIAL_POLICIES,
    employeeDocs: INITIAL_EMPLOYEE_DOCS,
    profileChangeRequests: [
      {
        id: "pcr-01",
        employeeId: "E2S-030",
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
    ...governanceDefaults(),
    ...adminDefaults(),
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

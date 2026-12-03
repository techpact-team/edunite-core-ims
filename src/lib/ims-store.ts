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
  HRForm,
  HRFormResponse,
  MealPlan,
  MealIndicator,
  MealMonitoringRecord,
  MealEvaluationRecord,
  MealLearningRecord,
  MealReport,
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

// NOTE: the IMS shell used to hydrate itself from a localStorage snapshot on
// every load. That stale local cache was the "fallback" users landed on after
// login — it shadowed the real Cloud session and showed the previous user's
// dashboard instead of the freshly-resolved one. Dashboards (Executive, VLC,
// HR, Staff) are driven by live EMIS records via Supabase, so the persisted
// fallback is no longer needed. getInitialState now always returns a fresh
// state and saveState is a no-op; identity and data come from the DB.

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
  // HR Form Builder — no-code custom forms
  hrForms: HRForm[];
  hrFormResponses: HRFormResponse[];
  // MEAL — Monitoring, Evaluation, Accountability & Learning
  mealPlans: MealPlan[];
  mealMonitoringRecords: MealMonitoringRecord[];
  mealEvaluationRecords: MealEvaluationRecord[];
  mealLearningRecords: MealLearningRecord[];
  mealReports: MealReport[];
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
  const fresh: IMSState = {
    // No demo persona is selected by default. The authenticated Cloud
    // session resolves the active identity via AuthSync; until then the
    // shell renders a neutral guest placeholder (see ims-context) instead
    // of falling back to a demo person.
    currentUserId: "",
    users: INITIAL_USERS,
    departments: INITIAL_DEPARTMENTS,
    policies: INITIAL_POLICIES,
    employeeDocs: INITIAL_EMPLOYEE_DOCS,
    profileChangeRequests: [],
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
    hrForms: [],
    hrFormResponses: [],
    mealPlans: [],
    mealMonitoringRecords: [],
    mealEvaluationRecords: [],
    mealLearningRecords: [],
    mealReports: [],
  };

  // Dashboards are driven by live EMIS records, not a localStorage snapshot.
  // Always return a fresh state so a stale local cache never shadows the
  // signed-in Cloud session on login.
  return fresh;
}

export function saveState(_state: IMSState) {
  // No-op: persistence removed. The IMS shell is driven by live EMIS records
  // via Supabase; a localStorage fallback is no longer needed or wanted.
  return;
}

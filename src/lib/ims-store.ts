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

const STORAGE_KEY = "edunite2serve_ims_state_v4";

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

  if (typeof window === "undefined") return fresh;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.users)) parsed.users = fresh.users;
      if (!Array.isArray(parsed.departments)) parsed.departments = fresh.departments;
      if (!Array.isArray(parsed.policies)) parsed.policies = fresh.policies;
      if (!Array.isArray(parsed.employeeDocs)) parsed.employeeDocs = fresh.employeeDocs;
      if (!Array.isArray(parsed.profileChangeRequests)) parsed.profileChangeRequests = [];
      if (!Array.isArray(parsed.leaveRequests)) parsed.leaveRequests = fresh.leaveRequests;
      if (!Array.isArray(parsed.financialRequests))
        parsed.financialRequests = fresh.financialRequests;
      if (!Array.isArray(parsed.procurementRequisitions))
        parsed.procurementRequisitions = fresh.procurementRequisitions;
      if (!Array.isArray(parsed.projects)) parsed.projects = fresh.projects;
      if (!Array.isArray(parsed.assets)) parsed.assets = fresh.assets;
      if (!Array.isArray(parsed.grievances)) parsed.grievances = fresh.grievances;
      if (!Array.isArray(parsed.notifications)) parsed.notifications = fresh.notifications;
      if (!Array.isArray(parsed.auditLogs)) parsed.auditLogs = fresh.auditLogs;
      if (!Array.isArray(parsed.attachments)) parsed.attachments = [];
      if (!Array.isArray(parsed.hrForms)) parsed.hrForms = [];
      if (!Array.isArray(parsed.hrFormResponses)) parsed.hrFormResponses = [];
      if (!Array.isArray(parsed.mealPlans)) parsed.mealPlans = [];
      if (!Array.isArray(parsed.mealMonitoringRecords)) parsed.mealMonitoringRecords = [];
      if (!Array.isArray(parsed.mealEvaluationRecords)) parsed.mealEvaluationRecords = [];
      if (!Array.isArray(parsed.mealLearningRecords)) parsed.mealLearningRecords = [];
      if (!Array.isArray(parsed.mealReports)) parsed.mealReports = [];
      // Backfill new governance slices for older persisted states
      const defaults = governanceDefaults();
      for (const key of Object.keys(defaults) as (keyof typeof defaults)[]) {
        if (!Array.isArray(parsed[key])) parsed[key] = defaults[key];
      }
      // Backfill admin slices (non-array scalars handled individually)
      const admin = adminDefaults();
      if (!parsed.orgSettings) parsed.orgSettings = admin.orgSettings;
      if (!parsed.employeeIdConfig) parsed.employeeIdConfig = admin.employeeIdConfig;
      if (!Array.isArray(parsed.managedUsers)) {
        parsed.managedUsers = admin.managedUsers;
      } else {
        // Strip out the test users Lusungu Mhango and John Chepe
        parsed.managedUsers = parsed.managedUsers.filter(
          (u: any) =>
            u.email !== "luspermhango@gmail.com" &&
            u.email !== "john.vlc@farmstew.org" &&
            u.email !== "lusungu@edunite2serve.org" &&
            u.staffId !== "E2S-0001" &&
            u.staffId !== "E2S-0002" &&
            u.staffId !== "E2S-0003",
        );
      }
      if (!Array.isArray(parsed.roleDefinitions)) parsed.roleDefinitions = admin.roleDefinitions;
      if (!Array.isArray(parsed.emailTemplates)) parsed.emailTemplates = admin.emailTemplates;
      if (!Array.isArray(parsed.emailLogs)) parsed.emailLogs = admin.emailLogs;
      return parsed as IMSState;
    }
  } catch (e) {
    console.error("Failed to read IMS storage", e);
  }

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

import {
  OrgSettings,
  EmployeeIdConfig,
  ManagedUser,
  RoleDefinition,
  EmailTemplate,
  EmailLog,
} from "../ims-types";
import { INITIAL_USERS } from "./users";
import { INITIAL_DEPARTMENTS } from "./departments";

export const INITIAL_ORG_SETTINGS: OrgSettings = {
  name: "Edunite2Serve",
  tagline: "Enterprise for Wholeness",
  logoUrl:
    "https://vibe.filesafe.space/1794402760003288526/attachments/e77fc155-ec50-48a8-9745-7e57155f01f8.jpg",
  // Physical address is not yet confirmed — left blank for the administrator to verify.
  address: "",
  officialEmail: "info@edunite2serve.org",
  // Telephone number is not yet confirmed — left blank for the administrator to verify.
  phone: "",
  website: "https://edunite2serve.org",
  // Registration number is not yet confirmed — left blank for the administrator to verify.
  registrationNo: "",
  // Operating country is not yet confirmed — left blank for the administrator to verify.
  country: "",
  timezone: "Africa/Blantyre",
  dateFormat: "DD MMM YYYY",
  // Reporting currency is not yet confirmed — left blank for the administrator to verify.
  currency: "",
  emailSignature:
    "Edunite2Serve — Enterprise for Wholeness\nThis message is confidential and intended solely for the addressee.",
};

export const INITIAL_EMPLOYEE_ID_CONFIG: EmployeeIdConfig = {
  prefix: "E2S",
  useDeptPrefix: false,
  digits: 4,
  nextSequence: 1,
  reuseAfterDeparture: false,
};

/** Managed-user roster starts empty. Accounts are created by the
 *  administrator through the User Management panel. */
export function buildInitialManagedUsers(): ManagedUser[] {
  return [];
}

export const INITIAL_ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    id: "role-admin",
    name: "system_admin",
    description:
      "Superadmin — full technical configuration and user & access management. Does not receive business approval authority.",
    active: true,
    archived: false,
    isSystem: true,
    moduleAccess: ["all:view", "all:manage", "users:manage", "settings:manage", "assets:manage"],
    workflowAccess: [],
    dataAccess: ["organisation-wide"],
    userCount: 0,
  },
  {
    id: "role-exec",
    name: "executive_director",
    description:
      "Executive Lead / CEO — organisation-wide oversight and final financial approval under the approved authority matrix.",
    active: true,
    archived: false,
    isSystem: true,
    moduleAccess: ["dashboard:view", "finance:approve", "hr:view", "reports:view"],
    workflowAccess: ["approve", "reject", "return"],
    dataAccess: ["organisation-wide"],
    userCount: 0,
  },
  {
    id: "role-lead-admin",
    name: "lead_admin",
    description:
      "Lead Admin — operations administration, departmental coordination and consolidated reporting.",
    active: true,
    archived: false,
    isSystem: true,
    moduleAccess: ["operations:manage", "reports:view", "departments:view"],
    workflowAccess: ["review", "return"],
    dataAccess: ["organisation-wide"],
    userCount: 0,
  },
  {
    id: "role-pa",
    name: "personal_assistant",
    description:
      "Personal Assistant to Executive Lead — scheduling, correspondence and action tracking. Does not inherit Executive Director approval authority.",
    active: true,
    archived: false,
    isSystem: true,
    moduleAccess: ["executive-support:view", "calendar:manage", "meetings:manage"],
    workflowAccess: [],
    dataAccess: ["executive-support"],
    userCount: 0,
  },
  {
    id: "role-coo",
    name: "coo",
    description:
      "COO — operations, HR administration and compliance management. Holds confidential HR permissions that remain separately configurable.",
    active: true,
    archived: false,
    isSystem: true,
    moduleAccess: [
      "hr:manage",
      "contracts:manage",
      "compliance:manage",
      "policies:manage",
      "operations:manage",
    ],
    workflowAccess: ["review", "validate", "approve", "return"],
    dataAccess: ["department", "restricted-confidential", "organisation-wide"],
    userCount: 0,
  },
  {
    id: "role-finance-admin",
    name: "finance_admin",
    description:
      "Finance Admin — releases approved payments, posts journals and manages accounting period controls.",
    active: true,
    archived: false,
    isSystem: true,
    moduleAccess: ["finance:manage", "payments:release", "journals:post", "periods:lock"],
    workflowAccess: ["execute", "release", "post", "lock"],
    dataAccess: ["organisation-wide"],
    userCount: 0,
  },
  {
    id: "role-mgmt-fin",
    name: "management_finance",
    description:
      "Finance Management — reviews and approves finance records, budgets and reconciliations before management approval.",
    active: true,
    archived: false,
    isSystem: true,
    moduleAccess: ["finance:review", "budget:manage", "reports:view"],
    workflowAccess: ["review", "approve", "recommend"],
    dataAccess: ["organisation-wide"],
    userCount: 0,
  },
  {
    id: "role-staff-fin",
    name: "staff_finance",
    description:
      "Finance Staff — prepares vouchers and processes payments after authorisation. Cannot approve own transactions.",
    active: true,
    archived: false,
    isSystem: true,
    moduleAccess: ["finance:create", "payments:process"],
    workflowAccess: ["submit", "process", "reconcile"],
    dataAccess: ["own", "department"],
    userCount: 0,
  },
  {
    id: "role-reviewer",
    name: "independent_reviewer",
    description:
      "Independent Reviewer — independent review of finance, segregation of duties and access reviews.",
    active: true,
    archived: false,
    isSystem: true,
    moduleAccess: ["finance:review", "audit:view", "reports:view"],
    workflowAccess: ["review"],
    dataAccess: ["organisation-wide-readonly"],
    userCount: 0,
  },
  {
    id: "role-employee",
    name: "employee",
    description:
      "Employee / Intern — staff self-service: own profile, documents, policies, requests and notifications.",
    active: true,
    archived: false,
    isSystem: true,
    moduleAccess: ["self-service:view", "policies:view"],
    workflowAccess: ["submit"],
    dataAccess: ["own"],
    userCount: 0,
  },
  {
    id: "role-procurement",
    name: "procurement_officer",
    description:
      "Procurement Officer — manages requisitions, suppliers, quotations and procurement workflow.",
    active: true,
    archived: false,
    isSystem: true,
    moduleAccess: ["procurement:manage", "suppliers:manage"],
    workflowAccess: ["submit", "review", "recommend"],
    dataAccess: ["department", "organisation-wide"],
    userCount: 0,
  },
  {
    id: "role-auditor",
    name: "auditor",
    description:
      "External Auditor — read-only, time-limited access to authorised records and audit evidence.",
    active: true,
    archived: false,
    isSystem: true,
    moduleAccess: ["audit:view", "reports:view"],
    workflowAccess: [],
    dataAccess: ["organisation-wide-readonly"],
    userCount: 0,
  },
  {
    id: "role-partner",
    name: "partner",
    description:
      "Partner — external partner with access to their own grant award and report submission only.",
    active: true,
    archived: false,
    isSystem: true,
    moduleAccess: ["grants:own", "reports:submit"],
    workflowAccess: ["submit"],
    dataAccess: ["own-grant"],
    userCount: 0,
  },
];

export const INITIAL_EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: "tpl-invite",
    category: "Account Invitation",
    subject: "Your Edunite2Serve IMS account is ready",
    body: "Hello {{name}},\n\nAn account has been created for you on the Edunite2Serve Integrated Management System. Use the secure link below to set your password and sign in.\n\n{{link}}\n\nIf you did not expect this invitation, please disregard this email.\n\nEdunite2Serve — Enterprise for Wholeness",
    enabled: true,
  },
  {
    id: "tpl-activate",
    category: "Account Activation",
    subject: "Your Edunite2Serve account is now active",
    body: "Hello {{name}},\n\nYour account on the Edunite2Serve IMS has been activated. You may now sign in with your credentials.\n\nEdunite2Serve — Enterprise for Wholeness",
    enabled: true,
  },
  {
    id: "tpl-suspend",
    category: "Account Suspension",
    subject: "Your Edunite2Serve account has been suspended",
    body: "Hello {{name}},\n\nYour access to the Edunite2Serve IMS has been suspended pending review. Please contact your administrator.\n\nEdunite2Serve — Enterprise for Wholeness",
    enabled: true,
  },
  {
    id: "tpl-reset",
    category: "Password Reset",
    subject: "Reset your Edunite2Serve IMS password",
    body: "Hello {{name}},\n\nA password reset was requested for your account. Use the secure link below to choose a new password. This link expires shortly.\n\n{{link}}\n\nIf you did not request this, you can safely ignore this email.\n\nEdunite2Serve — Enterprise for Wholeness",
    enabled: true,
  },
  {
    id: "tpl-role",
    category: "Role / Department Assignment",
    subject: "Your Edunite2Serve role has been updated",
    body: "Hello {{name}},\n\nYour role and/or department assignment on the Edunite2Serve IMS has been updated. Please review your dashboard after signing in.\n\nEdunite2Serve — Enterprise for Wholeness",
    enabled: true,
  },
  {
    id: "tpl-approval",
    category: "Approval Request",
    subject: "A request awaits your approval — Edunite2Serve IMS",
    body: "Hello {{name}},\n\nA request ({{ref}}) requires your review and approval. Please sign in to the IMS to take action.\n\nEdunite2Serve — Enterprise for Wholeness",
    enabled: true,
  },
  {
    id: "tpl-decision",
    category: "Request Decision",
    subject: "Update on your request {{ref}} — Edunite2Serve IMS",
    body: "Hello {{name}},\n\nYour request {{ref}} has been {{decision}}. Sign in to the IMS to view details and any comments.\n\nEdunite2Serve — Enterprise for Wholeness",
    enabled: true,
  },
  {
    id: "tpl-announce",
    category: "Organisational Announcement",
    subject: "Edunite2Serve announcement: {{title}}",
    body: "Hello {{name}},\n\n{{body}}\n\nSign in to the IMS for full details.\n\nEdunite2Serve — Enterprise for Wholeness",
    enabled: true,
  },
];

export const INITIAL_EMAIL_LOGS: EmailLog[] = [];

export { INITIAL_DEPARTMENTS };

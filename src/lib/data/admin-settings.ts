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
  address: "Nairobi, Kenya",
  officialEmail: "info@edunite2serve.org",
  phone: "+254 700 000 000",
  website: "https://edunite2serve.org",
  registrationNo: "NGO/REG/0001",
  country: "Kenya",
  timezone: "Africa/Nairobi (EAT, UTC+3)",
  dateFormat: "DD MMM YYYY",
  currency: "USD",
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
      "Lead Administrator — full technical configuration and user & access management. Does not receive business approval authority.",
    active: true,
    moduleAccess: ["all:view", "all:manage", "users:manage", "settings:manage"],
    workflowAccess: [],
    dataAccess: ["organisation-wide"],
    userCount: 0,
  },
  {
    id: "role-exec",
    name: "executive_director",
    description:
      "Executive Lead — organisation-wide oversight and final financial approval under the approved authority matrix.",
    active: true,
    moduleAccess: ["dashboard:view", "finance:approve", "hr:view", "reports:view"],
    workflowAccess: ["approve", "reject", "return"],
    dataAccess: ["organisation-wide"],
    userCount: 0,
  },
  {
    id: "role-hr",
    name: "hr_admin",
    description:
      "HR Administrator — employee records, contracts, leave, cases and profile approvals.",
    active: true,
    moduleAccess: ["hr:manage", "contracts:manage", "policies:manage"],
    workflowAccess: ["review", "validate", "approve"],
    dataAccess: ["department", "restricted-confidential"],
    userCount: 0,
  },
  {
    id: "role-admin-fin",
    name: "admin_finance",
    description:
      "Finance Manager — budget, compliance and financial review before management approval.",
    active: true,
    moduleAccess: ["finance:review", "budget:manage", "suppliers:manage"],
    workflowAccess: ["review", "recommend"],
    dataAccess: ["department", "organisation-wide"],
    userCount: 0,
  },
  {
    id: "role-staff-fin",
    name: "staff_finance",
    description:
      "Finance Officer — prepare vouchers and process payments after authorisation. Cannot approve own transactions.",
    active: true,
    moduleAccess: ["finance:create", "payments:process"],
    workflowAccess: ["submit", "process", "reconcile"],
    dataAccess: ["own", "department"],
    userCount: 0,
  },
  {
    id: "role-mgmt-fin",
    name: "management_finance",
    description:
      "Financial Reviewer — review financial reports and recommend to the Executive Director.",
    active: true,
    moduleAccess: ["finance:review", "reports:view"],
    workflowAccess: ["review", "recommend"],
    dataAccess: ["organisation-wide"],
    userCount: 0,
  },
  {
    id: "role-supervisor",
    name: "supervisor",
    description:
      "Department Head / Supervisor — oversee assigned employees and review their requests.",
    active: true,
    moduleAccess: ["hr:view", "requests:review"],
    workflowAccess: ["review", "approve", "return"],
    dataAccess: ["assigned-employees"],
    userCount: 0,
  },
  {
    id: "role-employee",
    name: "employee",
    description:
      "Staff Self-Service — own profile, documents, policies, requests and notifications.",
    active: true,
    moduleAccess: ["self-service:view", "policies:view"],
    workflowAccess: ["submit"],
    dataAccess: ["own"],
    userCount: 0,
  },
  {
    id: "role-auditor",
    name: "auditor",
    description: "Compliance Reviewer — read-only access to authorised records and audit evidence.",
    active: true,
    moduleAccess: ["audit:view", "reports:view"],
    workflowAccess: [],
    dataAccess: ["organisation-wide-readonly"],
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

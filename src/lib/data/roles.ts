import type { UserRole } from "../ims-types";

/**
 * The 13 approved active system access roles for Edunite2Serve.
 *
 * Legacy roles (platform_admin, board, hr_admin, line_manager, supervisor,
 * grant_owner, asset_custodian, compliance_officer, admin_finance) remain in
 * the UserRole union so historical records, audit trails and approval evidence
 * stay valid, but they are NOT offered as new assignable login roles.
 */
export const APPROVED_ROLES: {
  value: UserRole;
  label: string;
  description: string;
}[] = [
  {
    value: "system_admin",
    label: "Superadmin",
    description:
      "System-wide technical administration, user & access management. Does not receive business approval authority.",
  },
  {
    value: "executive_director",
    label: "Executive Lead / CEO",
    description:
      "Organisation-wide oversight and final financial approval under the approved authority matrix.",
  },
  {
    value: "lead_admin",
    label: "Lead Admin",
    description: "Operations administration, departmental coordination and consolidated reporting.",
  },
  {
    value: "personal_assistant",
    label: "Personal Assistant to Executive Lead",
    description:
      "Executive scheduling, correspondence and action tracking. Does not inherit Executive Director approval authority.",
  },
  {
    value: "coo",
    label: "COO",
    description:
      "Operations, HR administration and compliance management. Holds confidential HR permissions that remain separately configurable.",
  },
  {
    value: "finance_admin",
    label: "Finance Admin",
    description:
      "Releases approved payments, posts journals and manages accounting period controls.",
  },
  {
    value: "management_finance",
    label: "Finance Management",
    description:
      "Reviews and approves finance records, budgets and reconciliations before management approval.",
  },
  {
    value: "staff_finance",
    label: "Finance Staff",
    description:
      "Prepares finance records, vouchers and payments after authorisation. Cannot approve own transactions.",
  },
  {
    value: "independent_reviewer",
    label: "Independent Reviewer",
    description: "Independent review of finance, segregation of duties and access reviews.",
  },
  {
    value: "employee",
    label: "Employee / Intern",
    description:
      "Staff self-service: own profile, documents, policies, requests and notifications.",
  },
  {
    value: "procurement_officer",
    label: "Procurement Officer",
    description: "Manages requisitions, suppliers, quotations and procurement workflow.",
  },
  {
    value: "auditor",
    label: "External Auditor",
    description: "Read-only, time-limited access to authorised records and audit evidence.",
  },
  {
    value: "partner",
    label: "Partner",
    description:
      "External partner with access to their own grant award and report submission only.",
  },
  {
    value: "regional_field_trainer",
    label: "Regional Field Trainer",
    description:
      "Records training sessions, success stories and corrected issues in the field, and reports to the National Coordinator.",
  },
  {
    value: "national_coordinator",
    label: "National Coordinator",
    description:
      "Receives and reviews Regional Field Trainer reports and messages. (Receiving dashboard configured separately.)",
  },
];

/** Role options for the user-management dropdowns (approved roles only). */
export const ROLE_OPTIONS = APPROVED_ROLES.map((r) => ({
  value: r.value,
  label: r.label,
}));

/** Human-readable label for any role (approved or legacy). */
export function roleLabel(role: UserRole): string {
  const approved = APPROVED_ROLES.find((r) => r.value === role);
  if (approved) return approved.label;
  // Legacy roles — descriptive labels for historical display.
  const legacy: Record<string, string> = {
    platform_admin: "Platform Admin (legacy)",
    board: "Board Member (legacy)",
    hr_admin: "HR Admin (legacy, now COO)",
    line_manager: "Line Manager (legacy)",
    supervisor: "Supervisor (legacy)",
    grant_owner: "Project / Grant Owner (legacy)",
    asset_custodian: "Asset Custodian (legacy)",
    compliance_officer: "Compliance Officer (legacy, now COO)",
    admin_finance: "Admin Finance (legacy)",
  };
  return legacy[role] ?? role.replace(/_/g, " ");
}

/**
 * Assignable responsibilities that do not require a separate login role.
 * Attached to a user's record rather than their system role.
 */
export type Responsibility = "Project Owner" | "Grant Owner" | "Asset Custodian" | "Supervisor";

export const RESPONSIBILITY_OPTIONS: Responsibility[] = [
  "Project Owner",
  "Grant Owner",
  "Asset Custodian",
  "Supervisor",
];

/** Permission levels configurable per role. */
export const PERMISSION_LEVELS = [
  "view",
  "create",
  "edit",
  "submit",
  "review",
  "approve",
  "execute",
  "export",
  "manage",
  "archive",
] as const;

export type PermissionLevel = (typeof PERMISSION_LEVELS)[number];

/**
 * Roles that count as HR administration access (COO + Superadmin).
 * Replaces the old `role === "hr_admin"` checks.
 */
export function isHRAdmin(role: UserRole): boolean {
  return role === "coo" || role === "system_admin" || role === "hr_admin";
}

/**
 * Roles that count as compliance administration access (COO + Superadmin).
 * Replaces the old `role === "compliance_officer"` checks.
 */
export function isComplianceAdmin(role: UserRole): boolean {
  return role === "coo" || role === "system_admin" || role === "compliance_officer";
}

/** Roles with finance module access. */
export function isFinanceRole(role: UserRole): boolean {
  return (
    role === "finance_admin" ||
    role === "management_finance" ||
    role === "staff_finance" ||
    role === "executive_director" ||
    role === "independent_reviewer" ||
    role === "admin_finance"
  );
}

/** Supervisor-equivalent roles (managed via reporting relationships). */
export function isSupervisorRole(role: UserRole): boolean {
  return (
    role === "supervisor" ||
    role === "line_manager" ||
    role === "coo" ||
    role === "lead_admin" ||
    role === "executive_director"
  );
}

import type { UserRole } from "./ims-types";

/**
 * Maps an authenticated user's role to their default landing tab in the IMS
 * shell. Used for role-based dashboard redirection after login.
 *
 * Only Superadmin has unrestricted access across the whole application; every
 * other role lands on the workspace appropriate to their duties.
 */
export function dashboardTabForRole(role: UserRole): string {
  switch (role) {
    case "system_admin":
    case "platform_admin":
      return "admin-settings";
    case "executive_director":
    case "board":
      return "exec-overview";
    case "hr_admin":
      return "hr-module";
    case "admin_finance":
    case "finance_admin":
      return "finance-module";
    case "management_finance":
      return "finance-module";
    case "staff_finance":
      return "finance-module";
    case "independent_reviewer":
      return "audit-logs";
    case "supervisor":
    case "line_manager":
      return "my-tasks";
    case "procurement_officer":
      return "procurement";
    case "asset_custodian":
      return "grants-assets";
    case "compliance_officer":
      return "audit-logs";
    case "auditor":
      return "audit-logs";
    case "grant_owner":
      return "grants-assets";
    case "partner":
      return "grants-assets";
    case "employee":
    default:
      return "self-service";
  }
}

/** Human-readable dashboard label for the welcome header. */
export function dashboardLabelForRole(role: UserRole): string {
  switch (role) {
    case "system_admin":
    case "platform_admin":
      return "System Administration Dashboard";
    case "executive_director":
      return "Executive Dashboard";
    case "board":
      return "Board Oversight Dashboard";
    case "hr_admin":
      return "HR Dashboard";
    case "admin_finance":
    case "finance_admin":
      return "Finance Administration Dashboard";
    case "management_finance":
      return "Finance Management Dashboard";
    case "staff_finance":
      return "Finance Preparation Dashboard";
    case "independent_reviewer":
      return "Independent Review Dashboard";
    case "supervisor":
    case "line_manager":
      return "Team Supervision Dashboard";
    case "procurement_officer":
      return "Procurement Dashboard";
    case "asset_custodian":
      return "Asset Dashboard";
    case "compliance_officer":
      return "Compliance Dashboard";
    case "auditor":
      return "Restricted Read-Only Audit Portal";
    case "grant_owner":
      return "Project and Grant Dashboard";
    case "partner":
      return "Partner Portal";
    case "employee":
    default:
      return "Personal Employee Dashboard";
  }
}

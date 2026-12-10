/**
 * Pre-configured role templates for the Super Admin role form.
 *
 * Selecting a preset auto-populates the permitted applications, allowed
 * actions, dashboard assignment, role name and description so the Super
 * Admin does not have to configure each field manually for common
 * organisational roles such as the Executive Director.
 */
export interface RolePreset {
  id: string;
  label: string;
  description: string;
  roleName: string;
  roleDescription: string;
  permittedApps: string[];
  allowedActions: string[];
  dashboardKey: string;
}

export const ROLE_PRESETS: RolePreset[] = [
  {
    id: "regular-staff",
    label: "Regular Staff (Employee Core)",
    description:
      "Daily digital attendance form with signature, Scope of Work, work plans, personal tasks, operational report submission to Lead, and leave requests.",
    roleName: "Staff Member",
    roleDescription:
      "Standard staff profile for operational work, attendance tracking, and personal reporting.",
    permittedApps: ["workflows", "hr"],
    allowedActions: ["view", "create", "edit"],
    dashboardKey: "staff-dashboard",
  },
  {
    id: "executive-director",
    label: "Executive Director (Executive Lead / CEO)",
    description:
      "Organisation-wide oversight, final financial approval, governance and executive decision-making.",
    roleName: "Executive Director",
    roleDescription:
      "Executive Lead / CEO — organisation-wide oversight and final financial approval under the approved authority matrix.",
    permittedApps: ["workflows", "hr", "finance", "governance", "audit"],
    allowedActions: ["view", "create", "edit", "approve", "export"],
    dashboardKey: "executive-dashboard",
  },
  {
    id: "regional-field-trainer",
    label: "Regional Field Trainer",
    description:
      "Field reporting: training sessions, success stories, corrected issues and reports to the National Coordinator.",
    roleName: "Regional Field Trainer",
    roleDescription:
      "Regional Field Trainer — documents field activities and reports to the configured National Coordinator.",
    permittedApps: [
      "rft-overview",
      "rft-training",
      "rft-stories",
      "rft-issues",
      "rft-reports",
      "rft-messages",
    ],
    allowedActions: ["view", "create", "edit", "submit"],
    dashboardKey: "regional_field_trainer",
  },
];

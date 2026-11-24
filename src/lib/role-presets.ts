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
];

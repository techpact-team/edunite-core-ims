/**
 * ExecutiveDepartmentDashboard — intentionally empty.
 *
 * All previous Executive dashboard content has been removed per request.
 * The component is retained (and exports the same props) so routing and
 * the Application Launcher continue to compile; it now renders nothing.
 */
export interface ExecutiveDepartmentDashboardProps {
  activeSection?:
    "overview" | "departments" | "submissions" | "tasks" | "escalations" | "org-reports";
  onSectionChange?: (
    section: "overview" | "departments" | "submissions" | "tasks" | "escalations" | "org-reports",
  ) => void;
}

export function ExecutiveDepartmentDashboard(_props: ExecutiveDepartmentDashboardProps = {}) {
  return null;
}

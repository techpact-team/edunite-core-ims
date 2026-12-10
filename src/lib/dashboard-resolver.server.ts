/**
 * Dashboard auto-resolution for staff invitation validation.
 *
 * When a staff directory record has no `dashboard_key`, we derive a sensible
 * default from the staff member's position and department instead of blocking
 * the invitation. The resolved dashboard is persisted back to the staff record
 * so subsequent sign-in routing and invitation attempts use it directly.
 *
 * This keeps role-to-dashboard associations automatic while preserving any
 * explicit dashboard a Super Admin has already configured.
 */

export interface ResolvedDashboard {
  dashboardKey: string;
  dashboardName: string;
}

const DEPT_DASHBOARD_MAP: Record<string, ResolvedDashboard> = {
  FD: { dashboardKey: "finance_processing", dashboardName: "Finance Processing Dashboard" },
  FIN: { dashboardKey: "finance_processing", dashboardName: "Finance Processing Dashboard" },
  FARM: { dashboardKey: "farm_stew_national_overview", dashboardName: "FARM STEW Programmes" },
  FS: { dashboardKey: "farm_stew_national_overview", dashboardName: "FARM STEW Programmes" },
  MDPT: { dashboardKey: "meal_overview", dashboardName: "MEAL Department Dashboard" },
  MEAL: { dashboardKey: "meal_overview", dashboardName: "MEAL Department Dashboard" },
  VLCD: { dashboardKey: "staff-dashboard", dashboardName: "Virtual Learning Community" },
  VLC: { dashboardKey: "staff-dashboard", dashboardName: "Virtual Learning Community" },
  EDU: {
    dashboardKey: "recruitment_ict_marketing_overview",
    dashboardName: "Edunite ICT & Marketing",
  },
  ICTM: {
    dashboardKey: "recruitment_ict_marketing_overview",
    dashboardName: "Edunite ICT & Marketing",
  },
  ENT: { dashboardKey: "enterprise_overview", dashboardName: "Enterprise Operations" },
  GH: { dashboardKey: "give_hope_operations", dashboardName: "Give-Hope Operations" },
  ADM: { dashboardKey: "operations_overview", dashboardName: "Operations Overview Dashboard" },
};

const DEFAULT_STAFF_DASHBOARD: ResolvedDashboard = {
  dashboardKey: "staff-dashboard",
  dashboardName: "Regular Staff Dashboard",
};

/**
 * Resolve a dashboard for a staff member based on position + department.
 * Pure function — does not touch the database.
 */
export function resolveDashboardForStaff(input: {
  position?: string | null;
  departmentCode?: string | null;
  staffId?: string | null;
}): ResolvedDashboard {
  const pos = (input.position || "").toLowerCase();

  if (pos.includes("executive") || pos.includes("ceo")) {
    return { dashboardKey: "executive-dashboard", dashboardName: "Executive Lead Dashboard" };
  }
  if (pos.includes("hr") || pos.includes("human")) {
    return { dashboardKey: "hr-module", dashboardName: "Human Resources Management" };
  }
  if (pos.includes("finance") && pos.includes("lead")) {
    return { dashboardKey: "finance-lead", dashboardName: "Finance Lead Dashboard" };
  }
  if (pos.includes("meal") && (pos.includes("lead") || pos.includes("coordinator"))) {
    return { dashboardKey: "meal_lead", dashboardName: "MEAL Lead Dashboard" };
  }
  if ((pos.includes("ict") || pos.includes("marketing")) && pos.includes("lead")) {
    return { dashboardKey: "ict_marketing_lead", dashboardName: "ICT & Marketing Lead Dashboard" };
  }
  if ((pos.includes("enrollment") || pos.includes("recruitment")) && pos.includes("lead")) {
    return {
      dashboardKey: "enrollment_recruitment_lead",
      dashboardName: "Enrollment & Recruitment Lead Dashboard",
    };
  }
  if (pos.includes("vlc") && pos.includes("lead")) {
    return { dashboardKey: "vlc_lead", dashboardName: "VLC Lead Dashboard" };
  }

  const dept = input.departmentCode || "";
  return DEPT_DASHBOARD_MAP[dept] ?? DEFAULT_STAFF_DASHBOARD;
}

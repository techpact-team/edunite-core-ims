import {
  LayoutDashboard,
  ListTodo,
  UserRound,
  FileText,
  Users,
  Wallet,
  ShoppingCart,
  Landmark,
  Building2,
  ShieldCheck,
  FolderKanban,
  Bell,
  Target,
  Network,
  Briefcase,
  Boxes,
  Clock,
  CreditCard,
  Banknote,
  TrendingUp,
  ArrowRight,
  Home,
} from "lucide-react";
import type { LauncherModule } from "./Navigation";
import { HR_APPS } from "./hr-apps";
import { EXEC_APPS } from "./exec-apps";
import { isHRAdmin, isComplianceAdmin, isFinanceRole, isSupervisorRole } from "../data/roles";
import type { UserAccount, UserRole } from "../ims-types";

/* ------------------------------------------------------------------ */
/* Module catalogue for the cube launcher. Each entry carries the      */
/* distinct colour used for its tile icon.                             */
/* ------------------------------------------------------------------ */
export const ALL_MODULES: LauncherModule[] = [
  {
    id: "staff-dashboard",
    label: "Staff Workspace",
    icon: Home,
    tile: "bg-[#008A65] text-white",
  },
  { id: "dashboard", label: "Operations", icon: LayoutDashboard, tile: "bg-brand text-white" },
  {
    id: "emis-workflows",
    label: "EMIS Workflows",
    icon: Users,
    tile: "bg-emerald-600 text-white",
  },
  { id: "my-tasks", label: "My Tasks", icon: ListTodo, tile: "bg-brand-cyan text-white" },
  { id: "self-service", label: "My Profile", icon: UserRound, tile: "bg-brand-green text-white" },
  { id: "policies", label: "Policies", icon: FileText, tile: "bg-brand-gold text-white" },
  { id: "pa-dashboard", label: "PA Desk", icon: Briefcase, tile: "bg-brand-gold text-white" },
  { id: "hr-workspace", label: "HR & People", icon: Users, tile: "bg-brand-magenta text-white" },
  { id: "finance-module", label: "Finance", icon: Wallet, tile: "bg-brand text-white" },
  {
    id: "procurement",
    label: "Procurement",
    icon: ShoppingCart,
    tile: "bg-brand-orange text-white",
  },
  {
    id: "grants-assets",
    label: "Grants & Assets",
    icon: Landmark,
    tile: "bg-brand-cyan text-white",
  },
  { id: "departments", label: "Departments", icon: Building2, tile: "bg-brand-green text-white" },
  { id: "forms", label: "Forms", icon: FolderKanban, tile: "bg-brand-gold text-white" },
  { id: "meal-module", label: "MEAL", icon: Target, tile: "bg-brand-purple text-white" },
  {
    id: "meal-lead",
    label: "MEAL Lead",
    icon: Target,
    tile: "bg-brand-purple text-white",
  },
  {
    id: "audit-logs",
    label: "Audit & Compliance",
    icon: ShieldCheck,
    tile: "bg-brand-magenta text-white",
  },
  { id: "notifications", label: "Notifications", icon: Bell, tile: "bg-brand-orange text-white" },
  {
    id: "reporting",
    label: "Reporting",
    icon: Network,
    tile: "bg-brand-purple text-white",
  },
  {
    id: "dept-performance",
    label: "Dept Performance",
    icon: TrendingUp,
    tile: "bg-brand-teal text-white",
  },
  {
    id: "cross-dept",
    label: "Cross-Dept",
    icon: ArrowRight,
    tile: "bg-brand-sky text-white",
  },
  {
    id: "vlc-lead",
    label: "VLC Lead",
    icon: Users,
    tile: "bg-brand-cyan text-white",
  },
];

/**
 * The nine approved Super Admin applications.
 */
export const SUPER_ADMIN_APPS: LauncherModule[] = [
  { id: "super-admin", label: "Overview", icon: LayoutDashboard, tile: "bg-brand text-white" },
  { id: "admin-users", label: "User Management", icon: Users, tile: "bg-brand-teal text-white" },
  {
    id: "admin-departments",
    label: "Departments & Roles",
    icon: Building2,
    tile: "bg-brand-sky text-white",
  },
  {
    id: "admin-org",
    label: "Organisation & Access",
    icon: ShieldCheck,
    tile: "bg-brand-deepgreen text-white",
  },
  {
    id: "admin-invitations",
    label: "Invitations & Notifications",
    icon: FolderKanban,
    tile: "bg-brand-gold text-white",
  },
  {
    id: "admin-security",
    label: "Security & Auditing",
    icon: ShieldCheck,
    tile: "bg-brand-magenta text-white",
  },
  {
    id: "admin-settings",
    label: "System Settings",
    icon: LayoutDashboard,
    tile: "bg-brand text-white",
  },
  {
    id: "admin-workflows",
    label: "Workflow Management",
    icon: FolderKanban,
    tile: "bg-brand-orange text-white",
  },
  {
    id: "admin-maintenance",
    label: "System Maintenance",
    icon: Briefcase,
    tile: "bg-brand-teal text-white",
  },
];

/**
 * Finance Applications catalogue for the launcher.
 */
export const FINANCE_APPS: LauncherModule[] = [
  { id: "finance-overview", label: "Overview", icon: Clock, tile: "bg-emerald-700 text-white" },
  { id: "finance-requests", label: "Requests", icon: FileText, tile: "bg-sky-600 text-white" },
  {
    id: "finance-approvals",
    label: "Approvals",
    icon: CreditCard,
    tile: "bg-amber-600 text-white",
  },
  { id: "finance-payments", label: "Payments", icon: Wallet, tile: "bg-teal-600 text-white" },
  { id: "finance-records", label: "Records", icon: Banknote, tile: "bg-purple-600 text-white" },
];

export function isSuperAdminRole(role: UserRole): boolean {
  const r = role as string;
  return (
    r === "system_admin" || r === "platform_admin" || r === "super_admin" || r === "superadmin"
  );
}

export function isExecutiveRole(role: UserRole): boolean {
  const r = role as string;
  return r === "executive_director" || r === "board" || r === "executive-dashboard";
}

export function isHRRole(role: UserRole): boolean {
  const r = role as string;
  return isHRAdmin(role) || r === "hr_lead" || r === "hr-workspace" || r === "hr-module";
}

export function isFinanceUser(
  role: UserRole,
  financeDesignation?: UserAccount["financeDesignation"],
): boolean {
  const r = role as string;
  return (
    isFinanceRole(role) ||
    Boolean(financeDesignation) ||
    r === "finance_overview_review" ||
    r === "finance_processing" ||
    r === "finance_support" ||
    r === "finance-module"
  );
}

export function isRegularStaffRole(
  role: UserRole,
  mealDesignation?: UserAccount["mealDesignation"],
  financeDesignation?: UserAccount["financeDesignation"],
): boolean {
  const r = role as string;
  if (mealDesignation || financeDesignation) return false;
  return (
    r === "employee" ||
    r === "staff-dashboard" ||
    r === "executive_support" ||
    r === "emis-workflows" ||
    r === "recruitment_ict_marketing_overview" ||
    r === "give_hope_operations"
  );
}

/**
 * Authoritative client-side view guard paired with database RLS & RPC checks.
 */
export function canAccessTab(
  tab: string,
  role: UserRole,
  mealDesignation?: UserAccount["mealDesignation"],
  financeDesignation?: UserAccount["financeDesignation"],
): boolean {
  const r = role as string;
  if (!tab) return false;
  if (tab === "unassigned") return true;
  if (r === "unassigned" || r === "suspended") return tab === "unassigned" || tab === "policies";

  const isSuperAdmin = isSuperAdminRole(role);
  const isExec = isExecutiveRole(role);
  const isHR = isHRRole(role);
  const isFinance = isFinanceUser(role, financeDesignation);
  const isVlcLead = r === "vlc_lead" || r === "vlc_overview";
  const isMealLead = mealDesignation === "lead" || r === "meal_lead";
  const isOpsLead =
    r === "coo" ||
    r === "lead_admin" ||
    r === "operations_overview" ||
    r === "farm_stew_national_overview";

  if (tab === "super-admin" || tab.startsWith("admin-")) {
    return isSuperAdmin;
  }
  if (tab.startsWith("exec-") || tab === "executive-dashboard") {
    return isExec || isSuperAdmin;
  }
  if (tab === "pa-dashboard") {
    return r === "personal_assistant" || isSuperAdmin;
  }
  if (tab === "vlc-lead") {
    return isVlcLead || isOpsLead || isSuperAdmin;
  }
  if (tab === "meal-lead") {
    return isMealLead || isSuperAdmin;
  }
  if (tab === "meal-module") {
    return Boolean(mealDesignation) || isMealLead || isOpsLead || isSuperAdmin;
  }
  if (tab === "hr-module" || tab === "hr-workspace" || tab.startsWith("hr-")) {
    return isHR;
  }
  if (tab === "finance-module" || tab.startsWith("finance-")) {
    return isFinance || isSuperAdmin;
  }
  if (tab === "procurement") {
    return r === "procurement_officer" || isFinance || isOpsLead || isSuperAdmin;
  }
  if (tab === "grants-assets") {
    return (
      r === "grant_owner" ||
      r === "asset_custodian" ||
      r === "partner" ||
      r === "enterprise_lead" ||
      isFinance ||
      isOpsLead ||
      isSuperAdmin
    );
  }
  if (tab === "audit-logs") {
    return (
      isComplianceAdmin(role) || r === "auditor" || r === "independent_reviewer" || isSuperAdmin
    );
  }
  if (tab === "departments" || tab === "dept-performance") {
    return isSupervisorRole(role) || isOpsLead || isVlcLead || isMealLead || isSuperAdmin;
  }
  if (tab === "operations" || tab === "dashboard" || tab === "emis-workflows") {
    return (
      isOpsLead ||
      isSuperAdmin ||
      r === "supervisor" ||
      r === "line_manager" ||
      r === "procurement_officer"
    );
  }
  if (tab === "my-tasks") {
    return !isRegularStaffRole(role, mealDesignation, financeDesignation);
  }
  if (
    tab === "staff-dashboard" ||
    tab === "staff-attendance" ||
    tab === "staff-sow" ||
    tab === "policies" ||
    tab === "notifications" ||
    tab === "self-service"
  ) {
    if (tab === "self-service" && isExec) {
      return false;
    }
    return r !== "auditor" && r !== "partner"
      ? true
      : tab === "policies" || tab === "notifications" || tab === "self-service";
  }
  if (tab === "reporting" || tab === "cross-dept" || tab === "forms") {
    return r !== "auditor" && r !== "partner";
  }
  return false;
}

/* ------------------------------------------------------------------ */
/* Role-based module visibility. Hiding a tile is presentation only —  */
/* backend permission enforcement remains authoritative.               */
/* ------------------------------------------------------------------ */
export function visibleModules(
  role: UserRole,
  mealDesignation?: UserAccount["mealDesignation"],
  financeDesignation?: UserAccount["financeDesignation"],
): LauncherModule[] {
  const r = role as string;
  if (isSuperAdminRole(role)) {
    return SUPER_ADMIN_APPS;
  }
  if (isExecutiveRole(role)) {
    return EXEC_APPS;
  }

  const modules: LauncherModule[] = [];
  const addModuleById = (id: string) => {
    const found = ALL_MODULES.find((m) => m.id === id);
    if (found && !modules.some((m) => m.id === id)) {
      modules.push(found);
    }
  };

  if (r === "unassigned" || r === "suspended") {
    addModuleById("policies");
    return modules;
  }

  if (r === "auditor" || r === "partner") {
    if (r === "auditor") addModuleById("audit-logs");
    if (r === "partner") addModuleById("grants-assets");
    addModuleById("policies");
    addModuleById("notifications");
    addModuleById("self-service");
    return modules;
  }

  // Regular Staff receive a minimal focused launcher (the 6 Staff apps are
  // shown when on staff-dashboard; outside it, only essential personal items).
  if (isRegularStaffRole(role, mealDesignation, financeDesignation)) {
    addModuleById("staff-dashboard");
    addModuleById("self-service");
    addModuleById("policies");
    addModuleById("cross-dept");
    addModuleById("notifications");
    return modules;
  }

  // Operational & Lead Roles — show primary desk + Staff Workspace (personal HR/attendance)
  if (
    r === "coo" ||
    r === "lead_admin" ||
    r === "operations_overview" ||
    r === "farm_stew_national_overview"
  ) {
    addModuleById("dashboard");
    addModuleById("emis-workflows");
  }
  if (r === "vlc_lead" || r === "vlc_overview") {
    addModuleById("vlc-lead");
  }
  if (r === "personal_assistant") {
    addModuleById("pa-dashboard");
  }
  if (isHRRole(role)) {
    addModuleById("hr-workspace");
  }
  if (isFinanceUser(role, financeDesignation)) {
    addModuleById("finance-module");
  }
  if (
    r === "procurement_officer" ||
    isFinanceUser(role, financeDesignation) ||
    r === "coo" ||
    r === "lead_admin"
  ) {
    addModuleById("procurement");
  }
  if (
    r === "grant_owner" ||
    r === "asset_custodian" ||
    r === "enterprise_lead" ||
    isFinanceUser(role, financeDesignation) ||
    r === "coo" ||
    r === "lead_admin"
  ) {
    addModuleById("grants-assets");
  }
  if (mealDesignation === "lead" || r === "meal_lead") {
    addModuleById("meal-lead");
  }
  if (r === "coo" || r === "lead_admin" || mealDesignation || r === "meal_lead") {
    addModuleById("meal-module");
  }
  if (isComplianceAdmin(role) || r === "independent_reviewer") {
    addModuleById("audit-logs");
  }
  if (
    isSupervisorRole(role) ||
    r === "coo" ||
    r === "lead_admin" ||
    r === "vlc_lead" ||
    r === "vlc_overview" ||
    mealDesignation === "lead" ||
    r === "meal_lead"
  ) {
    addModuleById("departments");
    addModuleById("dept-performance");
  }

  addModuleById("staff-dashboard");
  addModuleById("reporting");
  addModuleById("cross-dept");
  addModuleById("policies");
  addModuleById("self-service");
  addModuleById("notifications");

  return modules;
}

/**
 * Resolve the launcher modules for the current context.
 */
export function resolveLauncherModules(
  activeTab: string,
  role: UserRole,
  mealDesignation?: UserAccount["mealDesignation"],
  financeDesignation?: UserAccount["financeDesignation"],
): LauncherModule[] {
  const isFinanceContext = activeTab === "finance-module" || activeTab.startsWith("finance-");
  const isHRContext =
    activeTab === "hr-module" || activeTab === "hr-workspace" || activeTab.startsWith("hr-");
  const isExecRole = isExecutiveRole(role);
  const isSuperAdmin = isSuperAdminRole(role);

  if (isHRContext) {
    return [
      ...HR_APPS,
      isSuperAdmin
        ? {
            id: "super-admin",
            label: "System Admin",
            icon: Boxes,
            tile: "bg-slate-700 text-white",
          }
        : {
            id: "staff-dashboard",
            label: "Staff Workspace",
            icon: Home,
            tile: "bg-slate-700 text-white",
          },
    ];
  }

  if (isFinanceContext) {
    return [
      ...FINANCE_APPS,
      isSuperAdmin
        ? {
            id: "super-admin",
            label: "System Admin",
            icon: Boxes,
            tile: "bg-slate-700 text-white",
          }
        : {
            id: "staff-dashboard",
            label: "Staff Workspace",
            icon: Home,
            tile: "bg-slate-700 text-white",
          },
    ];
  }

  if (isExecRole) {
    return EXEC_APPS;
  }

  return visibleModules(role, mealDesignation, financeDesignation);
}

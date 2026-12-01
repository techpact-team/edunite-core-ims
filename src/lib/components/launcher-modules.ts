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
} from "lucide-react";
import type { LauncherModule } from "./Navigation";
import { HR_APPS } from "./hr-apps";
import { EXEC_APPS } from "./exec-apps";
import { isHRAdmin, isComplianceAdmin, isFinanceRole, isSupervisorRole } from "../data/roles";
import type { UserRole } from "../ims-types";

/* ------------------------------------------------------------------ */
/* Module catalogue for the cube launcher. Each entry carries the      */
/* distinct colour used for its tile icon (DHIS2-inspired).             */
/* ------------------------------------------------------------------ */
export const ALL_MODULES: LauncherModule[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, tile: "bg-brand text-white" },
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
  { id: "hr-module", label: "HR & People", icon: Users, tile: "bg-brand-magenta text-white" },
  { id: "hr-workspace", label: "HR workspace", icon: Users, tile: "bg-brand-magenta text-white" },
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
  // The standalone "executive-dashboard" tile has been removed: it duplicated
  // the ExecutiveDepartmentDashboard reached via the EXEC_APPS launcher tiles
  // (exec-overview, exec-leads, exec-reports, exec-tasks, exec-escalations,
  // exec-org-reports). Executive Leads no longer see a redundant tile.
];

/**
 * The nine approved Super Admin applications. These are the ONLY tiles shown in
 * the Super Admin launcher. Each maps to an existing working module rendered
 * inside the Super Admin Control Centre (see AppShell tab routing).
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
 * Finance Applications catalogue for the cube launcher.
 * Displayed when user is inside the Finance Dashboard.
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

/* ------------------------------------------------------------------ */
/* Role-based module visibility. Hiding a tile is presentation only —  */
/* backend permission enforcement remains authoritative.               */
/* ------------------------------------------------------------------ */
export function visibleModules(
  role: UserRole,
  mealDesignation?: "lead" | "monitor" | "collector" | "reviewer",
): LauncherModule[] {
  const isSuperAdmin = role === "system_admin" || role === "platform_admin";
  const isExecutiveLead =
    (role as string) === "executive_director" ||
    (role as string) === "board" ||
    (role as string) === "executive-dashboard";

  if (isSuperAdmin) {
    return SUPER_ADMIN_APPS;
  }

  // Executive Lead sees only the focused executive oversight applications —
  // not the operational department modules (Finance, Procurement, HR admin,
  // MEAL collection, etc.) which remain in their own authorized dashboards.
  if (isExecutiveLead) {
    return EXEC_APPS;
  }

  const modules: LauncherModule[] = [];

  const addModuleById = (id: string) => {
    const found = ALL_MODULES.find((m) => m.id === id);
    if (found && !modules.some((m) => m.id === id)) {
      modules.push(found);
    }
  };

  // Dashboard always
  addModuleById("dashboard");

  // EMIS Workflows — everyone
  addModuleById("emis-workflows");

  // VLC Lead dashboard — FARM STEW VLC department lead (dashboard_key vlc_lead
  // or vlc_overview, set by the auto-assignment migrations).
  if ((role as string) === "vlc_lead" || (role as string) === "vlc_overview") {
    addModuleById("vlc-lead");
  }

  // My Tasks — everyone with a workflow role
  addModuleById("my-tasks");

  // My Profile — everyone
  addModuleById("self-service");
  addModuleById("hr-workspace");

  // Policies — everyone (read-only)
  addModuleById("policies");

  // PA Desk — Personal Assistant to the Executive Lead
  if (role === "personal_assistant") {
    addModuleById("pa-dashboard");
  }

  // HR — HR administration (COO + legacy hr_admin)
  if (isHRAdmin(role)) addModuleById("hr-module");

  // Finance — finance roles
  if (isFinanceRole(role)) addModuleById("finance-module");

  // Procurement — procurement officer + finance roles + COO + lead admin
  if (
    role === "procurement_officer" ||
    isFinanceRole(role) ||
    role === "coo" ||
    role === "lead_admin"
  ) {
    addModuleById("procurement");
  }

  // Grants & Assets — grant owner, asset custodian, partner, finance, COO, lead admin
  if (
    role === "grant_owner" ||
    role === "asset_custodian" ||
    role === "partner" ||
    isFinanceRole(role) ||
    role === "coo" ||
    role === "lead_admin"
  ) {
    addModuleById("grants-assets");
  }

  // Departments — supervisors, leads, COO
  if (isSupervisorRole(role) || role === "coo" || role === "lead_admin") {
    addModuleById("departments");
  }

  // Forms — everyone
  addModuleById("forms");

  // MEAL — MEAL-designated staff, COO, lead admin
  if (role === "coo" || role === "lead_admin" || mealDesignation) {
    addModuleById("meal-module");
  }
  // MEAL Lead dashboard — MEAL Lead designation only
  if (mealDesignation === "lead") {
    addModuleById("meal-lead");
  }

  // Audit & Compliance — compliance admin, auditor, independent reviewer
  if (isComplianceAdmin(role) || role === "auditor" || role === "independent_reviewer") {
    addModuleById("audit-logs");
  }

  // Notifications — everyone
  addModuleById("notifications");

  // Reporting — everyone (all staff have HR + operational reporting obligations)
  addModuleById("reporting");

  // Departmental Performance — executive leadership, COO, lead admin
  if (isSupervisorRole(role) || role === "coo" || role === "lead_admin") {
    addModuleById("dept-performance");
  }

  // Cross-Department Coordination — everyone with a department can initiate
  addModuleById("cross-dept");

  return modules;
}

/**
 * Resolve the launcher modules for the current context.
 * Contexts: HR workspace, Finance dashboard, Executive dashboard, or default.
 */
export function resolveLauncherModules(
  activeTab: string,
  role: UserRole,
  mealDesignation?: "lead" | "monitor" | "collector" | "reviewer",
): LauncherModule[] {
  const isFinanceContext = activeTab === "finance-module" || activeTab.startsWith("finance-");
  const isHRContext = activeTab === "hr-module" || activeTab.startsWith("hr-");
  const r = role as string;
  const isExecRole = r === "executive_director" || r === "board" || r === "executive-dashboard";
  const isSuperAdmin = role === "system_admin" || role === "platform_admin";

  if (isHRContext) {
    return [
      ...HR_APPS,
      ...(isSuperAdmin
        ? [
            {
              id: "super-admin",
              label: "System Admin",
              icon: Boxes,
              tile: "bg-slate-700 text-white",
            },
          ]
        : []),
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
            id: "dashboard",
            label: "All Modules",
            icon: Boxes,
            tile: "bg-slate-700 text-white",
          },
    ];
  }

  if (isExecRole) {
    return EXEC_APPS;
  }

  return visibleModules(role, mealDesignation);
}

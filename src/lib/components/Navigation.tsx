import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useIMS, BRAND_LOGO_URL } from "../ims-context";
import { SystemNotification, LeaveRequest, FinancialRequest, UserRole } from "../ims-types";
import { isHRAdmin, isComplianceAdmin, isFinanceRole, isSupervisorRole } from "../data/roles";
import { displayNameFromEmail, initialsFromDisplayName } from "../display-name";
import {
  Bell,
  Boxes,
  LogOut,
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
  Settings,
  FolderKanban,
  Mail,
  Lock,
  Wrench,
  CheckCheck,
  X,
  Sun,
  Moon,
  Target,
  Clock,
  CalendarClock,
  CreditCard,
  Banknote,
  Network,
  Briefcase,
} from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | undefined;
}

/* ------------------------------------------------------------------ */
/* Module catalogue for the cube launcher. Each entry carries the      */
/* distinct colour used for its tile icon (DHIS2-inspired).             */
/* ------------------------------------------------------------------ */
interface LauncherModule {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Tailwind classes for the icon tile background + foreground. */
  tile: string;
  /** Optional sub-items (e.g. Organisation & Access Management). */
  children?: { id: string; label: string }[];
}

const ALL_MODULES: LauncherModule[] = [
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
    id: "executive-dashboard",
    label: "Executive Dashboard",
    icon: Briefcase,
    tile: "bg-brand-deepgreen text-white",
  },
];

/**
 * The nine approved Super Admin applications. These are the ONLY tiles shown in
 * the Super Admin launcher. Each maps to an existing working module rendered
 * inside the Super Admin Control Centre (see AppShell tab routing).
 */
const SUPER_ADMIN_APPS: LauncherModule[] = [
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
    icon: Mail,
    tile: "bg-brand-gold text-white",
  },
  {
    id: "admin-security",
    label: "Security & Auditing",
    icon: Lock,
    tile: "bg-brand-magenta text-white",
  },
  {
    id: "admin-settings",
    label: "System Settings",
    icon: Settings,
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
    icon: Wrench,
    tile: "bg-brand-teal text-white",
  },
];

/**
 * HR Applications catalogue for the cube launcher.
 * Displayed when user is inside the HR module.
 * Replaces the horizontal menu with the 4 HR applications:
 * Overview, People, Leave, and Attendance.
 */
const HR_APPS: LauncherModule[] = [
  { id: "hr-overview", label: "Overview", icon: Landmark, tile: "bg-brand-teal text-white" },
  { id: "hr-people", label: "People", icon: Users, tile: "bg-brand-deepgreen text-white" },
  { id: "hr-leave", label: "Leave", icon: Clock, tile: "bg-brand-orange text-white" },
  {
    id: "hr-attendance",
    label: "Attendance",
    icon: CalendarClock,
    tile: "bg-brand-sky text-white",
  },
];

/**
 * Finance Applications catalogue for the cube launcher.
 * Displayed when user is inside the Finance Dashboard.
 * Replaces the Super Admin / system applications with the 5 Finance operations:
 * Overview, Requests, Approvals, Payments, and Records.
 */
const FINANCE_APPS: LauncherModule[] = [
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
function visibleModules(
  role: UserRole,
  mealDesignation?: "lead" | "monitor" | "collector" | "reviewer",
): LauncherModule[] {
  const isSuperAdmin = role === "system_admin" || role === "platform_admin";

  if (isSuperAdmin) {
    // Super Admin sees exactly the nine approved administrative applications.
    // No operational/departmental tiles, no legacy duplicates.
    return SUPER_ADMIN_APPS;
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

  // Executive Dashboard — Executive Lead & Director
  if (role === "executive_director" || role === "board" || (role as string) === "executive_support") {
    addModuleById("executive-dashboard");
  }

  // EMIS Workflows — everyone
  addModuleById("emis-workflows");

  // My Tasks — everyone with a workflow role
  addModuleById("my-tasks");

  // My Profile — everyone
  addModuleById("self-service");
  addModuleById("hr-workspace");

  // Policies — everyone (read-only)
  addModuleById("policies");

  // HR — HR administration (COO + legacy hr_admin)
  if (isHRAdmin(role)) addModuleById("hr-module");

  // Finance — finance roles + ED
  if (isFinanceRole(role)) addModuleById("finance-module");

  // Procurement — procurement officer + finance roles + ED + COO + lead admin
  if (
    role === "procurement_officer" ||
    isFinanceRole(role) ||
    role === "coo" ||
    role === "lead_admin" ||
    role === "executive_director"
  ) {
    addModuleById("procurement");
  }

  // Grants & Assets — grant owner, asset custodian, partner, finance, ED, COO, lead admin
  if (
    role === "grant_owner" ||
    role === "asset_custodian" ||
    role === "partner" ||
    isFinanceRole(role) ||
    role === "coo" ||
    role === "lead_admin" ||
    role === "executive_director"
  ) {
    addModuleById("grants-assets");
  }

  // Departments — supervisors, leads, COO, ED
  if (
    isSupervisorRole(role) ||
    role === "coo" ||
    role === "lead_admin" ||
    role === "executive_director"
  ) {
    addModuleById("departments");
  }

  // Forms — everyone
  addModuleById("forms");

  // MEAL — MEAL-designated staff, COO, ED, lead admin
  if (role === "coo" || role === "executive_director" || role === "lead_admin" || mealDesignation) {
    addModuleById("meal-module");
  }

  // Audit & Compliance — compliance admin, auditor, independent reviewer, ED
  if (
    isComplianceAdmin(role) ||
    role === "auditor" ||
    role === "independent_reviewer" ||
    role === "executive_director"
  ) {
    addModuleById("audit-logs");
  }

  // Notifications — everyone
  addModuleById("notifications");

  // Reporting — everyone (all staff have HR + operational reporting obligations)
  addModuleById("reporting");

  return modules;
}

/* ------------------------------------------------------------------ */
/* Main navigation component — compact single-line top bar.            */
/* ------------------------------------------------------------------ */
export function IMSNavbar({
  activeTab,
  setActiveTab,
  role,
}: {
  activeTab: string;
  setActiveTab: (t: string) => void;
  role: UserRole;
}) {
  const { currentUser, state, markNotificationRead } = useIMS();
  const navigate = useNavigate();
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [expandedAdmin, setExpandedAdmin] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [isDark, setIsDark] = useState<boolean>(false);

  const launcherRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Synchronize initial theme preference
  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = localStorage.getItem("emis-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const activeDark = stored === "dark" || (!stored && prefersDark);
    setIsDark(activeDark);
    if (activeDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("emis-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("emis-theme", "light");
    }
  };

  // Resolve the authoritative authenticated email from the session so the
  // header identity always reflects the signed-in account (not a stale persona).
  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      const email = data.user?.email ?? null;
      if (email) setAuthEmail(email);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const email = session?.user?.email ?? null;
      if (email) setAuthEmail(email);
      else setAuthEmail(null);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const effectiveEmail = authEmail ?? currentUser.email;
  const displayName = displayNameFromEmail(effectiveEmail);
  const initials = initialsFromDisplayName(displayName);

  const isFinanceContext = activeTab === "finance-module" || activeTab.startsWith("finance-");
  const isHRContext = activeTab === "hr-module" || activeTab.startsWith("hr-");
  const isSuperAdmin = role === "system_admin" || role === "platform_admin";

  const modules: LauncherModule[] = isHRContext
    ? [
        ...HR_APPS,
        isSuperAdmin
          ? {
              id: "super-admin",
              label: "System Admin",
              icon: Boxes,
              tile: "bg-slate-700 text-white",
            }
          : { id: "dashboard", label: "All Modules", icon: Boxes, tile: "bg-slate-700 text-white" },
      ]
    : isFinanceContext
      ? [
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
        ]
      : visibleModules(role, currentUser.mealDesignation);

  const myNotifications = state.notifications.filter(
    (n: SystemNotification) =>
      n.recipientRole === currentUser.role || n.recipientEmployeeId === currentUser.employeeId,
  );
  const unreadNotifs = myNotifications.filter((n) => !n.read).length;

  // Close popovers on outside click.
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (launcherRef.current && !launcherRef.current.contains(e.target as Node)) {
        setLauncherOpen(false);
        setExpandedAdmin(null);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Close on Escape.
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLauncherOpen(false);
        setNotifOpen(false);
        setExpandedAdmin(null);
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  const handleSelect = (id: string) => {
    setActiveTab(id);
    setLauncherOpen(false);
    setExpandedAdmin(null);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.info("Signed out.");
    navigate({ to: "/auth" });
  };

  return (
    <header className="bg-card border-b border-border sticky top-0 z-40">
      <div className="px-3 sm:px-5">
        <div className="flex items-center justify-between h-14 gap-3">
          {/* LEFT — logo */}
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={BRAND_LOGO_URL}
              alt="Edunite2Serve logo"
              className="h-9 sm:h-10 w-auto max-w-[140px] object-contain shrink-0"
              style={{ imageRendering: "-webkit-optimize-contrast" }}
            />
            <div className="hidden sm:block min-w-0 leading-tight">
              <div className="text-base font-bold tracking-tight text-foreground truncate">
                Edunite2Serve
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-primary truncate">
                Integrated Management System
              </div>
            </div>
          </div>

          {/* RIGHT — theme toggle, bell, cube launcher, sign-out */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Theme Toggle (Light / Dark) */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-all duration-150 flex items-center justify-center"
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDark ? (
                <Sun className="w-5 h-5 text-amber-500 transition-transform hover:rotate-45" />
              ) : (
                <Moon className="w-5 h-5 text-slate-700 dark:text-slate-300 transition-transform hover:-rotate-12" />
              )}
            </button>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Notifications"
                aria-expanded={notifOpen}
              >
                <Bell className="w-5 h-5" />
                {unreadNotifs > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
                    {unreadNotifs > 9 ? "9+" : unreadNotifs}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  role="dialog"
                  aria-label="Notifications"
                  className="absolute right-0 mt-2 w-[20rem] sm:w-[22rem] max-w-[calc(100vw-1rem)] bg-popover border border-border rounded-xl shadow-lg overflow-hidden animate-in fade-in-0 zoom-in-95 origin-top-right"
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/40">
                    <span className="text-sm font-bold text-foreground">Notifications</span>
                    {unreadNotifs > 0 && (
                      <button
                        onClick={() => {
                          myNotifications
                            .filter((n) => !n.read)
                            .forEach((n) => markNotificationRead(n.id));
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-border">
                    {myNotifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                        You're all caught up.
                      </div>
                    ) : (
                      myNotifications.slice(0, 12).map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            setActiveTab("notifications");
                            setNotifOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-muted/60 transition-colors flex gap-3 ${
                            !n.read ? "bg-primary/5" : ""
                          }`}
                        >
                          {!n.read && (
                            <span className="mt-1.5 w-2 h-2 rounded-full bg-primary shrink-0" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-foreground truncate">
                                {n.title}
                              </span>
                              <span className="text-[10px] text-muted-foreground shrink-0">
                                {new Date(n.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                              {n.description}
                            </p>
                            <span className="text-[10px] font-medium text-primary mt-1 inline-block">
                              {n.relatedRecordRef}
                            </span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                  <button
                    onClick={() => {
                      setActiveTab("notifications");
                      setNotifOpen(false);
                    }}
                    className="w-full text-center text-xs font-semibold text-primary py-2.5 border-t border-border hover:bg-muted/60 transition-colors"
                  >
                    View all notifications
                  </button>
                </div>
              )}
            </div>

            {/* Cube application launcher */}
            <div className="relative" ref={launcherRef}>
              <button
                onClick={() => setLauncherOpen((o) => !o)}
                title="All Modules"
                className={`group relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg border transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background ${
                  launcherOpen
                    ? "bg-brand/15 text-brand border-brand/40 shadow-sm"
                    : "bg-brand/8 text-brand border-brand/20 hover:bg-brand/15 hover:border-brand/40 hover:shadow-sm active:scale-95"
                }`}
                aria-label="All Modules"
                aria-expanded={launcherOpen}
                aria-haspopup="dialog"
              >
                <Boxes className="w-5 h-5 sm:w-[22px] sm:h-[22px] transition-transform group-hover:scale-105" />
                <span className="sr-only">All Modules</span>
              </button>

              {launcherOpen && (
                <div
                  role="dialog"
                  aria-label="Application launcher"
                  className="absolute right-0 mt-2 w-[20rem] sm:w-[26rem] max-w-[calc(100vw-1rem)] bg-popover border border-border rounded-xl shadow-lg p-3 sm:p-4 animate-in fade-in-0 zoom-in-95 origin-top-right"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-bold text-foreground">
                      {isFinanceContext ? "Finance Applications" : "Applications"}
                    </span>
                    <button
                      onClick={() => setLauncherOpen(false)}
                      className="p-1 rounded-md hover:bg-muted text-muted-foreground"
                      aria-label="Close launcher"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-2.5 max-h-[60vh] overflow-y-auto pr-1">
                    {modules.map((m) => {
                      const Icon = m.icon;
                      const isActive =
                        activeTab === m.id ||
                        (m.id === "finance-overview" &&
                          (activeTab === "finance-module" || activeTab === "finance-overview"));
                      const hasChildren = !!m.children?.length;
                      const isExpanded = expandedAdmin === m.id;
                      return (
                        <div key={m.id} className="flex flex-col items-center">
                          <button
                            onClick={() => {
                              if (hasChildren) {
                                setExpandedAdmin((cur) => (cur === m.id ? null : m.id));
                              } else {
                                handleSelect(m.id);
                              }
                            }}
                            className={`group flex flex-col items-center gap-1.5 w-full p-2 rounded-lg transition-all ${
                              isActive ? "bg-primary/10 ring-1 ring-primary/30" : "hover:bg-muted"
                            }`}
                          >
                            <span
                              className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shadow-sm ${m.tile}`}
                            >
                              <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                            </span>
                            <span className="text-[11px] sm:text-[12px] font-medium text-foreground text-center leading-tight line-clamp-2">
                              {m.label}
                            </span>
                          </button>

                          {hasChildren && isExpanded && (
                            <div className="w-full mt-1 mb-1 space-y-0.5 bg-muted/50 rounded-lg p-1.5">
                              {m.children!.map((c) => (
                                <button
                                  key={c.id}
                                  onClick={() => handleSelect(c.id)}
                                  className="w-full text-left text-[11px] font-medium text-foreground hover:text-primary hover:bg-card rounded px-2 py-1.5 transition-colors"
                                >
                                  {c.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Sign out */}
            <button
              onClick={handleSignOut}
              className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Sign out"
              title={`Sign out ${displayName}`}
            >
              <LogOut className="w-5 h-5" />
            </button>

            {/* User avatar chip (compact) — dynamic identity from session email */}
            <div className="hidden sm:flex items-center gap-2 pl-2 ml-1 border-l border-border">
              <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center font-bold text-primary text-xs shrink-0">
                {initials}
              </div>
              <div className="leading-tight max-w-[9rem]">
                <div className="text-xs font-semibold text-foreground truncate">{displayName}</div>
                <div className="text-[10px] text-muted-foreground truncate">{effectiveEmail}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

import React, { useState } from "react";
import { useIMS, BRAND_LOGO_URL } from "../ims-context";
import { UserAccount, SystemNotification, LeaveRequest, FinancialRequest } from "../ims-types";
import { KeyRound, Menu, X, Bell, ChevronDown } from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | undefined;
}

export function RoleSwitcherBar() {
  const { state, currentUser, switchUser } = useIMS();

  return (
    <div className="bg-sidebar text-sidebar-foreground border-b border-sidebar-border px-4 py-2 text-[11px]">
      <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-medium bg-sidebar-accent text-sidebar-accent-foreground border border-sidebar-border">
            <KeyRound className="w-3 h-3 text-brand-green" />
            RBAC Persona
          </span>
          <span className="font-semibold text-white">
            {currentUser.name} · {currentUser.jobTitle}
          </span>
          <span className="text-sidebar-foreground/60 hidden sm:inline">
            · Role:{" "}
            <span className="font-mono text-brand-green font-bold uppercase">
              {currentUser.role.replace(/_/g, " ")}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sidebar-foreground/50 hidden md:inline">Switch role:</span>
          <select
            value={currentUser.id}
            onChange={(e) => switchUser(e.target.value)}
            className="bg-sidebar-accent border border-sidebar-border text-sidebar-foreground rounded px-2.5 py-1 text-[11px] focus:ring-1 focus:ring-sidebar-ring focus:outline-none cursor-pointer"
          >
            {state.users.map((u: UserAccount) => (
              <option key={u.id} value={u.id} className="text-foreground">
                {u.name} — {u.jobTitle} [{u.role.toUpperCase()}]
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

const ALL_NAV: { id: string; label: string; icon: React.ComponentType<{ className?: string }> }[] =
  [
    { id: "dashboard", label: "Dashboard", icon: DashboardIcon },
    { id: "my-tasks", label: "My Tasks", icon: TasksIcon },
    { id: "self-service", label: "My Profile & Self-Service", icon: ProfileIcon },
    { id: "policies", label: "Policies Library", icon: PolicyIcon },
    { id: "hr-module", label: "HR & People", icon: HRIcon },
    { id: "finance-module", label: "Finance & Approvals", icon: FinanceIcon },
    { id: "procurement", label: "Procurement", icon: ProcurementIcon },
    { id: "grants-assets", label: "Grants & Assets", icon: GrantsIcon },
    { id: "departments", label: "Departments", icon: DeptIcon },
    { id: "forms", label: "Form Catalogue", icon: FormIcon },
    { id: "audit-logs", label: "Audit & Compliance", icon: AuditIcon },
    { id: "notifications", label: "Notifications", icon: BellIcon },
    { id: "admin-settings", label: "Settings & Admin", icon: SettingsIcon },
  ];

export function IMSNavbar({
  activeTab,
  setActiveTab,
}: {
  activeTab: string;
  setActiveTab: (t: string) => void;
}) {
  const { currentUser, state } = useIMS();
  const [mobileOpen, setMobileOpen] = useState(false);

  const unreadNotifs = state.notifications.filter(
    (n: SystemNotification) =>
      !n.read &&
      (n.recipientRole === currentUser.role || n.recipientEmployeeId === currentUser.employeeId),
  ).length;

  const isHR = currentUser.role === "hr_admin" || currentUser.role === "system_admin";
  const isFinance =
    currentUser.role === "admin_finance" ||
    currentUser.role === "staff_finance" ||
    currentUser.role === "management_finance" ||
    currentUser.role === "executive_director";
  const isSuperAdmin = currentUser.role === "system_admin";

  const badges: Record<string, number | undefined> = {
    "hr-module": isHR
      ? state.leaveRequests.filter(
          (l: LeaveRequest) => l.status === "Submitted" || l.status === "Supervisor Approved",
        ).length
      : undefined,
    "finance-module": isFinance
      ? state.financialRequests.filter(
          (f: FinancialRequest) => f.status.includes("Review") || f.status.includes("Awaiting"),
        ).length
      : undefined,
    notifications: unreadNotifs > 0 ? unreadNotifs : undefined,
  };

  const navItems: NavItem[] = ALL_NAV.map((n) => ({
    ...n,
    badge: badges[n.id],
  })).filter((n) => (n.id === "admin-settings" ? isSuperAdmin : true));

  const initials = currentUser.name
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .substring(0, 2);

  const handleNav = (id: string) => {
    setActiveTab(id);
    setMobileOpen(false);
  };

  const SidebarContent = (
    <nav className="flex flex-col gap-0.5 px-3 py-4">
      {navItems.map((item) => {
        const active = activeTab === item.id;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            onClick={() => handleNav(item.id)}
            className={`flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition-colors w-full text-left ${
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge !== undefined && item.badge > 0 && (
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                  active ? "bg-white/25 text-white" : "bg-destructive text-destructive-foreground"
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Top bar */}
      <header className="bg-card border-b border-border sticky top-0 z-30">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            <div className="flex items-center gap-3">
              {/* Mobile menu button */}
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-1.5 rounded-md hover:bg-muted text-muted-foreground"
                aria-label="Open navigation"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="h-9 w-auto flex items-center bg-white p-1 rounded-md border border-border">
                <img
                  src={BRAND_LOGO_URL}
                  alt="Edunite2Serve Enterprise for Wholeness Logo"
                  className="h-7 object-contain"
                />
              </div>
              <div className="hidden sm:block">
                <div className="text-sm font-bold tracking-tight text-foreground flex items-center gap-1.5">
                  <span>Edunite2Serve</span>
                  <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 bg-primary/10 text-primary rounded">
                    IMS
                  </span>
                </div>
                <p className="text-[10px] text-muted-foreground font-medium">
                  Integrated Management System · Enterprise for Wholeness
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Notifications bell */}
              <button
                onClick={() => setActiveTab("notifications")}
                className="relative p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4.5 h-4.5" />
                {unreadNotifs > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center">
                    {unreadNotifs > 9 ? "9+" : unreadNotifs}
                  </span>
                )}
              </button>

              <div className="hidden sm:flex flex-col items-end leading-tight">
                <span className="text-xs font-semibold text-foreground">{currentUser.name}</span>
                <span className="text-[10px] text-muted-foreground">{currentUser.jobTitle}</span>
              </div>
              <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center font-bold text-primary text-xs">
                {initials}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed top-0 left-0 h-screen w-60 bg-sidebar border-r border-sidebar-border z-20 pt-14 overflow-y-auto">
        {SidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 h-full bg-sidebar border-r border-sidebar-border overflow-y-auto">
            <div className="flex items-center justify-between px-4 h-14 border-b border-sidebar-border">
              <span className="text-sm font-bold text-sidebar-foreground">Navigation</span>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-md hover:bg-sidebar-accent text-sidebar-foreground"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {SidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}

/* ---- inline icons (avoid extra imports churn) ---- */
function TasksIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  );
}
function DashboardIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  );
}
function ProfileIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
function PolicyIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
}
function HRIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}
function FinanceIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}
function ProcurementIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  );
}
function GrantsIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  );
}
function DeptIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <path d="M9 22v-4h6v4" />
      <path d="M8 6h.01M16 6h.01M12 6h.01M8 10h.01M16 10h.01M12 10h.01M8 14h.01M16 14h.01M12 14h.01" />
    </svg>
  );
}
function FormIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="8" y1="13" x2="16" y2="13" />
      <line x1="8" y1="17" x2="16" y2="17" />
    </svg>
  );
}
function AuditIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
function BellIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}
function SettingsIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

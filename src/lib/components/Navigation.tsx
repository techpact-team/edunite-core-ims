import React from "react";
import { useIMS, BRAND_LOGO_URL } from "../ims-context";
import { UserAccount, SystemNotification, LeaveRequest, FinancialRequest } from "../ims-types";
import { KeyRound } from "lucide-react";

export function RoleSwitcherBar() {
  const { state, currentUser, switchUser } = useIMS();

  return (
    <div className="bg-sidebar text-sidebar-foreground border-b border-sidebar-border px-4 py-2.5 text-xs">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-medium bg-primary/20 text-emerald-400 border border-emerald-500/30">
            <KeyRound className="w-3 h-3" />
            RBAC Testing Persona:
          </span>
          <span className="font-semibold text-white">
            {currentUser.name} ({currentUser.jobTitle})
          </span>
          <span className="text-sidebar-foreground/70 hidden sm:inline">
            • Role:{" "}
            <span className="font-mono text-emerald-300 font-bold uppercase">
              {currentUser.role.replace(/_/g, " ")}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sidebar-foreground/60 hidden md:inline">Switch Role:</span>
          <select
            value={currentUser.id}
            onChange={(e) => switchUser(e.target.value)}
            className="bg-sidebar-accent border border-sidebar-border text-sidebar-foreground rounded px-2.5 py-1 text-xs focus:ring-1 focus:ring-primary focus:outline-none"
          >
            {state.users.map((u: UserAccount) => (
              <option key={u.id} value={u.id}>
                {u.name} — {u.jobTitle} [{u.role.toUpperCase()}]
              </option>
            ))}
          </select>

          <span className="text-[10px] text-sidebar-foreground/60 px-2 py-0.5 rounded bg-black/40 border border-white/10 hidden lg:inline">
            Active Tenant: Edunite2Serve Enterprise
          </span>
        </div>
      </div>
    </div>
  );
}

export function IMSNavbar({
  activeTab,
  setActiveTab,
}: {
  activeTab: string;
  setActiveTab: (t: string) => void;
}) {
  const { currentUser, state } = useIMS();
  const unreadNotifs = state.notifications.filter(
    (n: SystemNotification) =>
      !n.read &&
      (n.recipientRole === currentUser.role || n.recipientEmployeeId === currentUser.employeeId)
  ).length;

  const isHR = currentUser.role === "hr_admin" || currentUser.role === "system_admin";
  const isFinance =
    currentUser.role === "admin_finance" ||
    currentUser.role === "staff_finance" ||
    currentUser.role === "management_finance" ||
    currentUser.role === "executive_director";

  const navItems = [
    { id: "dashboard", label: "Dashboard" },
    { id: "self-service", label: "My Profile & Self-Service" },
    { id: "policies", label: "Policies Library" },
    {
      id: "hr-module",
      label: "HR & People",
      badge: isHR
        ? state.leaveRequests.filter(
            (l: LeaveRequest) => l.status === "Submitted" || l.status === "Supervisor Approved"
          ).length
        : undefined,
    },
    {
      id: "finance-module",
      label: "Finance & Approvals",
      badge: isFinance
        ? state.financialRequests.filter(
            (f: FinancialRequest) =>
              f.status.includes("Review") || f.status.includes("Awaiting")
          ).length
        : undefined,
    },
    { id: "procurement", label: "Procurement" },
    { id: "grants-assets", label: "Grants & Assets" },
    { id: "departments", label: "Departments" },
    { id: "forms", label: "Form Catalogue" },
    { id: "audit-logs", label: "Audit & Compliance" },
    { id: "notifications", label: "Notifications", badge: unreadNotifs > 0 ? unreadNotifs : undefined },
  ];

  return (
    <header className="bg-card border-b border-border sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16 gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-auto flex items-center bg-white p-1 rounded-md border border-border shadow-xs">
              <img
                src={BRAND_LOGO_URL}
                alt="Edunite2Serve Enterprise for Wholeness Logo"
                className="h-8 object-contain"
              />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-foreground flex items-center gap-1.5">
                <span>Edunite2Serve</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.2 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded">
                  IMS v3.2
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground font-medium hidden sm:block">
                Integrated Management System • Enterprise for Wholeness
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-semibold text-foreground">{currentUser.name}</div>
              <div className="text-[11px] text-muted-foreground">{currentUser.jobTitle}</div>
            </div>
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center font-bold text-primary text-xs">
              {currentUser.name
                .split(" ")
                .map((n: string) => n[0])
                .join("")
                .substring(0, 2)}
            </div>
          </div>
        </div>

        {/* Tab navigation */}
        <nav className="flex space-x-1 overflow-x-auto py-2 no-scrollbar border-t border-border/50 text-xs font-medium">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 rounded-md whitespace-nowrap transition-colors relative flex items-center gap-1.5 ${
                  active
                    ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {item.label}
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      active
                        ? "bg-white text-primary"
                        : "bg-destructive text-destructive-foreground"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

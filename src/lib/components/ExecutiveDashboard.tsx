import React from "react";
import { useIMS } from "../ims-context";
import {
  Users,
  Landmark,
  ShoppingCart,
  FolderKanban,
  ShieldAlert,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileText,
  UserCog,
  Bell,
  Calendar,
  Briefcase,
} from "lucide-react";
import {
  FinancialRequest,
  LeaveRequest,
  ProfileChangeRequest,
  ProcurementRequisition,
  SystemNotification,
} from "../ims-types";
import {
  StatCard,
  StatusBadge,
  PageHeader,
  SectionCard,
  RefChip,
  EmptyState,
  PrimaryButton,
} from "./ui-primitives";

export function ExecutiveDashboard({
  onNavigate,
}: {
  onNavigate: (tab: string) => void;
}) {
  const { state, currentUser } = useIMS();

  const role = currentUser.role;
  const isExec = role === "executive_director";
  const isHR = role === "hr_admin" || role === "system_admin";
  const isFinance =
    role === "admin_finance" ||
    role === "staff_finance" ||
    role === "management_finance" ||
    role === "executive_director";
  const isSupervisor = role === "supervisor";
  const isAuditor = role === "auditor";
  const isEmployee = role === "employee";

  /* ---------- derived metrics ---------- */
  const totalEmployees = state.users.length;
  const activeEmployees = state.users.filter(
    (u) => u.employmentStatus === "Full-Time Active"
  ).length;

  const pendingLeaves = state.leaveRequests.filter(
    (l: LeaveRequest) =>
      l.status !== "Approved" && !l.status.includes("Rejected")
  );
  const pendingFinance = state.financialRequests.filter(
    (f: FinancialRequest) =>
      !f.status.includes("Paid") && !f.status.includes("Rejected")
  );
  const pendingProcurement = state.procurementRequisitions.filter(
    (p: ProcurementRequisition) => p.status !== "Invoice Matched & Sent to Finance"
  );

  const totalBudget = state.departments.reduce(
    (acc, d) => acc + d.budgetAllocated,
    0
  );
  const totalSpent = state.departments.reduce(
    (acc, d) => acc + d.budgetSpent,
    0
  );
  const budgetPct = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

  const unreadNotifs = state.notifications.filter(
    (n: SystemNotification) =>
      !n.read &&
      (n.recipientRole === role ||
        n.recipientEmployeeId === currentUser.employeeId)
  ).length;

  /* ---------- role-based "My Tasks" ---------- */
  type Task = {
    ref: string;
    title: string;
    status: string;
    action: string;
    go: string;
  };

  const myTasks: Task[] = [];

  if (isSupervisor) {
    state.leaveRequests
      .filter((l) => l.status === "Submitted")
      .forEach((l) =>
        myTasks.push({
          ref: l.reference,
          title: `${l.employeeName} — ${l.leaveType} (${l.daysRequested}d)`,
          status: l.status,
          action: "Review leave",
          go: "hr-module",
        })
      );
  }
  if (isHR) {
    state.profileChangeRequests
      .filter((r: ProfileChangeRequest) => r.status === "Pending HR Review")
      .forEach((r) =>
        myTasks.push({
          ref: r.employeeId,
          title: `${r.employeeName} — ${r.fieldName} update`,
          status: r.status,
          action: "Review profile change",
          go: "hr-module",
        })
      );
    state.leaveRequests
      .filter((l) => l.status === "Supervisor Approved")
      .forEach((l) =>
        myTasks.push({
          ref: l.reference,
          title: `${l.employeeName} — ${l.leaveType} validation`,
          status: l.status,
          action: "Validate leave",
          go: "hr-module",
        })
      );
  }
  if (isFinance) {
    state.financialRequests
      .filter((f) => {
        if (role === "staff_finance") return f.status === "Submitted to Staff Finance";
        if (role === "admin_finance") return f.status === "Admin Finance Review";
        if (role === "management_finance") return f.status === "Management Finance Review";
        if (role === "executive_director") return f.status === "Awaiting Executive Director Approval";
        return false;
      })
      .forEach((f) =>
        myTasks.push({
          ref: f.reference,
          title: `${f.formCode} — ${f.payee} (${f.currency} ${f.amount.toLocaleString()})`,
          status: f.status,
          action:
            role === "executive_director" ? "Final approval" : "Review voucher",
          go: "finance-module",
        })
      );
  }
  if (isExec) {
    state.leaveRequests
      .filter((l) => l.status === "HR Validated")
      .forEach((l) =>
        myTasks.push({
          ref: l.reference,
          title: `${l.employeeName} — leave final sign-off`,
          status: l.status,
          action: "Approve leave",
          go: "hr-module",
        })
      );
  }

  /* ---------- recent activity (audit log) ---------- */
  const recentLogs = state.auditLogs.slice(0, 6);

  /* ---------- quick actions by role ---------- */
  const quickActions: { label: string; icon: any; go: string }[] = [];
  if (isEmployee || isSupervisor) {
    quickActions.push(
      { label: "Submit Leave", icon: Calendar, go: "self-service" },
      { label: "Submit Expense", icon: FileText, go: "self-service" },
      { label: "Update Profile", icon: UserCog, go: "self-service" }
    );
  }
  if (isHR) {
    quickActions.push(
      { label: "Review Requests", icon: CheckCircle2, go: "hr-module" },
      { label: "Upload Contract", icon: FileText, go: "hr-module" },
      { label: "Policies", icon: ShieldAlert, go: "policies" }
    );
  }
  if (isFinance) {
    quickActions.push(
      { label: "Approvals", icon: Landmark, go: "finance-module" },
      { label: "Reconcile", icon: CheckCircle2, go: "finance-module" },
      { label: "Reports", icon: FileText, go: "audit-logs" }
    );
  }
  if (isExec) {
    quickActions.push(
      { label: "Approvals", icon: Landmark, go: "finance-module" },
      { label: "Departments", icon: Briefcase, go: "departments" },
      { label: "Audit", icon: ShieldAlert, go: "audit-logs" }
    );
  }
  if (isAuditor) {
    quickActions.push(
      { label: "Audit Logs", icon: ShieldAlert, go: "audit-logs" },
      { label: "Compliance", icon: CheckCircle2, go: "audit-logs" },
      { label: "Policies", icon: FileText, go: "policies" }
    );
  }

  /* ---------- KPI cards by role ---------- */
  const kpiCards: React.ReactNode[] = [];
  if (isHR || isExec || isSupervisor) {
    kpiCards.push(
      <StatCard
        key="staff"
        label="Active Staff"
        value={activeEmployees}
        hint={`${totalEmployees} total`}
        icon={Users}
        tone="neutral"
      />
    );
  }
  if (isFinance || isExec) {
    kpiCards.push(
      <StatCard
        key="fin"
        label="Pending Approvals"
        value={pendingFinance.length}
        hint="Finance queue"
        icon={Landmark}
        tone="pending"
      />
    );
    kpiCards.push(
      <StatCard
        key="budget"
        label="Budget Used"
        value={`${budgetPct}%`}
        hint={`$${totalSpent.toLocaleString()} of $${totalBudget.toLocaleString()}`}
        icon={FolderKanban}
        tone={budgetPct > 85 ? "warning" : "positive"}
      />
    );
  }
  if (isHR || isSupervisor || isExec) {
    kpiCards.push(
      <StatCard
        key="leave"
        label="Leave Pending"
        value={pendingLeaves.length}
        hint="Awaiting review"
        icon={Clock}
        tone="pending"
      />
    );
  }
  if (isExec || isAuditor) {
    kpiCards.push(
      <StatCard
        key="proc"
        label="Procurement"
        value={pendingProcurement.length}
        hint="Active requisitions"
        icon={ShoppingCart}
        tone="neutral"
      />
    );
  }
  kpiCards.push(
    <StatCard
      key="notif"
      label="Notifications"
      value={unreadNotifs}
      hint="Unread"
      icon={Bell}
      tone={unreadNotifs > 0 ? "pending" : "muted"}
    />
  );

  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-5">
      {/* Welcome header */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide">
              {today}
            </p>
            <h1 className="text-xl font-bold text-foreground">
              Welcome back, {currentUser.name.split(" ")[0]}
            </h1>
            <p className="text-xs text-muted-foreground">
              {currentUser.jobTitle} ·{" "}
              {state.departments.find((d) => d.id === currentUser.departmentId)
                ?.name ?? "General"}{" "}
              ·{" "}
              <span className="font-mono text-primary">{currentUser.employeeId}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] px-2 py-1 rounded bg-primary/10 text-primary font-bold uppercase tracking-wide">
              {role.replace(/_/g, " ")}
            </span>
          </div>
        </div>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {kpiCards}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* My Tasks */}
        <SectionCard
          title="My Tasks"
          description="Pending actions assigned to your role"
          icon={CheckCircle2}
          className="lg:col-span-2"
          bodyClassName="space-y-2"
        >
          {myTasks.length === 0 ? (
            <EmptyState
              message="No pending tasks for your role."
              hint="All caught up."
            />
          ) : (
            myTasks.slice(0, 6).map((t) => (
              <button
                key={t.ref + t.title}
                onClick={() => onNavigate(t.go)}
                className="w-full flex items-center justify-between gap-3 p-3 rounded-lg border border-border bg-card hover:border-primary/40 hover:bg-primary/5 transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                    <ArrowUpRight className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <RefChip>{t.ref}</RefChip>
                      <span className="text-xs font-semibold text-foreground truncate">
                        {t.title}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">{t.action}</p>
                  </div>
                </div>
                <StatusBadge status={t.status} />
              </button>
            ))
          )}
        </SectionCard>

        {/* Quick Actions */}
        <SectionCard
          title="Quick Actions"
          description="Shortcuts for your role"
          icon={Briefcase}
          bodyClassName="space-y-2"
        >
          {quickActions.length === 0 ? (
            <EmptyState message="No quick actions available." />
          ) : (
            quickActions.map((a) => {
              const Icon = a.icon;
              return (
                <button
                  key={a.label}
                  onClick={() => onNavigate(a.go)}
                  className="w-full flex items-center gap-3 p-3 rounded-lg border border-border bg-card hover:border-primary/40 hover:bg-primary/5 transition-colors text-left"
                >
                  <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-xs font-semibold text-foreground flex-1">
                    {a.label}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
                </button>
              );
            })
          )}
        </SectionCard>
      </div>

      {/* Recent activity */}
      <SectionCard
        title="Recent Activity"
        description="Latest audit trail entries"
        icon={Clock}
        bodyClassName="space-y-2"
      >
        {recentLogs.length === 0 ? (
          <EmptyState message="No recent activity recorded." />
        ) : (
          recentLogs.map((log) => (
            <div
              key={log.id}
              className="flex items-start gap-3 p-3 rounded-lg border border-border bg-card text-xs"
            >
              <div className="w-7 h-7 rounded-md bg-muted flex items-center justify-center shrink-0">
                <ShieldAlert className="w-3.5 h-3.5 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {log.timestamp}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-primary/10 text-primary">
                    {log.action}
                  </span>
                  <RefChip>{log.recordRef}</RefChip>
                </div>
                <p className="text-foreground text-[11px] leading-snug">
                  {log.details}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {log.actorName} · {log.actorRole.replace(/_/g, " ")}
                </p>
              </div>
            </div>
          ))
        )}
      </SectionCard>
    </div>
  );
}

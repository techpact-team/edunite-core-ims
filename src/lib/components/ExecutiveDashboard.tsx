import React from "react";
import { useIMS } from "../ims-context";
import {
  Users,
  Landmark,
  ShoppingCart,
  FolderKanban,
  ShieldAlert,
  ArrowUpRight,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  GitBranch,
  CheckCircle2,
  Clock,
  FileText,
  UserCog,
  Bell,
  Calendar,
  Briefcase,
  Network,
} from "lucide-react";
import {
  roleDashboardTasks,
  roleDashboardKpis,
  type DashboardTask,
} from "../data/dashboard-role-data";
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

export function ExecutiveDashboard({ onNavigate }: { onNavigate: (tab: string) => void }) {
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
    (u) => u.employmentStatus === "Full-Time Active",
  ).length;

  const pendingLeaves = state.leaveRequests.filter(
    (l: LeaveRequest) => l.status !== "Approved" && !l.status.includes("Rejected"),
  );
  const pendingFinance = state.financialRequests.filter(
    (f: FinancialRequest) => !f.status.includes("Paid") && !f.status.includes("Rejected"),
  );
  const pendingProcurement = state.procurementRequisitions.filter(
    (p: ProcurementRequisition) => p.status !== "Invoice Matched & Sent to Finance",
  );

  const totalBudget = state.departments.reduce((acc, d) => acc + d.budgetAllocated, 0);
  const totalSpent = state.departments.reduce((acc, d) => acc + d.budgetSpent, 0);
  const budgetPct = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

  const unreadNotifs = state.notifications.filter(
    (n: SystemNotification) =>
      !n.read && (n.recipientRole === role || n.recipientEmployeeId === currentUser.employeeId),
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
        }),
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
        }),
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
        }),
      );
  }
  if (isFinance) {
    state.financialRequests
      .filter((f) => {
        if (role === "staff_finance") return f.status === "Submitted to Staff Finance";
        if (role === "admin_finance") return f.status === "Admin Finance Review";
        if (role === "management_finance") return f.status === "Management Finance Review";
        if (role === "executive_director")
          return f.status === "Awaiting Executive Director Approval";
        return false;
      })
      .forEach((f) =>
        myTasks.push({
          ref: f.reference,
          title: `${f.formCode} — ${f.payee} (${f.currency} ${f.amount.toLocaleString()})`,
          status: f.status,
          action: role === "executive_director" ? "Final approval" : "Review voucher",
          go: "finance-module",
        }),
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
        }),
      );
  }

  // Augment with role-specific tasks from the dashboard-role-data module
  // (covers COO/Lead Admin, Department Lead, Grant Owner, Compliance Officer,
  // Finance Admin release queue, Finance Management reconciliation, etc.)
  const extraTasks: DashboardTask[] = roleDashboardTasks(state, currentUser);
  const seenRefs = new Set(myTasks.map((t) => t.ref + t.title));
  extraTasks.filter((t) => !seenRefs.has(t.ref + t.title)).forEach((t) => myTasks.push(t));

  /* ---------- recent activity (audit log) ---------- */
  // Organisation-wide activity feed is admin-only (super_admin / system_admin / auditor)
  const canViewActivityFeed = isHR || isAuditor || isExec;
  const recentLogs = canViewActivityFeed ? state.auditLogs.slice(0, 6) : [];

  /* ---------- quick actions by role ---------- */
  const quickActions: { label: string; icon: any; go: string }[] = [];
  if (isEmployee || isSupervisor) {
    quickActions.push(
      { label: "Submit Leave", icon: Calendar, go: "self-service" },
      { label: "Submit Expense", icon: FileText, go: "self-service" },
      { label: "Update Profile", icon: UserCog, go: "self-service" },
    );
  }
  if (isHR) {
    quickActions.push(
      { label: "Review Requests", icon: CheckCircle2, go: "hr-module" },
      { label: "Upload Contract", icon: FileText, go: "hr-module" },
      { label: "Policies", icon: ShieldAlert, go: "policies" },
    );
  }
  if (isFinance) {
    quickActions.push(
      { label: "Approvals", icon: Landmark, go: "finance-module" },
      { label: "Reconcile", icon: CheckCircle2, go: "finance-module" },
      { label: "Reports", icon: FileText, go: "audit-logs" },
    );
  }
  if (isExec) {
    quickActions.push(
      { label: "Executive Reporting", icon: Network, go: "reporting" },
      { label: "Approvals", icon: Landmark, go: "finance-module" },
      { label: "Departments", icon: Briefcase, go: "departments" },
      { label: "Audit", icon: ShieldAlert, go: "audit-logs" },
    );
  } else {
    quickActions.push({ label: "My Reporting", icon: Network, go: "reporting" });
  }
  if (isAuditor) {
    quickActions.push(
      { label: "Audit Logs", icon: ShieldAlert, go: "audit-logs" },
      { label: "Compliance", icon: CheckCircle2, go: "audit-logs" },
      { label: "Policies", icon: FileText, go: "policies" },
    );
  }

  /* ---------- position-specific quick actions (augment role-based) ----------
     Personalise the dashboard to the user's actual position without
     granting any additional permissions. Only adds role-appropriate
     shortcuts the user is already authorised to perform. */
  const pos = (currentUser.position ?? currentUser.jobTitle ?? "").toLowerCase();
  const positionExtra: { label: string; icon: any; go: string }[] = [];
  if (pos.includes("personal assistant")) {
    positionExtra.push({ label: "Executive Schedule", icon: Calendar, go: "self-service" });
    positionExtra.push({ label: "Meeting Minutes", icon: FileText, go: "audit-logs" });
  }
  if (pos.includes("coo") || pos.includes("acting hr") || pos.includes("operations")) {
    positionExtra.push({ label: "Operations Review", icon: Briefcase, go: "departments" });
    positionExtra.push({ label: "HR Workforce", icon: Users, go: "hr-module" });
  }
  if (pos.includes("vlc") && pos.includes("coordinator")) {
    positionExtra.push({ label: "VLC Team Overview", icon: Users, go: "departments" });
    positionExtra.push({ label: "Learner Reports", icon: FileText, go: "audit-logs" });
  }
  if (pos.includes("technical")) {
    positionExtra.push({ label: "IT Support Requests", icon: ShieldAlert, go: "audit-logs" });
    positionExtra.push({ label: "Platform Status", icon: Briefcase, go: "grants-assets" });
  }
  if (pos.includes("marketing") || pos.includes("podcast")) {
    positionExtra.push({ label: "Campaign Reports", icon: FileText, go: "audit-logs" });
    positionExtra.push({ label: "Content Calendar", icon: Calendar, go: "self-service" });
  }
  if (pos.includes("graphic")) {
    positionExtra.push({ label: "Design Assignments", icon: FileText, go: "self-service" });
    positionExtra.push({ label: "My Deliverables", icon: Briefcase, go: "self-service" });
  }
  if (pos.includes("meal")) {
    positionExtra.push({ label: "Monitoring Data", icon: FileText, go: "audit-logs" });
    positionExtra.push({ label: "Indicator Tracking", icon: CheckCircle2, go: "audit-logs" });
  }
  if (pos.includes("country trainer") || pos.includes("planter")) {
    positionExtra.push({ label: "Field Activity", icon: Calendar, go: "self-service" });
    positionExtra.push({ label: "Regional Reports", icon: FileText, go: "audit-logs" });
  }
  if (pos.includes("enterprise")) {
    positionExtra.push({ label: "Enterprise Ops", icon: Briefcase, go: "grants-assets" });
    positionExtra.push({ label: "Business Records", icon: FileText, go: "audit-logs" });
  }
  if (pos.includes("school certification")) {
    positionExtra.push({ label: "Certification Queue", icon: CheckCircle2, go: "audit-logs" });
    positionExtra.push({ label: "School Records", icon: FileText, go: "audit-logs" });
  }
  if (pos.includes("tier 3") || pos.includes("onevoice")) {
    positionExtra.push({ label: "Tier 3 Activities", icon: Briefcase, go: "self-service" });
    positionExtra.push({ label: "Milestones", icon: CheckCircle2, go: "grants-assets" });
  }
  if (pos.includes("tier 5") || pos.includes("household")) {
    positionExtra.push({ label: "Household Certification", icon: CheckCircle2, go: "audit-logs" });
    positionExtra.push({ label: "Field Records", icon: FileText, go: "self-service" });
  }
  // De-duplicate against the role-based set by label
  const roleLabels = new Set(quickActions.map((a) => a.label));
  positionExtra.filter((a) => !roleLabels.has(a.label)).forEach((a) => quickActions.push(a));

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
      />,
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
      />,
    );
    kpiCards.push(
      <StatCard
        key="budget"
        label="Budget Used"
        value={`${budgetPct}%`}
        hint={`$${totalSpent.toLocaleString()} of $${totalBudget.toLocaleString()}`}
        icon={FolderKanban}
        tone={budgetPct > 85 ? "warning" : "positive"}
      />,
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
      />,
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
      />,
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
    />,
  );

  // Augment with role-specific KPIs from the dashboard-role-data module
  const extraKpis = roleDashboardKpis(state, currentUser);
  const seenKpiKeys = new Set<string>(["staff", "fin", "budget", "leave", "proc", "notif"]);
  extraKpis.forEach((k) => {
    if (!seenKpiKeys.has(k.key)) {
      kpiCards.push(
        <StatCard
          key={k.key}
          label={k.label}
          value={k.value}
          hint={k.hint}
          icon={Landmark}
          tone={k.tone}
        />,
      );
    }
  });

  // Position-aware context for dashboard personalisation
  const position = currentUser.position ?? currentUser.jobTitle;
  const dept = state.departments.find((d) => d.id === currentUser.departmentId);
  const reportsTo = currentUser.supervisorId
    ? (state.users.find((u) => u.id === currentUser.supervisorId) ?? null)
    : null;
  const directReportCount = state.users.filter((u) => u.supervisorId === currentUser.id).length;
  const deptBudgetPct =
    dept && dept.budgetAllocated > 0
      ? Math.round((dept.budgetSpent / dept.budgetAllocated) * 100)
      : 0;

  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-5">
      {/* Position-aware welcome header */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-[13px] text-muted-foreground uppercase tracking-wide">{today}</p>
            <h1 className="text-[28px] font-bold text-foreground tracking-tight">
              {isExec
                ? `Executive overview, ${currentUser.name.split(" ")[0]}`
                : `Welcome, ${currentUser.name.split(" ")[0]}`}
            </h1>
            <p className="text-[15px] text-muted-foreground">
              {position}
              {dept ? ` · ${dept.name}` : ""} ·{" "}
              <span className="font-semibold text-primary">{currentUser.employeeId}</span>
            </p>
            {reportsTo && (
              <p className="text-[13px] text-muted-foreground">
                Reports to <span className="font-medium text-foreground">{reportsTo.name}</span> ·{" "}
                {reportsTo.position ?? reportsTo.jobTitle}
              </p>
            )}
            {isSupervisor && directReportCount > 0 && (
              <p className="text-[13px] text-muted-foreground">
                Direct reports:{" "}
                <span className="font-medium text-foreground">{directReportCount}</span> team member
                {directReportCount === 1 ? "" : "s"}
                {dept ? ` across ${dept.name}` : ""}
              </p>
            )}
            {isEmployee &&
              dept &&
              dept.headName &&
              dept.headName !== currentUser.name &&
              !isSupervisor && (
                <p className="text-[13px] text-muted-foreground">
                  Department head:{" "}
                  <span className="font-medium text-foreground">{dept.headName}</span>
                </p>
              )}
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <span className="text-[13px] px-2.5 py-1 rounded bg-primary/10 text-primary font-bold uppercase tracking-wide">
              {role.replace(/_/g, " ")}
            </span>
            {dept && (isSupervisor || isExec) && (
              <span className="text-[13px] text-muted-foreground">
                Dept budget used:{" "}
                <span
                  className={`font-semibold ${
                    deptBudgetPct > 85 ? "text-warning" : "text-foreground"
                  }`}
                >
                  {deptBudgetPct}%
                </span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">{kpiCards}</div>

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
            <EmptyState message="No pending tasks for your role." hint="All caught up." />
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
                  <span className="text-xs font-semibold text-foreground flex-1">{a.label}</span>
                  <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
                </button>
              );
            })
          )}
        </SectionCard>
      </div>

      {isExec && (
        <SectionCard
          title="Executive Reporting & Departmental Oversight"
          description="Consolidated departmental reports, follow-up actions, and authorized reporting channels"
          icon={Network}
          actions={
            <PrimaryButton onClick={() => onNavigate("reporting")}>
              <ArrowUpRight className="w-4 h-4" />
              Open Executive Inbox
            </PrimaryButton>
          }
          bodyClassName="space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-lg border border-border bg-card">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Departmental Reports
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Review consolidated submissions from VLC, Finance, HR and other configured
                Department Leads.
              </p>
            </div>
            <div className="p-3.5 rounded-lg border border-border bg-card">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Executive Follow-Up Actions
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Assign and monitor time-bound operational follow-up tasks to leads with status
                tracking.
              </p>
            </div>
            <div className="p-3.5 rounded-lg border border-border bg-card">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Authorized Direct Routing
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Accept direct submissions from Team Leads only when authorized by Super Admin
                configuration.
              </p>
            </div>
          </div>
        </SectionCard>
      )}

      {/* Your team & reporting line */}
      <SectionCard
        title="Your Team"
        description="Who you report to and who reports to you"
        icon={GitBranch}
        bodyClassName="grid grid-cols-1 md:grid-cols-2 gap-3"
      >
        {/* Reports to */}
        <div className="rounded-lg border border-border bg-card p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-emerald-600">
            <ArrowUp className="w-3.5 h-3.5" />
            <span className="text-[11px] font-bold uppercase tracking-wide">Reports to</span>
          </div>
          {reportsTo ? (
            <div className="text-[13px]">
              <div className="font-semibold text-foreground">{reportsTo.name}</div>
              <div className="text-[11px] text-muted-foreground">
                {reportsTo.position ?? reportsTo.jobTitle}
              </div>
            </div>
          ) : (
            <p className="text-[12px] text-foreground font-medium">
              You are the Executive Director.
            </p>
          )}
        </div>
        {/* Direct reports */}
        <div className="rounded-lg border border-border bg-card p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-blue-600">
            <ArrowDown className="w-3.5 h-3.5" />
            <span className="text-[11px] font-bold uppercase tracking-wide">
              Direct reports ({directReportCount})
            </span>
          </div>
          {directReportCount > 0 ? (
            <div className="space-y-0.5">
              {state.users
                .filter((u) => u.supervisorId === currentUser.id)
                .slice(0, 5)
                .map((r) => (
                  <div key={r.id} className="text-[12px] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    <span className="text-foreground font-medium">{r.name}</span>
                    <span className="text-muted-foreground text-[10px]">
                      ({r.position ?? r.jobTitle})
                    </span>
                  </div>
                ))}
              {directReportCount > 5 && (
                <p className="text-[10px] text-muted-foreground">+{directReportCount - 5} more</p>
              )}
            </div>
          ) : (
            <p className="text-[12px] text-muted-foreground">No direct reports.</p>
          )}
        </div>
      </SectionCard>
      {canViewActivityFeed && (
        <SectionCard
          title="Recent Activity"
          description="Latest recorded actions"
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
                  <p className="text-foreground text-[11px] leading-snug">{log.details}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {log.actorName} · {log.actorRole.replace(/_/g, " ")}
                  </p>
                </div>
              </div>
            ))
          )}
        </SectionCard>
      )}
    </div>
  );
}

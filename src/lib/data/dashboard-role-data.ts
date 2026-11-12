import type { IMSState } from "../ims-store";
import type { UserAccount } from "../ims-types";

/**
 * Role-specific dashboard task + KPI derivation (chunk 04).
 *
 * Each role sees only the tasks and metrics its permissions allow. This module
 * keeps the role-switching logic out of the (already large) ExecutiveDashboard
 * component and returns plain, permission-safe data the dashboard can render.
 */
export interface DashboardTask {
  ref: string;
  title: string;
  status: string;
  action: string;
  go: string;
}

export interface DashboardKpi {
  key: string;
  label: string;
  value: number | string;
  hint: string;
  tone: "neutral" | "pending" | "positive" | "warning" | "muted";
}

const STAFF_PREFIX = (n: string) => n.split(" ")[0];

export function roleDashboardTasks(state: IMSState, user: UserAccount): DashboardTask[] {
  const tasks: DashboardTask[] = [];
  const role = user.role;

  // Employee — own pending submissions
  if (role === "employee") {
    state.leaveRequests
      .filter(
        (l) => l.employeeId === user.employeeId && l.status !== "Approved" && l.status !== "Filed",
      )
      .forEach((l) =>
        tasks.push({
          ref: l.reference,
          title: `${l.leaveType} — ${l.daysRequested}d`,
          status: l.status,
          action: "Track status",
          go: "self-service",
        }),
      );
  }

  // Supervisor — leave/overtime awaiting review
  if (role === "supervisor" || role === "line_manager") {
    state.leaveRequests
      .filter((l) => l.status === "Submitted")
      .forEach((l) =>
        tasks.push({
          ref: l.reference,
          title: `${l.employeeName} — ${l.leaveType}`,
          status: l.status,
          action: "Review leave",
          go: "hr-module",
        }),
      );
    state.workPlans
      .filter((w) => w.status === "Overdue")
      .slice(0, 6)
      .forEach((w) =>
        tasks.push({
          ref: w.reference,
          title: w.activity,
          status: w.status,
          action: "Coordinate follow-up",
          go: "departments",
        }),
      );
  }

  // HR Admin — profile changes + leave validation
  if (role === "hr_admin" || role === "system_admin") {
    state.profileChangeRequests
      .filter((r) => r.status === "Pending HR Review")
      .forEach((r) =>
        tasks.push({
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
        tasks.push({
          ref: l.reference,
          title: `${l.employeeName} — validation`,
          status: l.status,
          action: "Validate leave",
          go: "hr-module",
        }),
      );
  }

  // Finance Staff — newly submitted financial requests
  if (role === "staff_finance") {
    state.financialRequests
      .filter((f) => f.status === "Submitted to Staff Finance")
      .forEach((f) =>
        tasks.push({
          ref: f.reference,
          title: `${f.formCode} — ${f.payee}`,
          status: f.status,
          action: "Prepare voucher",
          go: "finance-module",
        }),
      );
  }

  // Finance Management — review queues
  if (role === "management_finance") {
    state.financialRequests
      .filter(
        (f) => f.status === "Admin Finance Review" || f.status === "Management Finance Review",
      )
      .forEach((f) =>
        tasks.push({
          ref: f.reference,
          title: `${f.formCode} — ${f.payee} review`,
          status: f.status,
          action: "Review & reconcile",
          go: "finance-module",
        }),
      );
  }

  // Finance Admin — release approved payments
  if (role === "admin_finance" || role === "finance_admin") {
    state.financialRequests
      .filter((f) => f.status === "Approved by Executive Director")
      .forEach((f) =>
        tasks.push({
          ref: f.reference,
          title: `${f.formCode} — ${f.payee} (${f.currency} ${f.amount.toLocaleString()})`,
          status: f.status,
          action: "Release payment",
          go: "finance-module",
        }),
      );
  }

  // Executive Director — final approvals + escalations
  if (role === "executive_director" || role === "board") {
    state.financialRequests
      .filter((f) => f.status === "Awaiting Executive Director Approval")
      .forEach((f) =>
        tasks.push({
          ref: f.reference,
          title: `${f.formCode} — ${f.payee} (${f.currency} ${f.amount.toLocaleString()})`,
          status: f.status,
          action: "Final approval",
          go: "finance-module",
        }),
      );
    state.risks
      .filter((r) => r.status === "Escalated")
      .slice(0, 4)
      .forEach((r) =>
        tasks.push({
          ref: r.reference,
          title: `Risk: ${r.description.slice(0, 60)}`,
          status: r.status,
          action: "Escalation review",
          go: "audit-logs",
        }),
      );
  }

  // Project / Grant Owner — reporting-due grants
  if (role === "grant_owner") {
    state.projects
      .filter((g) => g.status === "Reporting Due" || g.status === "Active")
      .slice(0, 6)
      .forEach((g) =>
        tasks.push({
          ref: g.code,
          title: `${g.title} — ${g.donor}`,
          status: g.status,
          action: "Review grant",
          go: "grants-assets",
        }),
      );
  }

  // Compliance Officer — overdue obligations + open risks
  if (role === "compliance_officer") {
    state.compliance
      .filter((o) => o.status === "Overdue")
      .slice(0, 6)
      .forEach((o) =>
        tasks.push({
          ref: o.reference,
          title: o.obligation,
          status: o.status,
          action: "Resolve obligation",
          go: "audit-logs",
        }),
      );
    state.risks
      .filter((r) => r.status === "Escalated")
      .slice(0, 4)
      .forEach((r) =>
        tasks.push({
          ref: r.reference,
          title: r.description.slice(0, 60),
          status: r.status,
          action: "Mitigate risk",
          go: "audit-logs",
        }),
      );
  }

  // COO / Lead Admin — overdue work plans across departments
  if (role === "lead_admin") {
    state.workPlans
      .filter((w) => w.status === "Overdue")
      .slice(0, 6)
      .forEach((w) =>
        tasks.push({
          ref: w.reference,
          title: w.activity,
          status: w.status,
          action: "Coordinate follow-up",
          go: "departments",
        }),
      );
  }

  return tasks.slice(0, 8);
}

export function roleDashboardKpis(state: IMSState, user: UserAccount): DashboardKpi[] {
  const kpis: DashboardKpi[] = [];
  const role = user.role;
  const dept = state.departments.find((d) => d.id === user.departmentId) ?? null;
  const deptBudgetPct =
    dept && dept.budgetAllocated > 0
      ? Math.round((dept.budgetSpent / dept.budgetAllocated) * 100)
      : 0;
  const totalBudget = state.departments.reduce((a, d) => a + d.budgetAllocated, 0);
  const totalSpent = state.departments.reduce((a, d) => a + d.budgetSpent, 0);

  if (role === "executive_director" || role === "board") {
    kpis.push(
      {
        key: "staff",
        label: "Active Staff",
        value: state.users.length,
        hint: "Workforce",
        tone: "neutral",
      },
      {
        key: "fin",
        label: "Pending Approvals",
        value: state.financialRequests.filter(
          (f) => f.status === "Awaiting Executive Director Approval",
        ).length,
        hint: "Final sign-off queue",
        tone: "pending",
      },
      {
        key: "budget",
        label: "Org Budget Used",
        value: totalBudget > 0 ? `${Math.round((totalSpent / totalBudget) * 100)}%` : "0%",
        hint: `MWK ${totalSpent.toLocaleString()} of ${totalBudget.toLocaleString()}`,
        tone: "positive",
      },
      {
        key: "risk",
        label: "Escalated Risks",
        value: state.risks.filter((r) => r.status === "Escalated").length,
        hint: "Requires board attention",
        tone: "warning",
      },
    );
  }

  if (role === "admin_finance" || role === "finance_admin") {
    kpis.push(
      {
        key: "release",
        label: "Payments to Release",
        value: state.financialRequests.filter((f) => f.status === "Approved by Executive Director")
          .length,
        hint: "Authorised by ED",
        tone: "pending",
      },
      {
        key: "paid",
        label: "Released & Reconciled",
        value: state.financialRequests.filter((f) => f.status === "Paid & Reconciled").length,
        hint: "This period",
        tone: "positive",
      },
      {
        key: "dept-budget",
        label: "Dept Budget Used",
        value: `${deptBudgetPct}%`,
        hint: dept?.name ?? "—",
        tone: "neutral",
      },
    );
  }

  if (role === "management_finance") {
    kpis.push(
      {
        key: "review",
        label: "In Finance Review",
        value: state.financialRequests.filter(
          (f) => f.status === "Admin Finance Review" || f.status === "Management Finance Review",
        ).length,
        hint: "Awaiting reconciliation",
        tone: "pending",
      },
      {
        key: "budget2",
        label: "Org Budget Used",
        value: totalBudget > 0 ? `${Math.round((totalSpent / totalBudget) * 100)}%` : "0%",
        hint: "Organisation-wide",
        tone: "positive",
      },
    );
  }

  if (role === "staff_finance") {
    kpis.push({
      key: "prep",
      label: "Requests to Prepare",
      value: state.financialRequests.filter((f) => f.status === "Submitted to Staff Finance")
        .length,
      hint: "Vouchers pending",
      tone: "pending",
    });
  }

  if (role === "hr_admin") {
    kpis.push(
      {
        key: "staff",
        label: "Total Employees",
        value: state.users.length,
        hint: "On payroll",
        tone: "neutral",
      },
      {
        key: "prof",
        label: "Profile Changes",
        value: state.profileChangeRequests.filter((r) => r.status === "Pending HR Review").length,
        hint: "Awaiting review",
        tone: "pending",
      },
      {
        key: "leave2",
        label: "Leave to Validate",
        value: state.leaveRequests.filter((l) => l.status === "Supervisor Approved").length,
        hint: "Supervisor-approved",
        tone: "pending",
      },
    );
  }

  if (role === "line_manager") {
    const directReports = state.users.filter((u) => u.supervisorId === user.id);
    kpis.push(
      {
        key: "team",
        label: "Direct Reports",
        value: directReports.length,
        hint: "Your team",
        tone: "neutral",
      },
      {
        key: "leave3",
        label: "Leave Requests",
        value: state.leaveRequests.filter((l) => l.status === "Submitted").length,
        hint: "Awaiting your review",
        tone: "pending",
      },
      {
        key: "dept-budget2",
        label: "Dept Budget Used",
        value: `${deptBudgetPct}%`,
        hint: dept?.name ?? "—",
        tone: "positive",
      },
    );
  }

  if (role === "grant_owner") {
    kpis.push(
      {
        key: "grants",
        label: "Active Grants",
        value: state.projects.filter((g) => g.status === "Active").length,
        hint: "Managed",
        tone: "neutral",
      },
      {
        key: "reporting",
        label: "Reports Due",
        value: state.projects.filter((g) => g.status === "Reporting Due").length,
        hint: "Donor reporting",
        tone: "warning",
      },
    );
  }

  if (role === "compliance_officer") {
    kpis.push(
      {
        key: "oblig2",
        label: "Overdue Obligations",
        value: state.compliance.filter((o) => o.status === "Overdue").length,
        hint: "Statutory & donor",
        tone: "warning",
      },
      {
        key: "risks2",
        label: "Escalated Risks",
        value: state.risks.filter((r) => r.status === "Escalated").length,
        hint: "Needs mitigation",
        tone: "pending",
      },
    );
  }

  if (role === "lead_admin") {
    kpis.push(
      {
        key: "depts",
        label: "Departments",
        value: state.departments.length,
        hint: "Operational units",
        tone: "neutral",
      },
      {
        key: "overdue",
        label: "Overdue Activities",
        value: state.workPlans.filter((w) => w.status === "Overdue").length,
        hint: "Across departments",
        tone: "warning",
      },
    );
  }

  if (role === "auditor" || role === "independent_reviewer") {
    kpis.push(
      {
        key: "audit",
        label: "Audit Log Entries",
        value: state.auditLogs.length,
        hint: "Read-only trail",
        tone: "neutral",
      },
      {
        key: "findings",
        label: "Open Findings",
        value: state.risks.filter((r) => r.status !== "Closed").length,
        hint: "Under review",
        tone: "pending",
      },
    );
  }

  if (role === "employee") {
    const myLeave = state.leaveRequests.filter((l) => l.employeeId === user.employeeId);
    kpis.push(
      {
        key: "bal",
        label: "Leave Balance",
        value: user.leaveBalance?.annual ?? 0,
        hint: "Annual days",
        tone: "positive",
      },
      {
        key: "myreq",
        label: "My Requests",
        value: myLeave.length,
        hint: "Submitted",
        tone: "neutral",
      },
      {
        key: "pend2",
        label: "Pending",
        value: myLeave.filter((l) => l.status !== "Approved" && l.status !== "Filed").length,
        hint: "In review",
        tone: "pending",
      },
    );
  }

  // Unread notifications for every role
  const unread = state.notifications.filter(
    (n) => !n.read && (n.recipientRole === role || n.recipientEmployeeId === user.employeeId),
  ).length;
  kpis.push({
    key: "notif",
    label: "Notifications",
    value: unread,
    hint: "Unread",
    tone: unread > 0 ? "pending" : "muted",
  });

  return kpis;
}

export function roleQuickActions(role: UserAccount["role"]): { label: string; go: string }[] {
  switch (role) {
    case "employee":
      return [
        { label: "Submit Leave", go: "self-service" },
        { label: "Submit Expense", go: "self-service" },
        { label: "Update Profile", go: "self-service" },
      ];
    case "supervisor":
    case "line_manager":
      return [
        { label: "Review Requests", go: "my-tasks" },
        { label: "Team Overview", go: "departments" },
      ];
    case "hr_admin":
    case "system_admin":
      return [
        { label: "Review HR Queue", go: "hr-module" },
        { label: "Policies", go: "policies" },
      ];
    case "staff_finance":
      return [{ label: "Prepare Vouchers", go: "finance-module" }];
    case "management_finance":
      return [
        { label: "Reconciliations", go: "finance-module" },
        { label: "Monthly Close", go: "finance-module" },
      ];
    case "admin_finance":
    case "finance_admin":
      return [
        { label: "Release Payments", go: "finance-module" },
        { label: "Post Journals", go: "finance-module" },
      ];
    case "executive_director":
    case "board":
      return [
        { label: "Approvals", go: "finance-module" },
        { label: "Organisation", go: "departments" },
        { label: "Audit", go: "audit-logs" },
      ];
    case "grant_owner":
      return [
        { label: "Grants", go: "grants-assets" },
        { label: "Partner Reports", go: "grants-assets" },
      ];
    case "compliance_officer":
      return [{ label: "Compliance", go: "audit-logs" }];
    case "auditor":
    case "independent_reviewer":
      return [{ label: "Audit Evidence", go: "audit-logs" }];
    case "lead_admin":
      return [
        { label: "Operations", go: "departments" },
        { label: "HR Workforce", go: "hr-module" },
      ];
    default:
      return [];
  }
}

export { STAFF_PREFIX };

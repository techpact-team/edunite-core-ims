/**
 * Organisational Performance Overview — consolidated management statistics
 * computed entirely from existing database records. No fictional data.
 *
 * Returns a single payload the Executive Overview renders. Uses the admin
 * client for aggregate counts (read-only) so the executive sees the whole
 * organisation regardless of RLS scoping on individual rows.
 */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { resolveCallerStaffContext } from "./server-guards";

async function adminClient() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

export interface DeptPerfRow {
  code: string;
  name: string;
  staff_count: number;
  reports_submitted: number;
  reports_pending: number;
  open_tasks: number;
  overdue_tasks: number;
  sow_accepted: number;
}

export interface OrgPerformancePayload {
  totalActiveEmployees: number;
  departments: DeptPerfRow[];
  activeProgrammes: number;
  workPlanCompletionPct: number;
  pendingDepartmentalReports: number;
  overdueAssignments: number;
  pendingExecutiveApprovals: number;
  financialCommitments: number;
  programmeImplementationPct: number;
  mealIndicatorAchievements: number;
  generatedAt: string;
}

export const getOrganisationalPerformance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const staffCtx = await resolveCallerStaffContext(context.userId);
    if (!staffCtx) return { ok: false, error: "Active staff account required." } as any;
    const admin = await adminClient();

    const today = new Date().toISOString().split("T")[0]!;

    // Active employees
    const { count: totalActiveEmployees } = await admin
      .from("emis_staff")
      .select("staff_id", { count: "exact", head: true })
      .eq("status", "active");

    // Active departments
    const { data: depts } = await admin
      .from("emis_departments")
      .select("code, name")
      .eq("status", "active")
      .order("name");

    // Staff per department
    const { data: staffByDept } = await admin
      .from("emis_staff")
      .select("department_code")
      .eq("status", "active");
    const staffCount: Record<string, number> = {};
    for (const s of staffByDept ?? []) {
      const c = (s as any).department_code;
      if (c) staffCount[c] = (staffCount[c] ?? 0) + 1;
    }

    // Executive reports by department + status
    const { data: execReports } = await admin
      .from("emis_executive_reports")
      .select("department_code, status");
    const { data: opReports } = await admin
      .from("emis_operational_reports")
      .select("department_code, status");

    // Tasks
    const { data: tasks } = await admin
      .from("emis_staff_tasks")
      .select("department_code, progression, due_date, completed_at");
    const { count: overdueAssignments } = await admin
      .from("emis_staff_tasks")
      .select("task_id", { count: "exact", head: true })
      .in("progression", ["todo", "in_progress"])
      .lt("due_date", today)
      .is("completed_at", null);

    // Scope of work (work plans) — accepted vs total
    const { data: sow } = await admin
      .from("emis_scope_of_work")
      .select("department_code, status");

    // Programmes
    const { count: activeProgrammes } = await admin
      .from("emis_programme_activities")
      .select("activity_id", { count: "exact", head: true })
      .in("status", ["active", "in_progress", "ongoing"]);
    const { count: totalProgrammes } = await admin
      .from("emis_programme_activities")
      .select("activity_id", { count: "exact", head: true });

    // Pending executive approvals — leave requests submitted + cross-dept forwarded to ED
    const { count: leavePending } = await admin
      .from("emis_leave_requests")
      .select("leave_id", { count: "exact", head: true })
      .eq("status", "submitted");
    const { count: crossFwd } = await admin
      .from("emis_cross_dept_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "Forwarded to Executive Director");

    // Financial commitments — total amount of financial requests (committed spend)
    const { data: finRows } = await admin
      .from("emis_financial_requests")
      .select("amount, currency");
    let financialCommitments = 0;
    for (const f of finRows ?? []) {
      const amt = Number((f as any).amount) || 0;
      financialCommitments += amt;
    }

    // MEAL indicator achievements — count of meal checks with a positive result
    const { count: mealChecks } = await admin
      .from("emis_meal_checks")
      .select("check_id", { count: "exact", head: true });
    const { data: mealResults } = await admin
      .from("emis_meal_checks")
      .select("result");
    let mealIndicatorAchievements = 0;
    for (const m of mealResults ?? []) {
      const r = String((m as any).result ?? "").toLowerCase();
      if (r === "pass" || r === "met" || r === "achieved" || r === "yes" || r === "true")
        mealIndicatorAchievements += 1;
    }

    // Build per-department performance rows.
    const deptRows: DeptPerfRow[] = (depts ?? []).map((d: any) => {
      const code = d.code;
      const execForDept = (execReports ?? []).filter((r: any) => r.department_code === code);
      const opForDept = (opReports ?? []).filter((r: any) => r.department_code === code);
      const reportsSubmitted = execForDept.length + opForDept.length;
      const reportsPending =
        execForDept.filter((r: any) => r.status === "submitted").length +
        opForDept.filter((r: any) => r.status === "submitted").length;
      const tasksForDept = (tasks ?? []).filter((t: any) => t.department_code === code);
      const openTasks = tasksForDept.filter(
        (t: any) => t.progression === "todo" || t.progression === "in_progress",
      ).length;
      const overdueTasks = tasksForDept.filter(
        (t: any) =>
          (t.progression === "todo" || t.progression === "in_progress") &&
          t.due_date &&
          t.due_date < today &&
          !t.completed_at,
      ).length;
      const sowAccepted = (sow ?? []).filter(
        (s: any) => s.department_code === code && s.status === "accepted",
      ).length;
      return {
        code,
        name: d.name,
        staff_count: staffCount[code] ?? 0,
        reports_submitted: reportsSubmitted,
        reports_pending: reportsPending,
        open_tasks: openTasks,
        overdue_tasks: overdueTasks,
        sow_accepted: sowAccepted,
      };
    });

    // Work plan completion — accepted SoW / total SoW (0 if none).
    const totalSow = (sow ?? []).length;
    const acceptedSow = (sow ?? []).filter((s: any) => s.status === "accepted").length;
    const workPlanCompletionPct = totalSow > 0 ? Math.round((acceptedSow / totalSow) * 100) : 0;

    // Programme implementation progress — active / total (0 if none).
    const programmeImplementationPct =
      totalProgrammes && totalProgrammes > 0
        ? Math.round(((activeProgrammes ?? 0) / totalProgrammes) * 100)
        : 0;

    const pendingDepartmentalReports =
      (execReports ?? []).filter((r: any) => r.status === "submitted").length +
      (opReports ?? []).filter((r: any) => r.status === "submitted").length;

    const payload: OrgPerformancePayload = {
      totalActiveEmployees: totalActiveEmployees ?? 0,
      departments: deptRows,
      activeProgrammes: activeProgrammes ?? 0,
      workPlanCompletionPct,
      pendingDepartmentalReports,
      overdueAssignments: overdueAssignments ?? 0,
      pendingExecutiveApprovals: (leavePending ?? 0) + (crossFwd ?? 0),
      financialCommitments,
      programmeImplementationPct,
      mealIndicatorAchievements,
      mealChecksTotal: mealChecks ?? 0,
      generatedAt: new Date().toISOString(),
    } as any;

    return { ok: true, data: payload };
  });

/**
 * DepartmentalPerformance — department-level performance & accountability
 * monitoring for Edunite2Serve IMS.
 *
 * Derives all indicators from actual records (emis_work_items, emis_notifications)
 * rather than arbitrary scores. Provides:
 *  - Tasks completed / overdue per department
 *  - Approval turnaround times
 *  - Workflow completion times
 *  - Outstanding requests
 *  - Staff workload
 *  - Operational efficiency trends
 *
 * Visibility is role-scoped: department leads see their own department;
 * executive leadership and super admin see organisation-wide. RLS on the
 * underlying tables enforces this at the database level.
 *
 * Schema notes:
 *  - emis_departments uses `code` as the key (no numeric id).
 *  - emis_work_items uses `department_code`, `work_id`, `due_at`, `updated_at`.
 *  - emis_notifications has no department column; outstanding requests are
 *    counted from work-item statuses instead.
 */
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeData } from "../use-realtime";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Timer,
  Users,
  TrendingUp,
  RefreshCw,
} from "lucide-react";
import { StatusBarChart } from "./ui/DataCharts";

interface DeptMetric {
  departmentCode: string;
  departmentName: string;
  tasksCompleted: number;
  tasksOverdue: number;
  tasksInProgress: number;
  avgCompletionHours: number | null;
  outstandingRequests: number;
  staffWorkload: number;
  efficiencyPct: number;
}

interface OrgMetric {
  totalCompleted: number;
  totalOverdue: number;
  totalInProgress: number;
  totalOutstanding: number;
  orgEfficiencyPct: number;
  byDepartment: DeptMetric[];
}

const deptNameCache: Record<string, string> = {};

async function loadDepartments(): Promise<Record<string, string>> {
  const { data } = await supabase.from("emis_departments").select("code, name");
  const map: Record<string, string> = {};
  (data ?? []).forEach((d: any) => {
    map[d.code] = d.name;
  });
  Object.assign(deptNameCache, map);
  return map;
}

function hoursBetween(from: string, to: string): number {
  const ms = new Date(to).getTime() - new Date(from).getTime();
  return ms > 0 ? ms / 3_600_000 : 0;
}

export function DepartmentalPerformance({
  scope = "org",
  departmentCode,
}: {
  /** "org" for executive overview, "dept" for a single department. */
  scope?: "org" | "dept";
  departmentCode?: string;
}) {
  const [metrics, setMetrics] = useState<OrgMetric | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const depts = await loadDepartments();

      let workItemsQuery = supabase
        .from("emis_work_items")
        .select(
          "work_id, department_code, status, created_at, updated_at, due_at, assigned_to_staff_id, owner_staff_id",
        );
      if (scope === "dept" && departmentCode) {
        workItemsQuery = workItemsQuery.eq("department_code", departmentCode);
      }
      const { data: workItems, error: wErr } = await workItemsQuery;

      if (wErr) {
        throw new Error(wErr.message || "Failed to load metrics");
      }

      const byDeptMap: Record<string, DeptMetric> = {};
      const now = Date.now();

      (workItems ?? []).forEach((item: any) => {
        const code = item.department_code || "unassigned";
        if (!byDeptMap[code]) {
          byDeptMap[code] = {
            departmentCode: code,
            departmentName: depts[code] || deptNameCache[code] || code,
            tasksCompleted: 0,
            tasksOverdue: 0,
            tasksInProgress: 0,
            avgCompletionHours: null,
            outstandingRequests: 0,
            staffWorkload: 0,
            efficiencyPct: 0,
          };
        }
        const m = byDeptMap[code];
        const status = (item.status || "").toLowerCase();
        if (status === "completed" || status === "verified" || status === "archived") {
          m.tasksCompleted += 1;
          if (item.created_at && item.updated_at) {
            m.avgCompletionHours =
              (m.avgCompletionHours ?? 0) + hoursBetween(item.created_at, item.updated_at);
          }
        } else if (status === "in progress" || status === "assigned" || status === "under review") {
          m.tasksInProgress += 1;
          const refDate = item.due_at || item.created_at;
          if (refDate) {
            const ageHours = (now - new Date(refDate).getTime()) / 3_600_000;
            if (ageHours > 72) m.tasksOverdue += 1;
          }
        } else if (status === "pending" || status === "submitted" || status === "draft") {
          m.outstandingRequests += 1;
        }
        if (item.assigned_to_staff_id) m.staffWorkload += 1;
      });

      Object.values(byDeptMap).forEach((m) => {
        if (m.tasksCompleted > 0) {
          m.avgCompletionHours = m.avgCompletionHours
            ? m.avgCompletionHours / m.tasksCompleted
            : null;
        } else {
          m.avgCompletionHours = null;
        }
        const total = m.tasksCompleted + m.tasksOverdue + m.tasksInProgress;
        m.efficiencyPct = total > 0 ? Math.round((m.tasksCompleted / total) * 100) : 0;
      });

      const byDepartment = Object.values(byDeptMap).sort((a, b) =>
        a.departmentName.localeCompare(b.departmentName),
      );

      const totalCompleted = byDepartment.reduce((s, d) => s + d.tasksCompleted, 0);
      const totalOverdue = byDepartment.reduce((s, d) => s + d.tasksOverdue, 0);
      const totalInProgress = byDepartment.reduce((s, d) => s + d.tasksInProgress, 0);
      const totalOutstanding = byDepartment.reduce((s, d) => s + d.outstandingRequests, 0);
      const denom = totalCompleted + totalOverdue + totalInProgress;
      const orgEfficiencyPct = denom > 0 ? Math.round((totalCompleted / denom) * 100) : 0;

      setMetrics({
        totalCompleted,
        totalOverdue,
        totalInProgress,
        totalOutstanding,
        orgEfficiencyPct,
        byDepartment,
      });
    } catch (e: any) {
      setError(e?.message || "Unable to load performance data");
      setMetrics({
        totalCompleted: 0,
        totalOverdue: 0,
        totalInProgress: 0,
        totalOutstanding: 0,
        orgEfficiencyPct: 0,
        byDepartment: [],
      });
    } finally {
      setLoading(false);
    }
  }, [scope, departmentCode]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useRealtimeData(["emis_work_items", "emis_notifications", "emis_hr_requests"], {
    onChange: refresh,
    onReconnect: refresh,
    initialSync: false,
  });

  if (loading && !metrics) {
    return (
      <div className="bg-card border border-border rounded-xl p-6 text-sm text-muted-foreground flex items-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin" /> Loading performance metrics…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      {metrics && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <KpiCard
              label="Completed"
              value={metrics.totalCompleted}
              icon={CheckCircle2}
              tone="positive"
            />
            <KpiCard
              label="In Progress"
              value={metrics.totalInProgress}
              icon={Clock}
              tone="pending"
            />
            <KpiCard
              label="Overdue"
              value={metrics.totalOverdue}
              icon={AlertTriangle}
              tone="warning"
            />
            <KpiCard
              label="Outstanding"
              value={metrics.totalOutstanding}
              icon={Timer}
              tone="pending"
            />
            <KpiCard
              label="Efficiency"
              value={`${metrics.orgEfficiencyPct}%`}
              icon={TrendingUp}
              tone="positive"
            />
          </div>

          {metrics.byDepartment.length > 0 && (
            <StatusBarChart
              title="Tasks Completed by Department"
              subtitle="Completed work items recorded per department"
              data={metrics.byDepartment.map((d) => ({
                name: d.departmentCode,
                value: d.tasksCompleted,
              }))}
            />
          )}

          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                Departmental Performance Breakdown
              </h3>
              <button
                onClick={refresh}
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Refresh
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/40 text-xs uppercase font-bold text-muted-foreground">
                  <tr>
                    <th className="py-2.5 px-3">Department</th>
                    <th className="py-2.5 px-3 text-center">Completed</th>
                    <th className="py-2.5 px-3 text-center">In Progress</th>
                    <th className="py-2.5 px-3 text-center">Overdue</th>
                    <th className="py-2.5 px-3 text-center">Outstanding</th>
                    <th className="py-2.5 px-3 text-center">Avg Completion</th>
                    <th className="py-2.5 px-3 text-center">Efficiency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {metrics.byDepartment.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-muted-foreground text-sm">
                        No operational data yet. As tasks and requests are created, performance
                        indicators will appear here.
                      </td>
                    </tr>
                  ) : (
                    metrics.byDepartment.map((d) => (
                      <tr key={d.departmentCode} className="hover:bg-muted/20">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-foreground">{d.departmentName}</div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {d.departmentCode}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-emerald-600 dark:text-emerald-400">
                          {d.tasksCompleted}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-blue-600 dark:text-blue-400">
                          {d.tasksInProgress}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-amber-600 dark:text-amber-400">
                          {d.tasksOverdue}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-foreground">
                          {d.outstandingRequests}
                        </td>
                        <td className="py-2.5 px-3 text-center text-xs text-muted-foreground">
                          {d.avgCompletionHours != null
                            ? `${d.avgCompletionHours.toFixed(1)}h`
                            : "—"}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <EfficiencyBar pct={d.efficiencyPct} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function KpiCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number | string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "positive" | "pending" | "warning" | "neutral";
}) {
  const toneClass =
    tone === "positive"
      ? "text-emerald-600 dark:text-emerald-400"
      : tone === "warning"
        ? "text-amber-600 dark:text-amber-400"
        : tone === "pending"
          ? "text-blue-600 dark:text-blue-400"
          : "text-foreground";
  return (
    <div className="bg-card border border-border rounded-xl p-3 space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        <Icon className={`w-4 h-4 ${toneClass}`} />
      </div>
      <p className={`text-2xl font-bold ${toneClass}`}>{value}</p>
    </div>
  );
}

function EfficiencyBar({ pct }: { pct: number }) {
  const color = pct >= 75 ? "bg-emerald-500" : pct >= 50 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="flex items-center gap-2 justify-center">
      <div className="w-16 h-2 rounded-full bg-muted overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
      <span className="text-xs font-semibold text-foreground tabular-nums">{pct}%</span>
    </div>
  );
}

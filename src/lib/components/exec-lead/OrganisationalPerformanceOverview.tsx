/**
 * OrganisationalPerformanceOverview — consolidated management overview.
 *
 * All statistics are computed from existing database records via the
 * getOrganisationalPerformance server function. No fictional data; a failed
 * query shows an error, never a misleading zero.
 */
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Users,
  Building2,
  FolderKanban,
  ClipboardCheck,
  AlertTriangle,
  ShieldCheck,
  Wallet,
  TrendingUp,
  Target,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import {
  getOrganisationalPerformance,
  type OrgPerformancePayload,
} from "../../organisational-performance.functions";
import { SectionCard, SecondaryButton } from "../ui-primitives";
import { errorMsg, todayISO } from "./execShared";
import { EmptyState } from "./execUi";

function KpiTile({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string | number;
  hint: string;
  icon: any;
  tone: "primary" | "info" | "success" | "warning" | "danger";
}) {
  const toneClass: Record<string, string> = {
    primary: "text-primary",
    info: "text-[#2696C2]",
    success: "text-[#008A65]",
    warning: "text-[#EA751B]",
    danger: "text-[#E11D48]",
  };
  return (
    <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-1">
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="text-xs font-semibold uppercase tracking-wider">{label}</span>
        <Icon className={`w-4 h-4 ${toneClass[tone]}`} />
      </div>
      <div className={`text-2xl font-black ${toneClass[tone]}`}>{value}</div>
      <p className="text-[11px] text-muted-foreground">{hint}</p>
    </div>
  );
}

function ProgressBar({ pct, label }: { pct: number; label: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-foreground">{label}</span>
        <span className="font-bold text-primary">{pct}%</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
    </div>
  );
}

export function OrganisationalPerformanceOverview({
  onNavigate,
}: {
  onNavigate: (s: any) => void;
}) {
  const fetchFn = useServerFn(getOrganisationalPerformance);
  const [data, setData] = useState<OrgPerformancePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const res = (await fetchFn()) as any;
      if (res.ok) setData(res.data);
      else setError(res.error || "Could not load organisational performance.");
    } catch (e) {
      setError(errorMsg(e));
    } finally {
      setLoading(false);
    }
  }, [fetchFn]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <RefreshCw className="w-5 h-5 text-muted-foreground animate-spin" />
        <span className="ml-3 text-sm text-muted-foreground">
          Loading organisational performance…
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <div className="p-6 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200">
          <p className="font-semibold">Performance data could not be loaded</p>
          <p className="text-sm mt-1">{error}</p>
          <p className="text-xs mt-2 text-rose-600 dark:text-rose-300">
            Statistics are not shown because the query failed — no misleading zeros are displayed.
          </p>
        </div>
        <SecondaryButton onClick={load}>
          <RefreshCw className="w-4 h-4" /> Retry
        </SecondaryButton>
      </div>
    );
  }

  if (!data) return null;
  const today = todayISO();

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Organisational Performance Overview
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Consolidated statistics computed from live records · generated{" "}
            {new Date(data.generatedAt).toLocaleString()}
          </p>
        </div>
        <SecondaryButton onClick={load}>
          <RefreshCw className="w-4 h-4" /> Refresh
        </SecondaryButton>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiTile
          label="Active Employees"
          value={data.totalActiveEmployees}
          hint="Currently active staff"
          icon={Users}
          tone="primary"
        />
        <KpiTile
          label="Active VLC Programmes"
          value={data.activeProgrammes}
          hint="Registered VLC programmes in progress"
          icon={FolderKanban}
          tone="info"
        />
        <KpiTile
          label="Pending Reports"
          value={data.pendingDepartmentalReports}
          hint="Awaiting executive review"
          icon={ClipboardCheck}
          tone="warning"
        />
        <KpiTile
          label="Overdue Assignments"
          value={data.overdueAssignments}
          hint="Past due, not completed"
          icon={AlertTriangle}
          tone="danger"
        />
        <KpiTile
          label="Pending Approvals"
          value={data.pendingExecutiveApprovals}
          hint="Leave + cross-dept requests"
          icon={ShieldCheck}
          tone="warning"
        />
        <KpiTile
          label="Commitments (MWK)"
          value={data.financialCommitments.toLocaleString()}
          hint="Eligible financial requests in MWK only"
          icon={Wallet}
          tone="primary"
        />
        <KpiTile
          label="MEAL Achievements"
          value={data.mealIndicatorAchievements}
          hint={`of ${(data as any).mealIndicatorsTotal ?? 0} verified MEAL indicators`}
          icon={Target}
          tone="success"
        />
        <KpiTile
          label="Departments"
          value={data.departments.length}
          hint="Active departments"
          icon={Building2}
          tone="info"
        />
        <KpiTile
          label="VLC Work Plans Complete"
          value={data.workPlanCompletionPct + "%"}
          hint="Completed VLC activity records"
          icon={CheckCircle2}
          tone="success"
        />
        <KpiTile
          label="VLC Programme Progress"
          value={data.programmeImplementationPct + "%"}
          hint="Activity-based progress, not active count"
          icon={TrendingUp}
          tone="primary"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard
          title="Implementation Progress"
          description="Activity completion and progress from the existing VLC programme register"
          icon={TrendingUp}
          bodyClassName="space-y-4"
        >
          <ProgressBar pct={data.workPlanCompletionPct} label="VLC Work Plan Completion" />
          <ProgressBar pct={data.programmeImplementationPct} label="VLC Programme Implementation" />
        </SectionCard>

        <SectionCard
          title="Departmental Performance"
          description="Per-department reports, tasks and work-plan status"
          icon={Building2}
          bodyClassName="space-y-2"
        >
          {data.departments.length === 0 ? (
            <EmptyState text="No active departments configured." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="text-left font-semibold px-3 py-2">Department</th>
                    <th className="text-center font-semibold px-3 py-2">Staff</th>
                    <th className="text-center font-semibold px-3 py-2">Reports</th>
                    <th className="text-center font-semibold px-3 py-2">Pending</th>
                    <th className="text-center font-semibold px-3 py-2">Open Tasks</th>
                    <th className="text-center font-semibold px-3 py-2">Overdue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.departments.map((d) => (
                    <tr
                      key={d.code}
                      className="cursor-pointer hover:bg-muted/30"
                      onClick={() => onNavigate("leads")}
                    >
                      <td className="px-3 py-2 font-medium text-foreground">
                        {d.name}
                        <span className="text-muted-foreground ml-1">({d.code})</span>
                      </td>
                      <td className="text-center px-3 py-2">{d.staff_count}</td>
                      <td className="text-center px-3 py-2">{d.reports_submitted}</td>
                      <td className="text-center px-3 py-2">
                        {d.reports_pending > 0 ? (
                          <span className="text-[#EA751B] font-semibold">{d.reports_pending}</span>
                        ) : (
                          0
                        )}
                      </td>
                      <td className="text-center px-3 py-2">{d.open_tasks}</td>
                      <td className="text-center px-3 py-2">
                        {d.overdue_tasks > 0 ? (
                          <span className="text-[#E11D48] font-semibold">{d.overdue_tasks}</span>
                        ) : (
                          0
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

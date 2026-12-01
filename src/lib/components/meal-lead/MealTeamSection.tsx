/**
 * MealTeamSection — "Team & Staff" tab of the MEAL Lead dashboard.
 *
 * The MEAL Lead oversees all MEAL staff: MEAL Assistants, Internees and
 * Volunteers. This section consolidates, from the live IMS state, the people
 * reporting to the Lead and the activity they have produced — operational
 * reports submitted, monitoring records collected, evaluations completed and
 * learning lessons logged — so the Lead can supervise the whole team and
 * pull individual reports from any team member.
 *
 * No fictional staff are seeded: the reporter list comes from the live
 * `emis_lead_inbox` RPC (the configured reporting relationships), and the
 * activity counts come from the existing MEAL module state.
 */
import { useMemo, useState } from "react";
import {
  Users,
  ClipboardList,
  BarChart3,
  PieChart,
  Lightbulb,
  Search,
  Download,
} from "lucide-react";
import { SectionCard, StatCard, EmptyState } from "../ui-primitives";
import { Badge, FieldRow } from "./MealLeadHelpers";
import type { LeadInbox, OperationalReport } from "../../types/reporting-framework";
import type {
  MealMonitoringRecord,
  MealEvaluationRecord,
  MealLearningRecord,
} from "../../ims-types";

type Reporter = LeadInbox["reporters"][number];

interface MealTeamSectionProps {
  reporters: Reporter[];
  operationalReports: OperationalReport[];
  mealMonitoring: MealMonitoringRecord[];
  mealEvaluations: MealEvaluationRecord[];
  mealLearning: MealLearningRecord[];
}

/** Classify a MEAL team member by position into Assistant / Internee / Volunteer. */
function designation(position: string): "Assistant" | "Internee" | "Volunteer" | "Team Member" {
  const p = (position || "").toLowerCase();
  if (p.includes("volunteer")) return "Volunteer";
  if (p.includes("intern")) return "Internee";
  if (
    p.includes("assistant") ||
    p.includes("monitor") ||
    p.includes("collector") ||
    p.includes("reviewer")
  )
    return "Assistant";
  return "Team Member";
}

const DESIGNATION_TONE: Record<string, string> = {
  Assistant: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  Internee: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
  Volunteer: "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300",
  "Team Member": "bg-muted text-muted-foreground",
};

export function MealTeamSection({
  reporters,
  operationalReports,
  mealMonitoring,
  mealEvaluations,
  mealLearning,
}: MealTeamSectionProps) {
  const [query, setQuery] = useState("");
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);

  // Build a per-reporter activity summary from the live MEAL state.
  const teamRows = useMemo(() => {
    return reporters.map((r) => {
      const reports = operationalReports.filter((o) => o.author_staff_id === r.reporter_staff_id);
      const monitoring = mealMonitoring.filter((m) => m.collectedBy === r.reporter_staff_id);
      const evaluations = mealEvaluations.filter((e) => e.evaluatedBy === r.reporter_staff_id);
      const learning = mealLearning.filter((l) => l.recordedBy === r.reporter_staff_id);
      const pendingReports = reports.filter((rep) => rep.status === "submitted").length;
      return {
        reporter: r,
        designation: designation(r.position),
        reports: reports.length,
        pendingReports,
        monitoring: monitoring.length,
        evaluations: evaluations.length,
        learning: learning.length,
        latestReport: reports[0],
      };
    });
  }, [reporters, operationalReports, mealMonitoring, mealEvaluations, mealLearning]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return teamRows;
    return teamRows.filter(
      (t) =>
        t.reporter.full_name.toLowerCase().includes(q) ||
        t.reporter.position.toLowerCase().includes(q) ||
        t.reporter.department_name.toLowerCase().includes(q) ||
        t.designation.toLowerCase().includes(q),
    );
  }, [teamRows, query]);

  const totals = useMemo(() => {
    return {
      assistants: teamRows.filter((t) => t.designation === "Assistant").length,
      internees: teamRows.filter((t) => t.designation === "Internee").length,
      volunteers: teamRows.filter((t) => t.designation === "Volunteer").length,
      reports: teamRows.reduce((s, t) => s + t.reports, 0),
      monitoring: teamRows.reduce((s, t) => s + t.monitoring, 0),
      pending: teamRows.reduce((s, t) => s + t.pendingReports, 0),
    };
  }, [teamRows]);

  const selected = useMemo(
    () => teamRows.find((t) => t.reporter.reporter_staff_id === selectedStaffId) ?? null,
    [teamRows, selectedStaffId],
  );
  const selectedReports = useMemo(
    () =>
      selected
        ? operationalReports.filter(
            (o) => o.author_staff_id === selected.reporter.reporter_staff_id,
          )
        : [],
    [selected, operationalReports],
  );

  const exportTeam = () => {
    const header = [
      "Staff ID",
      "Name",
      "Position",
      "Designation",
      "Department",
      "Reports Submitted",
      "Pending Reports",
      "Monitoring Records",
      "Evaluations",
      "Learning Lessons",
    ];
    const rows = teamRows.map((t) => [
      t.reporter.reporter_staff_id,
      t.reporter.full_name,
      t.reporter.position,
      t.designation,
      t.reporter.department_name,
      String(t.reports),
      String(t.pendingReports),
      String(t.monitoring),
      String(t.evaluations),
      String(t.learning),
    ]);
    const stamp = new Date().toISOString().split("T")[0];
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `meal-team-activity_${stamp}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          label="MEAL Assistants"
          value={totals.assistants}
          hint="Monitors & collectors"
          icon={Users}
          tone="info"
        />
        <StatCard
          label="Internees"
          value={totals.internees}
          hint="On placement"
          icon={Users}
          tone="neutral"
        />
        <StatCard
          label="Volunteers"
          value={totals.volunteers}
          hint="Active volunteers"
          icon={Users}
          tone="review"
        />
        <StatCard
          label="Team Reports"
          value={totals.reports}
          hint="Submitted to you"
          icon={ClipboardList}
          tone="neutral"
        />
        <StatCard
          label="Monitoring Records"
          value={totals.monitoring}
          hint="Collected by team"
          icon={BarChart3}
          tone="info"
        />
        <StatCard
          label="Pending Review"
          value={totals.pending}
          hint="Awaiting your review"
          icon={PieChart}
          tone="pending"
        />
      </div>

      <SectionCard
        title="MEAL Team & Staff Activities"
        description="All MEAL staff reporting to you — Assistants, Internees and Volunteers — with their submitted reports and activity"
        icon={Users}
        bodyClassName="space-y-4"
        actions={
          <button
            onClick={exportTeam}
            disabled={teamRows.length === 0}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" /> Export Team (CSV)
          </button>
        }
      >
        {teamRows.length === 0 ? (
          <EmptyState
            message="No MEAL team members configured yet."
            hint="Staff with an active reporting relationship to you will appear here once assigned."
          />
        ) : (
          <>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, position, designation or department…"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-xs">
                <thead className="bg-muted/40 text-muted-foreground uppercase tracking-wider">
                  <tr>
                    <th className="text-left font-bold px-3 py-2">Team Member</th>
                    <th className="text-left font-bold px-3 py-2">Designation</th>
                    <th className="text-left font-bold px-3 py-2">Department</th>
                    <th className="text-center font-bold px-3 py-2">Reports</th>
                    <th className="text-center font-bold px-3 py-2">Pending</th>
                    <th className="text-center font-bold px-3 py-2">Monitoring</th>
                    <th className="text-center font-bold px-3 py-2">Evaluations</th>
                    <th className="text-center font-bold px-3 py-2">Learning</th>
                    <th className="text-right font-bold px-3 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((t) => (
                    <tr key={t.reporter.reporter_staff_id} className="hover:bg-muted/20">
                      <td className="px-3 py-2">
                        <div className="font-semibold text-foreground">{t.reporter.full_name}</div>
                        <div className="text-muted-foreground">{t.reporter.position}</div>
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            DESIGNATION_TONE[t.designation] ?? DESIGNATION_TONE["Team Member"]
                          }`}
                        >
                          {t.designation}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {t.reporter.department_name}
                      </td>
                      <td className="px-3 py-2 text-center font-semibold text-foreground">
                        {t.reports}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {t.pendingReports > 0 ? (
                          <span className="font-bold text-amber-600 dark:text-amber-400">
                            {t.pendingReports}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">0</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center text-foreground">{t.monitoring}</td>
                      <td className="px-3 py-2 text-center text-foreground">{t.evaluations}</td>
                      <td className="px-3 py-2 text-center text-foreground">{t.learning}</td>
                      <td className="px-3 py-2 text-right">
                        <button
                          onClick={() => setSelectedStaffId(t.reporter.reporter_staff_id)}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          View reports
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filtered.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-2">
                No team members match &ldquo;{query}&rdquo;.
              </p>
            )}
          </>
        )}
      </SectionCard>

      {selected && (
        <SectionCard
          title={`Reports from ${selected.reporter.full_name}`}
          description={`${selected.reporter.position} · ${selected.reporter.department_name} · ${selected.designation}`}
          icon={ClipboardList}
          bodyClassName="space-y-3"
          actions={
            <button
              onClick={() => setSelectedStaffId(null)}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Close
            </button>
          }
        >
          {selectedReports.length === 0 ? (
            <EmptyState
              message="No operational reports submitted by this team member."
              hint="Reports will appear here once they submit one to you for review."
            />
          ) : (
            selectedReports.map((r) => (
              <div key={r.id} className="border border-border rounded-xl bg-card p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{r.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {r.reference} · {r.period_label} · {r.report_category}
                    </p>
                  </div>
                  <Badge status={r.status} />
                </div>
                <FieldRow label="Summary" value={r.summary} />
                <FieldRow label="Achievements" value={r.achievements} />
                <FieldRow label="Challenges" value={r.challenges} />
                <FieldRow label="Next Steps" value={r.next_steps} />
                {r.feedback && <FieldRow label="Your Feedback" value={r.feedback} />}
              </div>
            ))
          )}
        </SectionCard>
      )}

      <SectionCard
        title="Department Activity Snapshot"
        description="Aggregated MEAL activity across the whole team"
        icon={Lightbulb}
        bodyClassName="space-y-3"
      >
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg border border-border bg-card">
            <div className="flex items-center gap-2 mb-1">
              <ClipboardList className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Operational Reports
              </span>
            </div>
            <p className="text-2xl font-bold text-foreground">{operationalReports.length}</p>
            <p className="text-[11px] text-muted-foreground">
              {operationalReports.filter((r) => r.status === "submitted").length} awaiting review
            </p>
          </div>
          <div className="p-3 rounded-lg border border-border bg-card">
            <div className="flex items-center gap-2 mb-1">
              <BarChart3 className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Monitoring Records
              </span>
            </div>
            <p className="text-2xl font-bold text-foreground">{mealMonitoring.length}</p>
            <p className="text-[11px] text-muted-foreground">indicators collected</p>
          </div>
          <div className="p-3 rounded-lg border border-border bg-card">
            <div className="flex items-center gap-2 mb-1">
              <PieChart className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Evaluations
              </span>
            </div>
            <p className="text-2xl font-bold text-foreground">{mealEvaluations.length}</p>
            <p className="text-[11px] text-muted-foreground">completed</p>
          </div>
          <div className="p-3 rounded-lg border border-border bg-card">
            <div className="flex items-center gap-2 mb-1">
              <Lightbulb className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Learning Lessons
              </span>
            </div>
            <p className="text-2xl font-bold text-foreground">{mealLearning.length}</p>
            <p className="text-[11px] text-muted-foreground">logged</p>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}

export default MealTeamSection;

/**
 * ExecutiveDepartmentDashboard — Executive Lead Dashboard.
 *
 * Implements the EMIS Executive Lead Dashboard specification (6 sections):
 *   1. Overview               — org-wide summaries, pending actions, urgent issues.
 *   2. Department Leads       — configured leads, responsibilities, reporting status, progress.
 *   3. Reports & Submissions   — receive, review, and respond to Department Lead reports.
 *   4. Executive Tasks         — assign priorities/deadlines to Leads and monitor progress.
 *   5. Escalations & Decisions — departmental challenges, executive direction, resolution.
 *   6. Organizational Reports  — consolidated cross-department performance + export.
 *
 * Every section is driven by real records from Cloud (`emis_departments`,
 * `emis_staff`, `emis_reporting_relationships`, `emis_executive_reports`,
 * `emis_executive_actions`). No fictional users, roles, departments, or
 * reports are seeded or hard-coded. HR and Finance dashboards remain
 * separate and independent.
 *
 * Report lifecycle: draft → submitted → (accept → reviewed) | (return →
 * changes_requested) → follow-up actions → closed.
 * Task lifecycle:    pending → in_progress → completed → closed.
 */
import { useState, useCallback, useEffect, useMemo } from "react";
import {
  Building2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RotateCcw,
  RefreshCw,
  Send,
  ShieldCheck,
  Target,
  CheckCheck,
  Briefcase,
  Download,
  BarChart3,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useIMS } from "../ims-context";
import { PageHeader, PrimaryButton, SecondaryButton } from "./ui-primitives";
import type { ExecutiveReport, ExecutiveAction } from "../types/reporting-framework";
import {
  Badge,
  Field,
  EmptyCard,
  EmptyHint,
  SectionHeader,
  MiniStat,
  KpiTile,
  FilterBar,
  errorMsg,
  todayISO,
  downloadCSV,
  type DeptRow,
  type StaffRow,
  type RelationshipRow,
} from "./exec-lead/execHelpers";
import { ExecutiveActionsList } from "./exec-lead/ExecutiveActionsList";
import { StatusPieChart } from "./ui/DataCharts";

interface DepartmentLeadSummary {
  code: string;
  name: string;
  description: string;
  leadName: string;
  leadPosition: string;
  leadStaffId: string;
  hasExecRoute: boolean;
  hasHrRoute: boolean;
  latestReport?: ExecutiveReport | null;
  pendingCount: number;
  reviewedCount: number;
  openActionCount: number;
  overdueActionCount: number;
}

export interface ExecutiveDepartmentDashboardProps {
  activeSection?:
    "overview" | "departments" | "submissions" | "tasks" | "escalations" | "org-reports";
  onSectionChange?: (
    section: "overview" | "departments" | "submissions" | "tasks" | "escalations" | "org-reports",
  ) => void;
}

export function ExecutiveDepartmentDashboard({
  activeSection,
  onSectionChange,
}: ExecutiveDepartmentDashboardProps = {}) {
  const { currentUser } = useIMS();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [internalTab, setInternalTab] = useState<string>("overview");
  const activeTab = activeSection ?? internalTab;
  const setActiveTab = useCallback(
    (tab: string) => {
      setInternalTab(tab);
      onSectionChange?.(tab as any);
    },
    [onSectionChange],
  );

  const [reports, setReports] = useState<ExecutiveReport[]>([]);
  const [actions, setActions] = useState<ExecutiveAction[]>([]);
  const [departments, setDepartments] = useState<DeptRow[]>([]);
  const [staffList, setStaffList] = useState<StaffRow[]>([]);
  const [relationships, setRelationships] = useState<RelationshipRow[]>([]);

  const [deptFilter, setDeptFilter] = useState<string>("all");
  const [periodFilter, setPeriodFilter] = useState<string>("all");

  const [selectedReport, setSelectedReport] = useState<ExecutiveReport | null>(null);
  const [reviewModalMode, setReviewModalMode] = useState<"accept" | "return" | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [actionAssignModal, setActionAssignModal] = useState<ExecutiveReport | null>(null);
  const [actionDesc, setActionDesc] = useState("");
  const [actionAssignee, setActionAssignee] = useState("");
  const [actionDue, setActionDue] = useState("");
  const [busy, setBusy] = useState(false);

  const loadDashboardData = useCallback(async () => {
    try {
      setError(null);
      const [exrRes, actRes, deptRes, stfRes, relRes] = await Promise.all([
        (supabase as any)
          .from("emis_executive_reports")
          .select(
            "*, author:author_staff_id (staff_id, full_name, position, department_code, department_name), recipient:recipient_staff_id (staff_id, full_name, position)",
          )
          .order("created_at", { ascending: false }),
        (supabase as any)
          .from("emis_executive_actions")
          .select(
            "*, report:executive_report_id (id, reference, title, department_code), assignee:assigned_to_staff_id (staff_id, full_name, position, department_name)",
          )
          .order("due_at", { ascending: true }),
        (supabase as any).from("emis_departments").select("*").eq("status", "active").order("name"),
        (supabase as any).from("emis_staff").select("*").eq("status", "active").order("full_name"),
        (supabase as any).from("emis_reporting_relationships").select("*").eq("is_active", true),
      ]);

      if (exrRes.error) throw exrRes.error;
      if (actRes.error) throw actRes.error;
      if (deptRes.error) throw deptRes.error;
      if (stfRes.error) throw stfRes.error;
      if (relRes.error) throw relRes.error;

      const mappedReports: ExecutiveReport[] = (exrRes.data ?? []).map((r: any) => ({
        id: r.id,
        reference: r.reference,
        author_staff_id: r.author_staff_id,
        recipient_staff_id: r.recipient_staff_id,
        department_code: r.department_code,
        period_label: r.period_label,
        title: r.title,
        executive_summary: r.executive_summary,
        key_achievements: r.key_achievements || "",
        challenges: r.challenges || "",
        resource_needs: r.resource_needs || "",
        status: r.status,
        feedback: r.feedback || "",
        reviewed_by: r.reviewed_by,
        reviewed_at: r.reviewed_at,
        source_report_ids: r.source_report_ids || [],
        created_at: r.created_at,
        updated_at: r.updated_at,
        author_name: r.author?.full_name,
        author_position: r.author?.position,
        author_dept_name: r.author?.department_name,
        recipient_name: r.recipient?.full_name,
      }));

      const mappedActions: ExecutiveAction[] = (actRes.data ?? []).map((a: any) => ({
        id: a.id,
        executive_report_id: a.executive_report_id,
        report_title: a.report?.title,
        assigned_to_staff_id: a.assigned_to_staff_id,
        assignee_name: a.assignee?.full_name,
        assigned_by_staff_id: a.assigned_by_staff_id,
        description: a.description,
        due_at: a.due_at,
        status: a.status,
        resolution_note: a.resolution_note || "",
        created_at: a.created_at,
        updated_at: a.updated_at,
      }));

      setReports(mappedReports);
      setActions(mappedActions);
      setDepartments(deptRes.data ?? []);
      setStaffList(stfRes.data ?? []);
      setRelationships(relRes.data ?? []);
    } catch (err) {
      setError(errorMsg(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  const pendingReports = useMemo(() => reports.filter((r) => r.status === "submitted"), [reports]);
  const reviewedReports = useMemo(() => reports.filter((r) => r.status === "reviewed"), [reports]);
  const pendingActions = useMemo(
    () => actions.filter((a) => a.status === "pending" || a.status === "in_progress"),
    [actions],
  );
  const overdueActions = useMemo(() => {
    const t = todayISO();
    return actions.filter(
      (a) => (a.status === "pending" || a.status === "in_progress") && a.due_at && a.due_at < t,
    );
  }, [actions]);

  const escalations = useMemo(
    () =>
      reports
        .filter((r) => r.challenges && r.challenges.trim().length > 0)
        .map((r) => ({
          id: r.id,
          reportRef: r.reference,
          reportTitle: r.title,
          departmentCode: r.department_code,
          authorName: r.author_name || "Lead",
          challenges: r.challenges,
          resourceNeeds: r.resource_needs,
          date: r.created_at,
          reportStatus: r.status,
          hasOpenAction: actions.some(
            (a) =>
              a.executive_report_id === r.id &&
              (a.status === "pending" || a.status === "in_progress"),
          ),
        })),
    [reports, actions],
  );

  const departmentSummaries = useMemo<DepartmentLeadSummary[]>(() => {
    const t = todayISO();
    return departments.map((dept) => {
      const leadStaff = staffList.find(
        (s) =>
          s.department_code === dept.code &&
          (s.staff_id === dept.lead_staff_id ||
            /lead|coordinator|director/i.test(s.position || "")),
      );
      const hasExec = relationships.some(
        (r) =>
          r.category === "executive" &&
          r.is_active &&
          (r.department_code === dept.code ||
            (leadStaff && r.reporter_staff_id === leadStaff.staff_id)),
      );
      const hasHr = relationships.some(
        (r) =>
          r.category === "hr" &&
          r.is_active &&
          leadStaff &&
          r.reporter_staff_id === leadStaff.staff_id,
      );
      const deptReports = reports.filter((r) => r.department_code === dept.code);
      const latest = deptReports[0] ?? null;
      const pending = deptReports.filter((r) => r.status === "submitted").length;
      const reviewed = deptReports.filter((r) => r.status === "reviewed").length;
      const deptActions = actions.filter(
        (a) =>
          leadStaff &&
          a.assigned_to_staff_id === leadStaff.staff_id &&
          (a.status === "pending" || a.status === "in_progress"),
      );
      const deptOverdue = deptActions.filter((a) => a.due_at && a.due_at < t);
      return {
        code: dept.code,
        name: dept.name,
        description: dept.description ?? "",
        leadName: leadStaff?.full_name ?? "Unassigned",
        leadPosition: leadStaff?.position ?? "Lead Vacant",
        leadStaffId: leadStaff?.staff_id ?? "",
        hasExecRoute: hasExec,
        hasHrRoute: hasHr,
        latestReport: latest,
        pendingCount: pending,
        reviewedCount: reviewed,
        openActionCount: deptActions.length,
        overdueActionCount: deptOverdue.length,
      };
    });
  }, [departments, staffList, relationships, reports, actions]);

  const directRoutes = useMemo(
    () =>
      staffList
        .filter((s) => /lead|coordinator/i.test(s.position || ""))
        .map((s) => {
          const rel = relationships.find(
            (r) => r.category === "executive" && r.reporter_staff_id === s.staff_id,
          );
          return {
            id: s.staff_id,
            staffName: s.full_name,
            position: s.position,
            departmentCode: s.department_code ?? "—",
            departmentName: s.department_name ?? "Unassigned",
            isAuthorized: Boolean(rel && rel.is_active),
            notes: rel?.notes ?? "Standard departmental hierarchy (via Department Lead)",
          };
        }),
    [staffList, relationships],
  );

  const availablePeriods = useMemo(
    () => Array.from(new Set(reports.map((r) => r.period_label).filter(Boolean))).sort(),
    [reports],
  );

  const filteredReports = useMemo(
    () =>
      reports.filter((r) => {
        if (deptFilter !== "all" && r.department_code !== deptFilter) return false;
        if (periodFilter !== "all" && r.period_label !== periodFilter) return false;
        return true;
      }),
    [reports, deptFilter, periodFilter],
  );

  const filteredEscalations = useMemo(
    () =>
      escalations.filter((e) => {
        if (deptFilter !== "all" && e.departmentCode !== deptFilter) return false;
        if (periodFilter !== "all") {
          const rep = reports.find((r) => r.id === e.id);
          if (rep && rep.period_label !== periodFilter) return false;
        }
        return true;
      }),
    [escalations, deptFilter, periodFilter, reports],
  );

  const orgReportRows = useMemo(
    () =>
      departmentSummaries.map((d) => ({
        code: d.code,
        name: d.name,
        leadName: d.leadName,
        leadPosition: d.leadPosition,
        hasExecRoute: d.hasExecRoute,
        latestReportStatus: d.latestReport?.status ?? "—",
        latestReportPeriod: d.latestReport?.period_label ?? "—",
        pendingReports: d.pendingCount,
        reviewedReports: d.reviewedCount,
        openActions: d.openActionCount,
        overdueActions: d.overdueActionCount,
        description: d.description,
      })),
    [departmentSummaries],
  );

  const exportOrgReport = () => {
    const header = [
      "Department Code",
      "Department Name",
      "Lead Name",
      "Lead Position",
      "Exec Route Active",
      "Latest Report Status",
      "Latest Report Period",
      "Pending Reports",
      "Reviewed Reports",
      "Open Actions",
      "Overdue Actions",
      "Description",
    ];
    const rows = orgReportRows.map((r) => [
      r.code,
      r.name,
      r.leadName,
      r.leadPosition,
      r.hasExecRoute ? "Yes" : "No",
      r.latestReportStatus,
      r.latestReportPeriod,
      String(r.pendingReports),
      String(r.reviewedReports),
      String(r.openActions),
      String(r.overdueActions),
      r.description,
    ]);
    const stamp = new Date().toISOString().split("T")[0];
    downloadCSV(`emis-organizational-report_${stamp}.csv`, [header, ...rows]);
  };

  const handleReviewSubmit = async () => {
    if (!selectedReport || !reviewModalMode) return;
    if (reviewModalMode === "return" && !feedbackText.trim()) {
      alert("Please provide required feedback before requesting changes.");
      return;
    }
    setBusy(true);
    try {
      const { error: err } = await (supabase.rpc as any)("emis_reporting_save", {
        p_action: reviewModalMode === "accept" ? "exr.review.accept" : "exr.review.return",
        p_data: { id: selectedReport.id, feedback: feedbackText.trim() },
      });
      if (err) throw err;
      setReviewModalMode(null);
      setSelectedReport(null);
      setFeedbackText("");
      await loadDashboardData();
    } catch (e) {
      alert(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const handleAssignActionSubmit = async () => {
    if (!actionAssignModal || !actionDesc.trim() || !actionAssignee) {
      alert("Please specify assignee and action description.");
      return;
    }
    setBusy(true);
    try {
      const { error: err } = await (supabase.rpc as any)("emis_reporting_save", {
        p_action: "action.assign",
        p_data: {
          executive_report_id: actionAssignModal.id,
          assigned_to_staff_id: actionAssignee,
          description: actionDesc.trim(),
          due_at: actionDue || null,
        },
      });
      if (err) throw err;
      setActionAssignModal(null);
      setActionDesc("");
      setActionAssignee("");
      setActionDue("");
      await loadDashboardData();
    } catch (e) {
      alert(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const handleCloseAction = async (actionId: string) => {
    setBusy(true);
    try {
      const { error: err } = await (supabase.rpc as any)("emis_reporting_save", {
        p_action: "action.update",
        p_data: { id: actionId, status: "closed", resolution_note: "Closed by Executive Lead." },
      });
      if (err) throw err;
      await loadDashboardData();
    } catch (e) {
      alert(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "departments", label: "Department Leads" },
    {
      id: "submissions",
      label: "Reports & Submissions",
      badge: pendingReports.length || undefined,
    },
    { id: "tasks", label: "Executive Tasks", badge: overdueActions.length || undefined },
    { id: "escalations", label: "Escalations & Decisions", badge: escalations.length || undefined },
    { id: "org-reports", label: "Organizational Reports" },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center space-y-3">
          <RefreshCw className="w-6 h-6 text-muted-foreground animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">Loading executive dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Lead Dashboard"
        description="Organizational oversight: receive departmental reports, assign executive tasks, monitor performance, and record executive decisions — from actual EMIS records."
        icon={Briefcase}
        actions={
          <div className="flex gap-2">
            <SecondaryButton
              onClick={() => {
                setRefreshing(true);
                void loadDashboardData();
              }}
              disabled={refreshing}
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </SecondaryButton>
          </div>
        }
      />

      {error && (
        <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-sm text-destructive flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <KpiTile
          label="Departments"
          value={departments.length}
          hint="Active org units"
          icon={Building2}
          tone="primary"
        />
        <KpiTile
          label="Awaiting Review"
          value={pendingReports.length}
          hint="Submitted by Dept Leads"
          icon={Clock}
          tone="info"
        />
        <KpiTile
          label="Reviewed"
          value={reviewedReports.length}
          hint="Reports approved"
          icon={CheckCircle2}
          tone="success"
        />
        <KpiTile
          label="Open Tasks"
          value={pendingActions.length}
          hint="Assigned to Leads"
          icon={Target}
          tone="warning"
        />
        <KpiTile
          label="Overdue"
          value={overdueActions.length}
          hint="Past deadline"
          icon={AlertTriangle}
          tone="danger"
        />
      </div>

      {/* Horizontal SubTabs removed: Navigation is driven exclusively via the Application Launcher */}

      {/* SECTION 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-5">
          <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 border-b border-border pb-3">
              <BarChart3 className="w-5 h-5 text-primary" />
              <h3 className="text-base font-bold text-foreground">
                Organization-Wide Operational Summary
              </h3>
            </div>
            <p className="text-sm text-muted-foreground">
              Department reports and progress.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
              <MiniStat label="Configured Departments" value={departmentSummaries.length} />
              <MiniStat
                label="Leads w/ Exec Route"
                value={departmentSummaries.filter((d) => d.hasExecRoute).length}
              />
              <MiniStat
                label="Authorized Direct Routes"
                value={directRoutes.filter((r) => r.isAuthorized).length}
              />
              <MiniStat label="Escalations Flagged" value={escalations.length} />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <h4 className="text-sm font-bold text-foreground">Urgent Issues</h4>
              </div>
              {overdueActions.length === 0 &&
              reports.filter((r) => r.status === "changes_requested").length === 0 ? (
                <EmptyHint text="No urgent issues — all caught up." />
              ) : (
                <ul className="space-y-2 text-sm">
                  {overdueActions.slice(0, 4).map((a) => (
                    <li key={a.id} className="flex items-start gap-2">
                      <span className="text-rose-600 dark:text-rose-400 mt-0.5">•</span>
                      <span className="text-foreground">
                        <strong>{a.description}</strong> — overdue (due {a.due_at})
                      </span>
                    </li>
                  ))}
                  {reports
                    .filter((r) => r.status === "changes_requested")
                    .slice(0, 4)
                    .map((r) => (
                      <li key={r.id} className="flex items-start gap-2">
                        <span className="text-amber-600 dark:text-amber-400 mt-0.5">•</span>
                        <span className="text-foreground">
                          Report <strong>{r.reference}</strong> returned for corrections (
                          {r.author_name})
                        </span>
                      </li>
                    ))}
                </ul>
              )}
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h4 className="text-sm font-bold text-foreground">Pending Executive Actions</h4>
              </div>
              {pendingReports.length === 0 && pendingActions.length === 0 ? (
                <EmptyHint text="No pending executive actions awaiting your attention." />
              ) : (
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center justify-between">
                    <span className="text-muted-foreground">Reports awaiting review</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">
                      {pendingReports.length}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="text-muted-foreground">Open executive tasks</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      {pendingActions.length}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="text-muted-foreground">Escalations needing direction</span>
                    <span className="font-bold text-rose-600 dark:text-rose-400">
                      {escalations.filter((e) => !e.hasOpenAction).length}
                    </span>
                  </li>
                </ul>
              )}
            </div>
          </div>

          <StatusPieChart
            title="Departmental Report Status"
            subtitle="Verified submissions by review status"
            emptyMessage="No departmental reports submitted yet."
            data={[
              {
                name: "Pending Review",
                value: reports.filter((r) => r.status === "submitted").length,
                color: "#2696C2",
              },
              {
                name: "Reviewed",
                value: reports.filter((r) => r.status === "reviewed" || r.status === "closed").length,
                color: "#008A65",
              },
              {
                name: "Returned",
                value: reports.filter((r) => r.status === "changes_requested").length,
                color: "#EA751B",
              },
              {
                name: "Escalations",
                value: escalations.length,
                color: "#E11D48",
              },
            ]}
          />

          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Department Status At a Glance
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {departmentSummaries.map((dept) => (
                <div
                  key={dept.code}
                  className="p-4 rounded-xl border border-border bg-card hover:border-primary/40 transition-colors shadow-sm space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase bg-muted text-muted-foreground">
                      {dept.code}
                    </span>
                    {dept.hasExecRoute ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                        <CheckCheck className="w-3 h-3" /> Exec Route
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                        Route Pending
                      </span>
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-foreground truncate">{dept.name}</h4>
                    <p className="text-xs text-muted-foreground truncate">
                      {dept.leadName} · {dept.leadPosition}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      {dept.pendingCount > 0 ? (
                        <span className="text-blue-600 font-bold">{dept.pendingCount} pending</span>
                      ) : (
                        <span>Up to date</span>
                      )}
                    </span>
                    {dept.overdueActionCount > 0 && (
                      <span className="text-rose-600 font-bold">
                        {dept.overdueActionCount} overdue
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {departmentSummaries.length === 0 && (
                <div className="col-span-full">
                  <EmptyHint text="No active departments configured yet. Super Admin can add departments and assign leads." />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: DEPARTMENT LEADS */}
      {activeTab === "departments" && (
        <div className="space-y-4">
          <SectionHeader
            title="Configured Department Leads"
            count={departmentSummaries.length}
            hint="All departments created by Super Admin and their assigned Leads, with reporting status and progress"
          />
          {departmentSummaries.length === 0 ? (
            <EmptyCard text="No departments configured. Super Admin must create departments and assign leads before the Executive Lead can oversee them." />
          ) : (
            <div className="divide-y divide-border border border-border rounded-2xl bg-card overflow-hidden shadow-sm">
              {departmentSummaries.map((dept) => (
                <div
                  key={dept.code}
                  className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-muted text-foreground">
                        {dept.code}
                      </span>
                      <h4 className="font-bold text-base text-foreground truncate">{dept.name}</h4>
                      {dept.hasExecRoute ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                          Authorized to Executive
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          Route Not Configured
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{dept.description}</p>
                    <div className="text-xs text-muted-foreground flex items-center flex-wrap gap-3 pt-1">
                      <span>
                        Lead: <strong className="text-foreground">{dept.leadName}</strong> (
                        {dept.leadPosition})
                      </span>
                      {dept.hasHrRoute && (
                        <span className="text-blue-600 dark:text-blue-400 font-semibold">
                          • HR Route Configured
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0 text-xs">
                    <div className="text-right">
                      <span className="block font-bold text-foreground">
                        {dept.latestReport ? dept.latestReport.period_label : "No reports yet"}
                      </span>
                      <span className="text-muted-foreground text-[11px]">Latest Report</span>
                      {dept.latestReport && (
                        <div className="mt-1">
                          <Badge status={dept.latestReport.status} />
                        </div>
                      )}
                    </div>
                    <div className="text-right border-l border-border pl-4">
                      <span className="block font-bold text-foreground">{dept.pendingCount}</span>
                      <span className="text-muted-foreground text-[11px]">Pending</span>
                      <span className="block font-bold text-foreground mt-1">
                        {dept.reviewedCount}
                      </span>
                      <span className="text-muted-foreground text-[11px]">Reviewed</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="p-4 rounded-xl border border-border bg-muted/30 text-xs text-muted-foreground space-y-1">
            <h4 className="font-bold text-foreground text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" />
              Direct Team Lead Reporting Authorization
            </h4>
            <p>
              Team Leads report to their Department Lead by default. Only Leads with an explicit
              authorized executive route configured by Super Admin may submit directly to the
              Executive Lead.
            </p>
            {directRoutes.length > 0 && (
              <div className="mt-2 divide-y divide-border border border-border rounded-lg bg-card overflow-hidden">
                {directRoutes.map((r) => (
                  <div key={r.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-foreground">{r.staffName}</span>{" "}
                      <span className="text-muted-foreground">
                        — {r.position} · {r.departmentName}
                      </span>
                    </div>
                    {r.isAuthorized ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        Direct route authorized
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Via Department Lead</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 3: REPORTS & SUBMISSIONS */}
      {activeTab === "submissions" && (
        <div className="space-y-4">
          <SectionHeader
            title="Departmental Reports & Submissions"
            count={filteredReports.length}
            hint="Receive, review, and respond to reports submitted by configured Department Leads"
          />
          <FilterBar
            deptFilter={deptFilter}
            setDeptFilter={setDeptFilter}
            periodFilter={periodFilter}
            setPeriodFilter={setPeriodFilter}
            departments={departments}
            availablePeriods={availablePeriods}
          />
          {filteredReports.length === 0 ? (
            <EmptyCard text="No reports match the selected filters. When Department Leads submit period reports, they appear here for executive review." />
          ) : (
            <div className="space-y-4">
              {filteredReports.map((report) => (
                <div
                  key={report.id}
                  className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-primary/10 text-primary">
                          {report.reference}
                        </span>
                        <h4 className="font-bold text-base text-foreground">{report.title}</h4>
                        <Badge status={report.status} />
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Submitted by: <strong>{report.author_name ?? "—"}</strong> (
                        {report.author_position ?? "—"}) · Dept: {report.department_code} · Period:{" "}
                        {report.period_label}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {new Date(report.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="space-y-3 text-sm">
                    <Field label="Executive Summary" value={report.executive_summary} />
                    {report.key_achievements && (
                      <Field label="Key Achievements" value={report.key_achievements} />
                    )}
                    {report.challenges && (
                      <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                        <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" /> Challenges & Bottlenecks
                        </p>
                        <p className="text-amber-900 dark:text-amber-100 whitespace-pre-wrap text-xs">
                          {report.challenges}
                        </p>
                      </div>
                    )}
                    {report.resource_needs && (
                      <Field
                        label="Resource Needs & Support Required"
                        value={report.resource_needs}
                      />
                    )}
                    {report.feedback && (
                      <div className="p-3 rounded-lg bg-muted/40 border border-border/50">
                        <p className="text-xs font-semibold text-muted-foreground mb-0.5">
                          Your Previous Feedback
                        </p>
                        <p className="text-foreground text-xs whitespace-pre-wrap">
                          {report.feedback}
                        </p>
                      </div>
                    )}
                    {report.source_report_ids && report.source_report_ids.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        Consolidated from{" "}
                        <strong className="text-foreground">
                          {report.source_report_ids.length}
                        </strong>{" "}
                        source operational reports.
                      </p>
                    )}
                  </div>

                  {report.status === "submitted" && (
                    <div className="pt-3 border-t border-border flex flex-wrap gap-2 justify-end">
                      <SecondaryButton
                        onClick={() => {
                          setSelectedReport(report);
                          setReviewModalMode("return");
                        }}
                        disabled={busy}
                      >
                        <RotateCcw className="w-4 h-4" />
                        Request Changes
                      </SecondaryButton>
                      <SecondaryButton
                        onClick={() => {
                          setActionAssignModal(report);
                          setActionAssignee(report.author_staff_id);
                        }}
                        disabled={busy}
                      >
                        <Target className="w-4 h-4" />
                        Assign Follow-up
                      </SecondaryButton>
                      <PrimaryButton
                        onClick={() => {
                          setSelectedReport(report);
                          setReviewModalMode("accept");
                        }}
                        disabled={busy}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Review & Accept
                      </PrimaryButton>
                    </div>
                  )}

                  {report.status === "changes_requested" && (
                    <div className="pt-3 border-t border-border text-xs text-amber-700 dark:text-amber-400">
                      Returned for correction — the Department Lead can revise and resubmit.
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 4: EXECUTIVE TASKS */}
      {activeTab === "tasks" && (
        <div className="space-y-4">
          <SectionHeader
            title="Executive Tasks & Assignments"
            count={actions.length}
            hint="Assign priorities, responsibilities, and deadlines to Department Leads; monitor pending, completed, and overdue work"
          />
          <ExecutiveActionsList
            actions={actions}
            busy={busy}
            onAssign={() => void loadDashboardData()}
            onClose={handleCloseAction}
          />
        </div>
      )}

      {/* SECTION 5: ESCALATIONS & DECISIONS */}
      {activeTab === "escalations" && (
        <div className="space-y-4">
          <SectionHeader
            title="Departmental Escalations & Executive Decisions"
            count={filteredEscalations.length}
            hint="Departmental challenges awaiting executive direction; provide feedback and track resolution"
          />
          <FilterBar
            deptFilter={deptFilter}
            setDeptFilter={setDeptFilter}
            periodFilter={periodFilter}
            setPeriodFilter={setPeriodFilter}
            departments={departments}
            availablePeriods={availablePeriods}
          />
          {filteredEscalations.length === 0 ? (
            <EmptyCard text="No departmental challenges flagged in the selected period. Escalations reported by Department Leads will appear here." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredEscalations.map((esc) => (
                <div
                  key={esc.id}
                  className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                        {esc.departmentCode}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(esc.date).toLocaleDateString()}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-foreground">{esc.reportTitle}</h4>
                    <p className="text-xs text-muted-foreground">
                      Reported by: <strong>{esc.authorName}</strong> ({esc.reportRef})
                    </p>
                    <div className="p-3 rounded-lg bg-muted/40 text-xs text-foreground whitespace-pre-wrap leading-relaxed border border-border/50">
                      {esc.challenges}
                    </div>
                    {esc.resourceNeeds && (
                      <p className="text-xs text-muted-foreground">
                        <span className="font-semibold">Resource needs:</span> {esc.resourceNeeds}
                      </p>
                    )}
                    <div className="flex items-center gap-2 text-xs">
                      <Badge status={esc.reportStatus} />
                      {esc.hasOpenAction ? (
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                          Follow-up assigned
                        </span>
                      ) : (
                        <span className="text-amber-700 dark:text-amber-400 font-medium">
                          Awaiting executive direction
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="pt-2 flex justify-end">
                    <PrimaryButton
                      onClick={() => {
                        const rep = reports.find((r) => r.id === esc.id);
                        if (rep) {
                          setActionAssignModal(rep);
                          setActionAssignee(rep.author_staff_id);
                          setActionDesc(`Address escalation: ${esc.challenges.slice(0, 120)}…`);
                        }
                      }}
                    >
                      <Target className="w-3.5 h-3.5" />
                      Assign Resolution Task
                    </PrimaryButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 6: ORGANIZATIONAL REPORTS */}
      {activeTab === "org-reports" && (
        <div className="space-y-4">
          <SectionHeader
            title="Organizational Reports"
            count={orgReportRows.length}
            hint="Department summary and report status."
          />
          <div className="flex items-center justify-end gap-2">
            <SecondaryButton onClick={exportOrgReport} disabled={orgReportRows.length === 0}>
              <Download className="w-4 h-4" />
              Export Report (CSV)
            </SecondaryButton>
          </div>
          {orgReportRows.length === 0 ? (
            <EmptyCard text="No departmental report data available." />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="text-left font-bold px-3 py-2.5">Department</th>
                    <th className="text-left font-bold px-3 py-2.5">Lead</th>
                    <th className="text-center font-bold px-3 py-2.5">Exec Route</th>
                    <th className="text-left font-bold px-3 py-2.5">Latest Report</th>
                    <th className="text-center font-bold px-3 py-2.5">Pending</th>
                    <th className="text-center font-bold px-3 py-2.5">Reviewed</th>
                    <th className="text-center font-bold px-3 py-2.5">Open</th>
                    <th className="text-center font-bold px-3 py-2.5">Overdue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orgReportRows.map((r) => (
                    <tr key={r.code} className="hover:bg-muted/20">
                      <td className="px-3 py-3">
                        <div className="font-semibold text-foreground">{r.name}</div>
                        <div className="text-[11px] text-muted-foreground font-mono">{r.code}</div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="text-foreground">{r.leadName}</div>
                        <div className="text-[11px] text-muted-foreground">{r.leadPosition}</div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        {r.hasExecRoute ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                            Yes
                          </span>
                        ) : (
                          <span className="text-amber-600 dark:text-amber-400">No</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div className="text-foreground">{r.latestReportPeriod}</div>
                        <div className="text-[11px]">
                          <Badge status={String(r.latestReportStatus)} />
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span
                          className={
                            r.pendingReports > 0
                              ? "font-bold text-blue-600 dark:text-blue-400"
                              : "text-muted-foreground"
                          }
                        >
                          {r.pendingReports}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span
                          className={
                            r.reviewedReports > 0
                              ? "font-bold text-emerald-600 dark:text-emerald-400"
                              : "text-muted-foreground"
                          }
                        >
                          {r.reviewedReports}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span
                          className={
                            r.openActions > 0
                              ? "font-bold text-amber-600 dark:text-amber-400"
                              : "text-muted-foreground"
                          }
                        >
                          {r.openActions}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span
                          className={
                            r.overdueActions > 0
                              ? "font-bold text-rose-600 dark:text-rose-400"
                              : "text-muted-foreground"
                          }
                        >
                          {r.overdueActions}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="p-4 rounded-xl border border-border bg-muted/30 text-xs text-muted-foreground">
            <p>
              Generated live from actual EMIS records — no fictional departments, leads, or figures.
              Reflects the departments and reporting relationships configured by Super Admin.
            </p>
          </div>
        </div>
      )}

      {/* MODAL: Review & Decision */}
      {reviewModalMode && selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="space-y-1">
              <h4 className="text-base font-bold text-foreground">
                {reviewModalMode === "accept"
                  ? `Review and Accept: ${selectedReport.title}`
                  : `Request Changes: ${selectedReport.title}`}
              </h4>
              <p className="text-xs text-muted-foreground">
                {reviewModalMode === "accept"
                  ? "Record your executive acceptance. Feedback is optional."
                  : "Specify required corrections. The Department Lead will be notified to revise and resubmit."}
              </p>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Executive Feedback & Decision Notes{" "}
                {reviewModalMode === "return" ? "(Required)" : "(Optional)"}
              </label>
              <textarea
                rows={4}
                className="w-full border border-input rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                placeholder={
                  reviewModalMode === "return"
                    ? "Explain what requires correction or expansion…"
                    : "Add optional feedback for the Department Lead…"
                }
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
              />
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <SecondaryButton
                onClick={() => {
                  setReviewModalMode(null);
                  setSelectedReport(null);
                  setFeedbackText("");
                }}
                disabled={busy}
              >
                Cancel
              </SecondaryButton>
              <PrimaryButton onClick={handleReviewSubmit} disabled={busy}>
                {reviewModalMode === "accept" ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Confirm Acceptance
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    Send for Revision
                  </>
                )}
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Assign Follow-up Action */}
      {actionAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="space-y-1">
              <h4 className="text-base font-bold text-foreground">
                Assign Executive Follow-Up Task
              </h4>
              <p className="text-xs text-muted-foreground">
                From report: <strong>{actionAssignModal.title}</strong> (
                {actionAssignModal.reference})
              </p>
            </div>
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    Responsible Lead *
                  </label>
                  <select
                    className="w-full border border-input rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                    value={actionAssignee}
                    onChange={(e) => setActionAssignee(e.target.value)}
                  >
                    <option value="">Select a Lead…</option>
                    {staffList.map((s) => (
                      <option key={s.staff_id} value={s.staff_id}>
                        {s.full_name} — {s.position}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Due Date</label>
                  <input
                    type="date"
                    className="w-full border border-input rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                    value={actionDue}
                    onChange={(e) => setActionDue(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Action Description & Instructions *
                </label>
                <textarea
                  rows={4}
                  className="w-full border border-input rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                  placeholder="Describe the required follow-up action and expected outcomes…"
                  value={actionDesc}
                  onChange={(e) => setActionDesc(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <SecondaryButton
                onClick={() => {
                  setActionAssignModal(null);
                  setActionDesc("");
                  setActionAssignee("");
                  setActionDue("");
                }}
                disabled={busy}
              >
                Cancel
              </SecondaryButton>
              <PrimaryButton onClick={handleAssignActionSubmit} disabled={busy}>
                <Send className="w-4 h-4" />
                Assign Task
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

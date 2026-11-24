/**
 * ExecutiveDepartmentDashboard — Dedicated Executive Oversight Dashboard for the Executive Lead / CEO.
 *
 * Implements Section 4-E, 2-C, 7, and 9 of the EMIS Organizational Reporting Framework:
 *
 * Required features:
 *  - Organization overview across configured departments
 *  - Configured departments and reporting Leads
 *  - Departmental reports awaiting executive review
 *  - Consolidated departmental performance summaries
 *  - Executive task assignments & overdue tracking
 *  - Challenges and escalations feed
 *  - Feedback and review decision history
 *  - Direct Team Lead reporting authorization enforcement
 */
import { useState, useCallback, useEffect, useMemo } from "react";
import {
  Building2,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RotateCcw,
  FileText,
  ChevronDown,
  ChevronRight,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  ShieldAlert,
  ArrowUpRight,
  TrendingUp,
  Landmark,
  Layers,
  Calendar,
  AlertCircle,
  ExternalLink,
  Target,
  CheckCheck,
  Briefcase,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useIMS } from "../ims-context";
import { PageHeader, SubTabs, PrimaryButton, SecondaryButton } from "./ui-primitives";
import {
  type ExecutiveReport,
  type ExecutiveAction,
  type OperationalReport,
  STATUS_COLORS,
  statusLabel,
} from "../types/reporting-framework";

// ── Types ─────────────────────────────────────────────────────────────────────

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
  openActionCount: number;
}

interface DirectRouteConfig {
  id: string;
  staffId: string;
  staffName: string;
  position: string;
  departmentCode: string;
  departmentName: string;
  isAuthorized: boolean;
  notes: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function Badge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
        STATUS_COLORS[status] ?? "bg-muted text-muted-foreground"
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}

function errorMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e)
    return String((e as { message: string }).message);
  return "An error occurred.";
}

// ── Main Component ────────────────────────────────────────────────────────────

export function ExecutiveDepartmentDashboard({
  onNavigate,
}: {
  onNavigate?: (tab: string) => void;
}) {
  const { currentUser } = useIMS();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("overview");

  // Executive Data State
  const [reports, setReports] = useState<ExecutiveReport[]>([]);
  const [actions, setActions] = useState<ExecutiveAction[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [relationships, setRelationships] = useState<any[]>([]);

  // Action / Feedback Modal State
  const [selectedReport, setSelectedReport] = useState<ExecutiveReport | null>(null);
  const [reviewModalMode, setReviewModalMode] = useState<"accept" | "return" | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [actionAssignModal, setActionAssignModal] = useState<ExecutiveReport | null>(null);
  const [actionDesc, setActionDesc] = useState("");
  const [actionAssignee, setActionAssignee] = useState("");
  const [actionDue, setActionDue] = useState("");
  const [actionDepartment, setActionDepartment] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [busy, setBusy] = useState(false);

  // Load authoritative data from Cloud Postgres
  const loadDashboardData = useCallback(async () => {
    try {
      setError(null);

      // 1. Fetch Executive reports where recipient is current staff or Executive Lead
      const { data: exrData, error: exrErr } = await (supabase as any)
        .from("emis_executive_reports")
        .select(
          `
          *,
          author:author_staff_id (staff_id, full_name, position, department_code, department_name),
          recipient:recipient_staff_id (staff_id, full_name, position)
        `,
        )
        .order("created_at", { ascending: false });

      if (exrErr) throw exrErr;

      // 2. Fetch Executive actions
      const { data: actData, error: actErr } = await (supabase as any)
        .from("emis_executive_actions")
        .select(
          `
          *,
          report:executive_report_id (id, reference, title, department_code),
          assignee:assigned_to_staff_id (staff_id, full_name, position, department_name)
        `,
        )
        .order("due_at", { ascending: true });

      if (actErr) throw actErr;

      // 3. Fetch Departments
      const { data: deptData, error: deptErr } = await (supabase as any)
        .from("emis_departments")
        .select("*")
        .eq("status", "active")
        .order("name");

      if (deptErr) throw deptErr;

      // 4. Fetch Staff directory
      const { data: stfData, error: stfErr } = await (supabase as any)
        .from("emis_staff")
        .select("*")
        .eq("status", "active")
        .order("full_name");

      if (stfErr) throw stfErr;

      // 5. Fetch configured reporting relationships
      const { data: relData, error: relErr } = await (supabase as any)
        .from("emis_reporting_relationships")
        .select("*")
        .eq("is_active", true);

      if (relErr) throw relErr;

      // Format reports
      const mappedReports: ExecutiveReport[] = (exrData ?? []).map((r: any) => ({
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

      // Format actions
      const mappedActions: ExecutiveAction[] = (actData ?? []).map((a: any) => ({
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
      setDepartments(deptData ?? []);
      setStaffList(stfData ?? []);
      setRelationships(relData ?? []);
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

  // Derived KPI calculations
  const pendingReports = useMemo(() => reports.filter((r) => r.status === "submitted"), [reports]);
  const reviewedReports = useMemo(() => reports.filter((r) => r.status === "reviewed"), [reports]);
  const pendingActions = useMemo(
    () => actions.filter((a) => a.status === "pending" || a.status === "in_progress"),
    [actions],
  );
  const overdueActions = useMemo(() => {
    const today = new Date().toISOString().split("T")[0]!;
    return actions.filter(
      (a) => (a.status === "pending" || a.status === "in_progress") && a.due_at && a.due_at < today,
    );
  }, [actions]);

  // All extracted departmental challenges & escalations
  const escalations = useMemo(() => {
    return reports
      .filter((r) => r.challenges && r.challenges.trim().length > 0)
      .map((r) => ({
        id: r.id,
        reportRef: r.reference,
        reportTitle: r.title,
        departmentCode: r.department_code,
        authorName: r.author_name || "Lead",
        challenges: r.challenges,
        date: r.created_at,
        reportStatus: r.status,
      }));
  }, [reports]);

  // Department Summaries map
  const departmentSummaries = useMemo<DepartmentLeadSummary[]>(() => {
    return departments.map((dept) => {
      // Find configured Lead for this department
      const leadStaff = staffList.find(
        (s) =>
          s.department_code === dept.code &&
          (s.position.toLowerCase().includes("lead") ||
            s.position.toLowerCase().includes("coordinator") ||
            s.staff_id === dept.lead_staff_id),
      );

      // Check if lead has active executive route to Executive Lead
      const hasExec = relationships.some(
        (r) =>
          r.category === "executive" &&
          r.is_active &&
          (r.department_code === dept.code ||
            (leadStaff && r.reporter_staff_id === leadStaff.staff_id)),
      );

      // Check if lead has active HR route
      const hasHr = relationships.some(
        (r) =>
          r.category === "hr" &&
          r.is_active &&
          leadStaff &&
          r.reporter_staff_id === leadStaff.staff_id,
      );

      // Find latest executive report from this department
      const deptReports = reports.filter((r) => r.department_code === dept.code);
      const latest = deptReports[0] || null;
      const pending = deptReports.filter((r) => r.status === "submitted").length;

      // Count open actions targeting this department's lead
      const deptActions = actions.filter(
        (a) =>
          (a.status === "pending" || a.status === "in_progress") &&
          leadStaff &&
          a.assigned_to_staff_id === leadStaff.staff_id,
      ).length;

      return {
        code: dept.code,
        name: dept.name,
        description: dept.description,
        leadName: leadStaff ? leadStaff.full_name : "Unassigned Lead",
        leadPosition: leadStaff ? leadStaff.position : "Department Head Vacant",
        leadStaffId: leadStaff ? leadStaff.staff_id : "",
        hasExecRoute: hasExec,
        hasHrRoute: hasHr,
        latestReport: latest,
        pendingCount: pending,
        openActionCount: deptActions,
      };
    });
  }, [departments, staffList, relationships, reports, actions]);

  // Direct Team Lead Authorized Routes (Section 2-C / 4-E / 8)
  const directRoutes = useMemo<DirectRouteConfig[]>(() => {
    return staffList
      .filter(
        (s) =>
          s.position.toLowerCase().includes("lead") ||
          s.position.toLowerCase().includes("assistant"),
      )
      .map((s) => {
        const isAuthorized = relationships.some(
          (r) => r.category === "executive" && r.is_active && r.reporter_staff_id === s.staff_id,
        );
        const rel = relationships.find(
          (r) => r.category === "executive" && r.reporter_staff_id === s.staff_id,
        );
        return {
          id: s.staff_id,
          staffId: s.staff_id,
          staffName: s.full_name,
          position: s.position,
          departmentCode: s.department_code || "GEN",
          departmentName: s.department_name || "Unassigned",
          isAuthorized,
          notes: rel ? rel.notes : "Standard departmental hierarchy required (via Dept Lead)",
        };
      });
  }, [staffList, relationships]);

  // Review Report Handler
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
        p_data: {
          id: selectedReport.id,
          feedback: feedbackText.trim(),
        },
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

  // Assign Follow-Up Action Handler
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

  // Close Action Handler
  const handleCloseAction = async (actionId: string) => {
    setBusy(true);
    try {
      const { error: err } = await (supabase.rpc as any)("emis_reporting_save", {
        p_action: "action.update",
        p_data: {
          id: actionId,
          status: "closed",
          resolution_note: "Closed by Executive Lead oversight.",
        },
      });
      if (err) throw err;
      await loadDashboardData();
    } catch (e) {
      alert(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  // Filtered Actions
  const filteredActions = useMemo(() => {
    const today = new Date().toISOString().split("T")[0]!;
    if (actionFilter === "overdue") {
      return actions.filter(
        (a) =>
          (a.status === "pending" || a.status === "in_progress") && a.due_at && a.due_at < today,
      );
    }
    if (actionFilter === "pending") {
      return actions.filter((a) => a.status === "pending" || a.status === "in_progress");
    }
    if (actionFilter === "completed") {
      return actions.filter((a) => a.status === "completed" || a.status === "closed");
    }
    return actions;
  }, [actions, actionFilter]);

  const tabs = [
    { id: "overview", label: "Executive Overview" },
    {
      id: "pending",
      label: "Reports Awaiting Review",
      badge: pendingReports.length > 0 ? pendingReports.length : undefined,
    },
    { id: "departments", label: "Department Leads" },
    {
      id: "actions",
      label: "Executive Tasks & Actions",
      badge: overdueActions.length > 0 ? overdueActions.length : undefined,
    },
    { id: "escalations", label: "Challenges & Escalations" },
    { id: "direct-routes", label: "Direct Reporting Routes" },
    { id: "history", label: "Review Decision History" },
  ];

  return (
    <div className="space-y-6">
      {/* ── Page Header ────────────────────────────────────────────── */}
      <PageHeader
        title="Executive Department Dashboard"
        description="Comprehensive organizational oversight, departmental reports review, and executive follow-up management for the Executive Lead"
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
              Refresh Data
            </SecondaryButton>
            {onNavigate && (
              <PrimaryButton onClick={() => onNavigate("reporting")}>
                <ExternalLink className="w-4 h-4" />
                Open Reporting Hub
              </PrimaryButton>
            )}
          </div>
        }
      />

      {error && (
        <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-sm text-destructive flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ── Executive KPI Summary Banner ────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Departments</span>
            <Building2 className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-black text-foreground">{departments.length}</div>
          <p className="text-[11px] text-muted-foreground">Active organizational units</p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Awaiting Review</span>
            <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="text-2xl font-black text-blue-600 dark:text-blue-400">
            {pendingReports.length}
          </div>
          <p className="text-[11px] text-muted-foreground">Submitted by Department Leads</p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Reviewed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {reviewedReports.length}
          </div>
          <p className="text-[11px] text-muted-foreground">Department reports approved</p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Open Actions</span>
            <Target className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
            {pendingActions.length}
          </div>
          <p className="text-[11px] text-muted-foreground">Assigned to Department Leads</p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Overdue Actions</span>
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
            {overdueActions.length}
          </div>
          <p className="text-[11px] text-muted-foreground">Past committed deadline</p>
        </div>
      </div>

      {/* ── Sub-tabs Navigation ────────────────────────────────────── */}
      <SubTabs tabs={tabs} active={activeTab} onChange={setActiveTab} />

      {/* ── TAB 1: EXECUTIVE OVERVIEW ──────────────────────────────── */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* VLC Deep-Dive Operational Card */}
          <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300">
                  Core Programme
                </span>
                <h3 className="text-base font-bold text-foreground">
                  Virtual Learning Community (VLC) Operations & Hierarchy
                </h3>
              </div>
              <span className="text-xs font-semibold text-muted-foreground">
                Technical → Engagement → ICT & Marketing → VLC Lead → Executive
              </span>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              EMIS consolidates Virtual Learning Community functional reporting from Technical Lead,
              Learner Engagement Lead, and ICT & Marketing Lead under the VLC Lead. The VLC Lead
              reviews all three reports and submits one unified departmental report to the Executive
              Lead.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-xs font-bold text-foreground">
                  1. Technical & Analytical Lead
                </span>
                <p className="text-xs text-muted-foreground">
                  Submits support achievements, bug resolutions, and system assistance requirements
                  to VLC Lead.
                </p>
              </div>
              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-xs font-bold text-foreground">
                  2. Learner Engagement Lead
                </span>
                <p className="text-xs text-muted-foreground">
                  Submits weekly reports on learner participation, outstanding quizzes, and student
                  follow-ups.
                </p>
              </div>
              <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
                <span className="text-xs font-bold text-foreground">3. ICT & Marketing Lead</span>
                <p className="text-xs text-muted-foreground">
                  Submits outreach campaigns, recruitment numbers, ICT infrastructure updates, and
                  bottlenecks.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Overview of Department Leads */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Configured Department Leads Status
              </h3>
              <span className="text-xs text-muted-foreground">
                {departmentSummaries.length} Configured Departments
              </span>
            </div>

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
                    <div className="flex items-center gap-1.5">
                      {dept.hasExecRoute ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                          <CheckCheck className="w-3 h-3" /> Exec Route Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          Route Pending
                        </span>
                      )}
                    </div>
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
                        <span className="text-blue-600 font-bold">
                          {dept.pendingCount} report awaiting review
                        </span>
                      ) : (
                        <span>Up to date</span>
                      )}
                    </span>
                    {dept.openActionCount > 0 && (
                      <span className="text-amber-600 font-bold">
                        {dept.openActionCount} open action
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: REPORTS AWAITING REVIEW ────────────────────────── */}
      {activeTab === "pending" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Departmental Reports Awaiting Executive Decision ({pendingReports.length})
            </h3>
          </div>

          {pendingReports.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-border rounded-2xl bg-card space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="text-sm font-semibold text-foreground">
                All departmental reports have been reviewed!
              </p>
              <p className="text-xs text-muted-foreground">
                When Department Leads submit their period reports, they will appear here for
                executive sign-off.
              </p>
            </div>
          ) : (
            pendingReports.map((report) => (
              <div
                key={report.id}
                className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-primary/10 text-primary">
                        {report.reference}
                      </span>
                      <h4 className="font-bold text-base text-foreground">{report.title}</h4>
                      <Badge status={report.status} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Submitted by: <strong>{report.author_name}</strong> ({report.author_position})
                      · {report.department_code} · {report.period_label}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(report.created_at).toLocaleDateString()}
                  </span>
                </div>

                <div className="space-y-3 text-sm">
                  <div>
                    <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      Executive Summary
                    </h5>
                    <p className="text-foreground whitespace-pre-wrap leading-relaxed bg-muted/20 p-3 rounded-lg border border-border/50">
                      {report.executive_summary}
                    </p>
                  </div>

                  {report.key_achievements && (
                    <div>
                      <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                        Key Achievements
                      </h5>
                      <p className="text-foreground whitespace-pre-wrap leading-relaxed">
                        {report.key_achievements}
                      </p>
                    </div>
                  )}

                  {report.challenges && (
                    <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" /> Departmental Challenges &amp;
                        Bottlenecks
                      </h5>
                      <p className="text-amber-900 dark:text-amber-100 whitespace-pre-wrap leading-relaxed text-xs">
                        {report.challenges}
                      </p>
                    </div>
                  )}

                  {report.resource_needs && (
                    <div>
                      <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                        Resource Needs &amp; Support Required
                      </h5>
                      <p className="text-foreground whitespace-pre-wrap leading-relaxed text-xs">
                        {report.resource_needs}
                      </p>
                    </div>
                  )}

                  {report.source_report_ids && report.source_report_ids.length > 0 && (
                    <div className="pt-2 text-xs text-muted-foreground">
                      <span>Source operational reports consolidated: </span>
                      <strong className="text-foreground font-mono">
                        {report.source_report_ids.length} linked reports
                      </strong>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-border flex flex-wrap gap-2 justify-end">
                  <SecondaryButton
                    onClick={() => {
                      setSelectedReport(report);
                      setReviewModalMode("return");
                    }}
                    disabled={busy}
                  >
                    <RotateCcw className="w-4 h-4 text-amber-600" />
                    Request Changes
                  </SecondaryButton>

                  <SecondaryButton
                    onClick={() => {
                      setActionAssignModal(report);
                      setActionAssignee(report.author_staff_id);
                    }}
                    disabled={busy}
                  >
                    <Target className="w-4 h-4 text-primary" />
                    Assign Follow-up Action
                  </SecondaryButton>

                  <PrimaryButton
                    onClick={() => {
                      setSelectedReport(report);
                      setReviewModalMode("accept");
                    }}
                    disabled={busy}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Review &amp; Accept Report
                  </PrimaryButton>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── TAB 3: DEPARTMENT LEADS DIRECTORY & HEALTH ──────────────── */}
      {activeTab === "departments" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Configured Departmental Leadership Directory
            </h3>
            <span className="text-xs text-muted-foreground">
              {departmentSummaries.length} Departments
            </span>
          </div>

          <div className="divide-y divide-border border border-border rounded-2xl bg-card overflow-hidden shadow-sm">
            {departmentSummaries.map((dept) => (
              <div
                key={dept.code}
                className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2">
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
                  <div className="text-xs text-muted-foreground flex items-center gap-3 pt-1">
                    <span>
                      Lead: <strong className="text-foreground">{dept.leadName}</strong> (
                      {dept.leadPosition})
                    </span>
                    {dept.hasHrRoute && (
                      <span className="text-blue-600 font-semibold">• HR Route Configured</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0 text-xs text-right">
                  <div>
                    <span className="block font-bold text-foreground">
                      {dept.latestReport ? dept.latestReport.period_label : "No reports yet"}
                    </span>
                    <span className="text-muted-foreground text-[11px]">Latest Report</span>
                  </div>
                  {dept.latestReport && <Badge status={dept.latestReport.status} />}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── TAB 4: EXECUTIVE TASKS & ACTIONS ────────────────────────── */}
      {activeTab === "actions" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Executive Follow-Up Actions &amp; Assignments ({actions.length})
            </h3>
            <div className="flex gap-1.5">
              {(["all", "overdue", "pending", "completed"] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setActionFilter(filter)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${
                    actionFilter === filter
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          {filteredActions.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-border rounded-2xl bg-card space-y-2">
              <CheckCheck className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="text-sm font-semibold text-foreground">No actions matching filter.</p>
              <p className="text-xs text-muted-foreground">
                Actions assigned during report reviews will be tracked and monitored here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border border border-border rounded-2xl bg-card overflow-hidden shadow-sm">
              {filteredActions.map((act) => {
                const isOverdue =
                  (act.status === "pending" || act.status === "in_progress") &&
                  act.due_at &&
                  act.due_at < new Date().toISOString().split("T")[0]!;

                return (
                  <div
                    key={act.id}
                    className={`p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                      isOverdue ? "bg-rose-500/5" : ""
                    }`}
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-foreground">{act.description}</span>
                        <Badge status={act.status} />
                        {isOverdue && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
                            Overdue
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Assigned to:{" "}
                        <strong className="text-foreground">{act.assignee_name}</strong>
                        {act.report_title ? ` · From report: "${act.report_title}"` : ""}
                      </p>
                      {act.resolution_note && (
                        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                          Resolution: {act.resolution_note}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {act.due_at && (
                        <div className="text-right text-xs">
                          <span className="text-muted-foreground block text-[11px]">Due Date</span>
                          <span
                            className={`font-semibold ${
                              isOverdue ? "text-rose-600 dark:text-rose-400" : "text-foreground"
                            }`}
                          >
                            {new Date(act.due_at).toLocaleDateString()}
                          </span>
                        </div>
                      )}

                      {act.status !== "closed" && (
                        <SecondaryButton onClick={() => handleCloseAction(act.id)} disabled={busy}>
                          <CheckCheck className="w-3.5 h-3.5" />
                          Close Action
                        </SecondaryButton>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 5: CHALLENGES & ESCALATIONS FEED ────────────────────── */}
      {activeTab === "escalations" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Departmental Operational Bottlenecks &amp; Escalations ({escalations.length})
            </h3>
          </div>

          {escalations.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-border rounded-2xl bg-card space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="text-sm font-semibold text-foreground">
                No active operational bottlenecks flagged in reports.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {escalations.map((esc) => (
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
                  </div>

                  <div className="pt-2 flex justify-end">
                    <PrimaryButton
                      onClick={() => {
                        const rep = reports.find((r) => r.id === esc.id);
                        if (rep) {
                          setActionAssignModal(rep);
                          setActionAssignee(rep.author_staff_id);
                          setActionDesc(`Address challenge: ${esc.challenges.slice(0, 120)}...`);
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

      {/* ── TAB 6: DIRECT REPORTING ROUTES AUTHORIZATION ───────────── */}
      {activeTab === "direct-routes" && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-border bg-muted/30 text-xs text-muted-foreground space-y-1">
            <h4 className="font-bold text-foreground text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" />
              Executive Direct Reporting Boundary Rule
            </h4>
            <p>
              By default, functional Leads report exclusively to their designated Department Lead
              (e.g., Technical, Learner Engagement, and ICT Leads report to the VLC Lead). Team
              Leads may only submit directly to the Executive Lead when an explicit authorized route
              is configured by the Super Admin in the Reporting Relationships console.
            </p>
          </div>

          <div className="divide-y divide-border border border-border rounded-2xl bg-card overflow-hidden shadow-sm">
            {directRoutes.map((route) => (
              <div
                key={route.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-foreground">{route.staffName}</span>
                    <span className="text-muted-foreground font-mono">({route.staffId})</span>
                    {route.isAuthorized ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                        Direct Route Authorized
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-muted text-muted-foreground">
                        Standard Hierarchy
                      </span>
                    )}
                  </div>
                  <p className="text-muted-foreground mt-0.5">
                    {route.position} · {route.departmentName} ({route.departmentCode})
                  </p>
                  <p className="text-[11px] text-muted-foreground italic mt-0.5">{route.notes}</p>
                </div>

                <div className="shrink-0 text-right">
                  {route.isAuthorized ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      Permitted to submit directly to CEO
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      Submissions route through Department Lead
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── TAB 7: REVIEW DECISION HISTORY ────────────────────────── */}
      {activeTab === "history" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Executive Review &amp; Decision History ({reports.length})
            </h3>
          </div>

          <div className="divide-y divide-border border border-border rounded-2xl bg-card overflow-hidden shadow-sm">
            {reports.map((report) => (
              <div key={report.id} className="p-4 sm:p-5 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">
                      {report.reference}
                    </span>
                    <span className="font-bold text-sm text-foreground">{report.title}</span>
                    <Badge status={report.status} />
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(report.created_at).toLocaleString()}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground">
                  Department: <strong>{report.department_code}</strong> · Author:{" "}
                  <strong>{report.author_name}</strong> ({report.author_position}) · Period:{" "}
                  {report.period_label}
                </p>

                {report.feedback && (
                  <div className="p-2.5 rounded-lg bg-muted/40 text-xs text-foreground border border-border/50">
                    <span className="font-semibold text-muted-foreground block mb-0.5">
                      Review Decision Note:
                    </span>
                    {report.feedback}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── MODAL: Review & Decision (Accept / Return) ────────────── */}
      {reviewModalMode && selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="space-y-1">
              <h4 className="text-base font-bold text-foreground">
                {reviewModalMode === "accept"
                  ? `Review and Accept Report: ${selectedReport.title}`
                  : `Request Changes on Report: ${selectedReport.title}`}
              </h4>
              <p className="text-xs text-muted-foreground">
                {reviewModalMode === "accept"
                  ? "Record your executive acceptance. You may provide optional feedback or commendations."
                  : "Specify required corrections or additions. The department lead will be notified to revise and resubmit."}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Executive Feedback &amp; Decision Notes{" "}
                {reviewModalMode === "return" ? "(Required)" : "(Optional)"}
              </label>
              <textarea
                rows={4}
                className="w-full border border-input rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                placeholder={
                  reviewModalMode === "return"
                    ? "Explain what information requires correction or expansion..."
                    : "Add optional feedback for the department lead..."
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

      {/* ── MODAL: Assign Executive Follow-up Action ──────────────── */}
      {actionAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="space-y-1">
              <h4 className="text-base font-bold text-foreground">
                Assign Executive Follow-Up Action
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
                    Assignee (Responsible Lead) *
                  </label>
                  <select
                    className="w-full border border-input rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                    value={actionAssignee}
                    onChange={(e) => setActionAssignee(e.target.value)}
                  >
                    <option value="">Select responsible lead...</option>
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
                  Action Description &amp; Instructions *
                </label>
                <textarea
                  rows={4}
                  className="w-full border border-input rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                  placeholder="Describe the required follow-up action and expected outcomes..."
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
                Assign Action
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

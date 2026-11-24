/**
 * OperationalReporting — Staff & Team Lead workspace
 *
 * Covers Section 4-A (Staff Dashboard) and 4-B (Team Lead Dashboard)
 * from the EMIS Organizational Reporting Framework spec.
 *
 * Key features:
 *  - View assigned reporting routes (HR, Operational, Executive)
 *  - Submit Scope of Work (→ HR Lead)
 *  - Submit Operational Reports (→ assigned Department Lead)
 *  - Track status of own submissions
 *  - Receive feedback and assigned actions
 */
import { useState, useCallback, useEffect } from "react";
import {
  FileText,
  Send,
  RotateCcw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Plus,
  Inbox,
  RefreshCw,
  ArrowUpRight,
  ListTodo,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, SubTabs, PrimaryButton, SecondaryButton } from "./ui-primitives";
import {
  type ReportingWorkspace,
  type ScopeOfWork,
  type OperationalReport,
  type ExecutiveReport,
  STATUS_COLORS,
  statusLabel,
  CATEGORY_LABELS,
} from "../types/reporting-framework";

// ── helpers ──────────────────────────────────────────────────────────────────

function Badge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_COLORS[status] ?? "bg-muted text-muted-foreground"}`}
    >
      {statusLabel(status)}
    </span>
  );
}

function FieldRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="space-y-0.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="text-sm whitespace-pre-wrap">{value}</p>
    </div>
  );
}

async function loadWorkspace(): Promise<ReportingWorkspace> {
  const { data, error } = await (supabase.rpc as any)("emis_reporting_workspace");
  if (error) throw error;
  return data as unknown as ReportingWorkspace;
}

async function saveAction(action: string, payload: Record<string, unknown>) {
  const { data, error } = await (supabase.rpc as any)("emis_reporting_save", {
    p_action: action,
    p_data: payload,
  });
  if (error) throw error;
  return data;
}

function errorMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: string }).message);
  return "An error occurred.";
}

// ── SoW Form ─────────────────────────────────────────────────────────────────

function SoWForm({
  onDone,
  editing,
}: {
  onDone: () => void | Promise<void>;
  editing?: ScopeOfWork | undefined;
}) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [period, setPeriod] = useState(editing?.period_label ?? "");
  const [responsibilities, setResponsibilities] = useState(editing?.responsibilities ?? "");
  const [activities, setActivities] = useState(editing?.key_activities ?? "");
  const [deliverables, setDeliverables] = useState(editing?.deliverables ?? "");
  const [reportingPeriod, setReportingPeriod] = useState(editing?.reporting_period ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const handleSave = async (submit: boolean) => {
    setErr("");
    if (!title.trim() || !responsibilities.trim() || !period.trim()) {
      setErr("Title, period, and responsibilities are required.");
      return;
    }
    setBusy(true);
    try {
      if (editing && editing.status === "returned") {
        await saveAction("sow.resubmit", {
          id: editing.id,
          title,
          responsibilities,
          key_activities: activities,
          deliverables,
          reporting_period: reportingPeriod,
        });
      } else {
        await saveAction(submit ? "sow.submit" : "sow.draft", {
          title,
          period_label: period,
          responsibilities,
          key_activities: activities,
          deliverables,
          reporting_period: reportingPeriod,
        });
      }
      onDone();
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 p-4 border border-border rounded-xl bg-card">
      <p className="text-sm font-semibold text-foreground">
        {editing ? "Revise Scope of Work" : "New Scope of Work"}
      </p>
      {err && <p className="text-sm text-destructive">{err}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Title *</label>
          <input
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Scope of Work — Q4 2026"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Period *</label>
          <input
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            placeholder="e.g. Q4 2026 / Week 47"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">
          Responsibilities & Assigned Duties *
        </label>
        <textarea
          rows={4}
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          value={responsibilities}
          onChange={(e) => setResponsibilities(e.target.value)}
          placeholder="Describe the duties, responsibilities, and expected results for this period..."
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Key Activities</label>
          <textarea
            rows={3}
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            value={activities}
            onChange={(e) => setActivities(e.target.value)}
            placeholder="List planned activities..."
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Deliverables</label>
          <textarea
            rows={3}
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            value={deliverables}
            onChange={(e) => setDeliverables(e.target.value)}
            placeholder="Expected outputs and deliverables..."
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Reporting Cycle</label>
        <input
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          value={reportingPeriod}
          onChange={(e) => setReportingPeriod(e.target.value)}
          placeholder="e.g. Weekly / Monthly"
        />
      </div>

      <div className="flex gap-2 justify-end flex-wrap">
        <SecondaryButton onClick={onDone} disabled={busy}>
          Cancel
        </SecondaryButton>
        <SecondaryButton onClick={() => handleSave(false)} disabled={busy}>
          Save Draft
        </SecondaryButton>
        <PrimaryButton onClick={() => handleSave(true)} disabled={busy}>
          <Send className="w-4 h-4" />
          Submit to HR
        </PrimaryButton>
      </div>
    </div>
  );
}

// ── Operational Report Form ───────────────────────────────────────────────────

function OprForm({
  routes,
  onDone,
  editing,
}: {
  routes: ReportingWorkspace["routes"];
  onDone: () => void | Promise<void>;
  editing?: OperationalReport | undefined;
}) {
  const operationalRoutes = routes.filter((r) => r.category === "operational");
  const [recipientId, setRecipientId] = useState(
    editing?.recipient_staff_id ?? operationalRoutes[0]?.recipient_staff_id ?? "",
  );
  const selectedRoute = operationalRoutes.find((r) => r.recipient_staff_id === recipientId);

  const [period, setPeriod] = useState(editing?.period_label ?? "");
  const [category, setCategory] = useState(editing?.report_category ?? "");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [summary, setSummary] = useState(editing?.summary ?? "");
  const [achievements, setAchievements] = useState(editing?.achievements ?? "");
  const [challenges, setChallenges] = useState(editing?.challenges ?? "");
  const [nextSteps, setNextSteps] = useState(editing?.next_steps ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (operationalRoutes.length === 0) {
    return (
      <div className="p-4 border border-border rounded-xl bg-card text-sm text-muted-foreground">
        No operational reporting routes have been configured for your account. Contact the Super
        Admin to set up your reporting relationship.
      </div>
    );
  }

  const handleSave = async (submit: boolean) => {
    setErr("");
    if (!title.trim() || !summary.trim() || !period.trim()) {
      setErr("Title, period, and summary are required.");
      return;
    }
    if (!recipientId) {
      setErr("Select a recipient.");
      return;
    }
    setBusy(true);
    try {
      if (editing && editing.status === "changes_requested") {
        await saveAction("opr.resubmit", {
          id: editing.id,
          title,
          summary,
          achievements,
          challenges,
          next_steps: nextSteps,
        });
      } else {
        await saveAction(submit ? "opr.submit" : "opr.draft", {
          recipient_staff_id: recipientId,
          department_code: selectedRoute?.department_code ?? "",
          report_category: category || "General",
          period_label: period,
          title,
          summary,
          achievements,
          challenges,
          next_steps: nextSteps,
        });
      }
      onDone();
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 p-4 border border-border rounded-xl bg-card">
      <p className="text-sm font-semibold text-foreground">
        {editing ? "Revise Operational Report" : "New Operational Report"}
      </p>
      {err && <p className="text-sm text-destructive">{err}</p>}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Submit To *</label>
          <select
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={recipientId}
            onChange={(e) => setRecipientId(e.target.value)}
            disabled={!!editing}
          >
            {operationalRoutes.map((r) => (
              <option key={r.recipient_staff_id} value={r.recipient_staff_id}>
                {r.recipient_name} — {r.recipient_position}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Period *</label>
          <input
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            placeholder="e.g. Week 47, Nov 2026"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Report Category</label>
          <input
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="e.g. Technical, Learner Engagement"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Report Title *</label>
        <input
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. VLC Technical Report — Week 47"
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Summary *</label>
        <textarea
          rows={3}
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Overall summary of activities for this period..."
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Achievements", val: achievements, set: setAchievements },
          { label: "Challenges", val: challenges, set: setChallenges },
          { label: "Next Steps", val: nextSteps, set: setNextSteps },
        ].map(({ label, val, set }) => (
          <div key={label} className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">{label}</label>
            <textarea
              rows={3}
              className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              value={val}
              onChange={(e) => set(e.target.value)}
              placeholder={`${label}...`}
            />
          </div>
        ))}
      </div>

      <div className="flex gap-2 justify-end flex-wrap">
        <SecondaryButton onClick={onDone} disabled={busy}>
          Cancel
        </SecondaryButton>
        <SecondaryButton onClick={() => handleSave(false)} disabled={busy}>
          Save Draft
        </SecondaryButton>
        <PrimaryButton onClick={() => handleSave(true)} disabled={busy}>
          <Send className="w-4 h-4" />
          Submit Report
        </PrimaryButton>
      </div>
    </div>
  );
}

// ── Report card ───────────────────────────────────────────────────────────────

function ReportCard({
  report,
  onRevise,
}: {
  report: OperationalReport | ExecutiveReport;
  onRevise?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="border border-border rounded-xl bg-card overflow-hidden">
      <button
        className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-muted/40 transition-colors"
        onClick={() => setExpanded((x) => !x)}
      >
        <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-foreground truncate">{report.title}</span>
            <Badge status={report.status} />
          </div>
          <p className="text-xs text-muted-foreground">
            {report.reference} · {report.period_label}
            {report.recipient_name ? ` → ${report.recipient_name}` : ""}
          </p>
        </div>
        {expanded ? (
          <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
        ) : (
          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-border bg-muted/20">
          {"summary" in report && (
            <div className="pt-3 space-y-2">
              <FieldRow label="Summary" value={report.summary} />
              <FieldRow label="Achievements" value={report.achievements} />
              <FieldRow label="Challenges" value={report.challenges} />
              <FieldRow label="Next Steps" value={report.next_steps} />
            </div>
          )}
          {"executive_summary" in report && (
            <div className="pt-3 space-y-2">
              <FieldRow label="Executive Summary" value={report.executive_summary} />
              <FieldRow label="Key Achievements" value={report.key_achievements} />
              <FieldRow label="Challenges" value={report.challenges} />
              <FieldRow label="Resource Needs" value={report.resource_needs} />
            </div>
          )}
          {report.feedback && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 mb-1">
                Feedback
              </p>
              <p className="text-sm text-amber-800 dark:text-amber-200 whitespace-pre-wrap">
                {report.feedback}
              </p>
            </div>
          )}
          {(report.status === "changes_requested" || report.status === "draft") && onRevise && (
            <div className="pt-1">
              <SecondaryButton onClick={onRevise}>
                <RotateCcw className="w-3.5 h-3.5" />
                Revise & Resubmit
              </SecondaryButton>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── SoW Card ─────────────────────────────────────────────────────────────────

function SoWCard({ sow, onRevise }: { sow: ScopeOfWork; onRevise?: () => void }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="border border-border rounded-xl bg-card overflow-hidden">
      <button
        className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-muted/40 transition-colors"
        onClick={() => setExpanded((x) => !x)}
      >
        <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold truncate">{sow.title}</span>
            <Badge status={sow.status} />
          </div>
          <p className="text-xs text-muted-foreground">
            {sow.reference} · {sow.period_label}
          </p>
        </div>
        {expanded ? (
          <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
        ) : (
          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-border bg-muted/20">
          <div className="pt-3 space-y-2">
            <FieldRow label="Responsibilities" value={sow.responsibilities} />
            <FieldRow label="Key Activities" value={sow.key_activities} />
            <FieldRow label="Deliverables" value={sow.deliverables} />
            <FieldRow label="Reporting Cycle" value={sow.reporting_period} />
          </div>
          {sow.hr_feedback && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 mb-1">
                HR Feedback
              </p>
              <p className="text-sm text-amber-800 dark:text-amber-200">{sow.hr_feedback}</p>
            </div>
          )}
          {sow.status === "returned" && onRevise && (
            <SecondaryButton onClick={onRevise}>
              <RotateCcw className="w-3.5 h-3.5" />
              Revise & Resubmit
            </SecondaryButton>
          )}
        </div>
      )}
    </div>
  );
}

// ── Assigned Actions panel ────────────────────────────────────────────────────

function AssignedActionsPanel({ actions }: { actions: ReportingWorkspace["assignedActions"] }) {
  const [busy, setBusy] = useState(false);

  const updateStatus = async (id: string, status: string) => {
    setBusy(true);
    try {
      await saveAction("action.update", { id, status });
    } finally {
      setBusy(false);
    }
  };

  if (actions.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4 text-center">
        No pending actions assigned to you.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {actions.map((a) => (
        <div key={a.id} className="p-4 border border-border rounded-xl bg-card space-y-2">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <p className="text-sm font-semibold">{a.description}</p>
              {a.report_title && (
                <p className="text-xs text-muted-foreground">From: {a.report_title}</p>
              )}
            </div>
            <Badge status={a.status} />
          </div>
          {a.due_at && (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Due {new Date(a.due_at).toLocaleDateString()}
            </p>
          )}
          {a.status === "pending" && (
            <div className="flex gap-2 flex-wrap">
              <SecondaryButton
                disabled={busy}
                onClick={() => updateStatus(a.id, "in_progress")}
              >
                Mark In Progress
              </SecondaryButton>
              <PrimaryButton disabled={busy} onClick={() => updateStatus(a.id, "completed")}>
                <CheckCircle2 className="w-3.5 h-3.5" />
                Mark Completed
              </PrimaryButton>
            </div>
          )}
          {a.status === "in_progress" && (
            <PrimaryButton disabled={busy} onClick={() => updateStatus(a.id, "completed")}>
              <CheckCircle2 className="w-3.5 h-3.5" />
              Mark Completed
            </PrimaryButton>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Routing info panel ────────────────────────────────────────────────────────

function RoutesPanel({ routes }: { routes: ReportingWorkspace["routes"] }) {
  if (routes.length === 0) {
    return (
      <div className="p-4 border border-border rounded-xl bg-muted/40 text-sm text-muted-foreground">
        No reporting routes configured yet. Contact the Super Admin to set up your reporting
        relationships.
      </div>
    );
  }

  const grouped: Record<string, typeof routes> = {};
  for (const r of routes) {
    if (!grouped[r.category]) grouped[r.category] = [];
    grouped[r.category]!.push(r);
  }

  return (
    <div className="space-y-3">
      {Object.entries(grouped).map(([cat, items]) => (
        <div key={cat} className="border border-border rounded-xl bg-card overflow-hidden">
          <div className="px-4 py-2 bg-muted/40 border-b border-border">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {CATEGORY_LABELS[cat as keyof typeof CATEGORY_LABELS] ?? cat} Reporting
            </p>
          </div>
          <div className="divide-y divide-border">
            {items.map((r) => (
              <div key={r.id} className="px-4 py-3 flex items-center gap-3">
                <ArrowUpRight className="w-4 h-4 text-primary shrink-0" />
                <div>
                  <p className="text-sm font-medium">{r.recipient_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.recipient_position}
                    {r.recipient_dept_name ? ` · ${r.recipient_dept_name}` : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function OperationalReporting() {
  const [data, setData] = useState<ReportingWorkspace | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("routes");
  const [showSoW, setShowSoW] = useState(false);
  const [showOpr, setShowOpr] = useState(false);
  const [reviseSoW, setReviseSoW] = useState<ScopeOfWork | undefined>();
  const [reviseOpr, setReviseOpr] = useState<OperationalReport | undefined>();

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      setData(await loadWorkspace());
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const done = async () => {
    setShowSoW(false);
    setShowOpr(false);
    setReviseSoW(undefined);
    setReviseOpr(undefined);
    await load();
  };

  const tabs = [
    { id: "routes", label: "My Reporting Routes" },
    { id: "sow", label: "Scope of Work" },
    { id: "reports", label: "Operational Reports" },
    { id: "actions", label: "Assigned Actions" },
  ];

  const pendingActions = data?.assignedActions.filter((a) =>
    ["pending", "in_progress"].includes(a.status),
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="My Reporting"
        description="Submit work reports and track your reporting obligations"
        icon={Inbox}
        actions={
          <SecondaryButton onClick={load} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </SecondaryButton>
        }
      />

      {err && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive">
          {err}
        </div>
      )}

      {/* Summary chips */}
      {data && (
        <div className="flex flex-wrap gap-2">
          {[
            {
              icon: ListTodo,
              label: "Pending actions",
              count: pendingActions?.length ?? 0,
              color: "text-blue-600",
            },
            {
              icon: Clock,
              label: "Drafts",
              count:
                (data.operationalReports.filter((r) => r.status === "draft").length ?? 0) +
                (data.scopeOfWork.filter((s) => s.status === "draft").length ?? 0),
              color: "text-muted-foreground",
            },
            {
              icon: AlertTriangle,
              label: "Needs revision",
              count:
                data.operationalReports.filter((r) => r.status === "changes_requested").length +
                data.scopeOfWork.filter((s) => s.status === "returned").length,
              color: "text-amber-600",
            },
            {
              icon: CheckCircle2,
              label: "Reviewed",
              count: data.operationalReports.filter((r) => r.status === "reviewed").length,
              color: "text-green-600",
            },
          ].map(({ icon: Icon, label, count, color }) => (
            <div
              key={label}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-border text-sm"
            >
              <Icon className={`w-4 h-4 ${color}`} />
              <span className="font-semibold">{count}</span>
              <span className="text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      )}

      <SubTabs
        tabs={tabs.map((t) => ({
          ...t,
          badge:
            t.id === "actions" && pendingActions?.length
              ? pendingActions.length
              : undefined,
        }))}
        active={tab}
        onChange={setTab}
      />

      {tab === "routes" && <RoutesPanel routes={data?.routes ?? []} />}

      {tab === "sow" && (
        <div className="space-y-3">
          {!showSoW && !reviseSoW && (
            <div className="flex justify-end">
              <PrimaryButton onClick={() => setShowSoW(true)}>
                <Plus className="w-4 h-4" />
                New Scope of Work
              </PrimaryButton>
            </div>
          )}
          {(showSoW || reviseSoW) && (
            <SoWForm
              onDone={done}
              editing={reviseSoW}
            />
          )}
          {(data?.scopeOfWork ?? []).length === 0 && !showSoW && !reviseSoW ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              No Scope of Work submissions yet.
            </p>
          ) : (
            (data?.scopeOfWork ?? []).map((s) => (
              <SoWCard
                key={s.id}
                sow={s}
                onRevise={() => {
                  setReviseSoW(s);
                  setShowSoW(false);
                }}
              />
            ))
          )}
        </div>
      )}

      {tab === "reports" && (
        <div className="space-y-3">
          {!showOpr && !reviseOpr && (
            <div className="flex justify-end">
              <PrimaryButton onClick={() => setShowOpr(true)}>
                <Plus className="w-4 h-4" />
                New Report
              </PrimaryButton>
            </div>
          )}
          {(showOpr || reviseOpr) && (
            <OprForm
              routes={data?.routes ?? []}
              onDone={done}
              editing={reviseOpr}
            />
          )}
          {(data?.operationalReports ?? []).length === 0 && !showOpr && !reviseOpr ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              No operational reports submitted yet.
            </p>
          ) : (
            (data?.operationalReports ?? []).map((r) => (
              <ReportCard
                key={r.id}
                report={r}
                onRevise={() => {
                  setReviseOpr(r);
                  setShowOpr(false);
                }}
              />
            ))
          )}
        </div>
      )}

      {tab === "actions" && (
        <AssignedActionsPanel actions={data?.assignedActions ?? []} />
      )}
    </div>
  );
}

/**
 * HRReportingTab — lets the HR Lead report to the Executive Lead on the
 * requests made by staff (leave, profile changes, grievances, documents).
 *
 * It reuses the existing EMIS reporting framework:
 *   - HR pulls a live summary of staff requests from the IMS store.
 *   - HR submits an Executive Report (exr.submit) to the Executive Lead via a
 *     configured executive reporting route.
 *   - HR can see feedback from the Executive and resubmit returned reports.
 *
 * The HR Lead does NOT gain access to confidential personnel records beyond
 * what they already administer — this is a reporting/summary surface only.
 */
import { useState, useCallback, useEffect } from "react";
import {
  FileText,
  Send,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Users,
  Inbox,
  Paperclip,
} from "lucide-react";
import { TaskDocumentUploader } from "../staff/TaskDocumentUploader";
import { type TaskAttachment } from "../staff/use-task-attachments";
import { supabase } from "@/integrations/supabase/client";
import {
  SectionCard,
  StatCard,
  PrimaryButton,
  SecondaryButton,
  EmptyState,
  InfoCallout,
  RefChip,
  StatusBadge,
} from "../ui-primitives";
import { useIMS } from "../../ims-context";
import {
  type ReportingWorkspace,
  type ExecutiveReport,
  STATUS_COLORS,
  statusLabel,
} from "../../types/reporting-framework";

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

function errorMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e)
    return String((e as { message: string }).message);
  return "An error occurred.";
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

const inputCls =
  "w-full text-sm p-2.5 rounded-lg border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent focus:outline-none";

// ── Executive report form ────────────────────────────────────────────────────

function ExecutiveReportForm({
  routes,
  onDone,
  editing,
}: {
  routes: ReportingWorkspace["routes"];
  onDone: () => void | Promise<void>;
  editing?: ExecutiveReport | undefined;
}) {
  const execRoutes = routes.filter((r) => r.category === "executive");
  const [recipientId, setRecipientId] = useState(
    editing?.recipient_staff_id ?? execRoutes[0]?.recipient_staff_id ?? "",
  );
  const selectedRoute = execRoutes.find((r) => r.recipient_staff_id === recipientId);

  const [period, setPeriod] = useState(editing?.period_label ?? "");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [summary, setSummary] = useState(editing?.executive_summary ?? "");
  const [achievements, setAchievements] = useState(editing?.key_achievements ?? "");
  const [challenges, setChallenges] = useState(editing?.challenges ?? "");
  const [resourceNeeds, setResourceNeeds] = useState(editing?.resource_needs ?? "");
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (execRoutes.length === 0) {
    return (
      <div className="p-4 border border-border rounded-xl bg-card text-sm text-muted-foreground">
        No executive reporting route has been configured for your account. The Super Admin must
        configure an <span className="font-semibold">Executive</span> reporting relationship from
        you to the Executive Lead before you can submit reports.
      </div>
    );
  }

  const handleSave = async (submit: boolean) => {
    setErr("");
    if (!title.trim() || !summary.trim() || !period.trim()) {
      setErr("Title, period, and executive summary are required.");
      return;
    }
    if (!recipientId) {
      setErr("Select a recipient.");
      return;
    }
    setBusy(true);
    try {
      const attachmentMeta = (attachments ?? []).map((a) => ({
        id: a.id,
        name: a.name,
        mimeType: a.mimeType,
        size: a.size,
        storagePath: a.storagePath,
        uploadedAt: a.uploadedAt,
      }));
      if (editing && editing.status === "changes_requested") {
        await saveAction("exr.resubmit", {
          id: editing.id,
          title,
          executive_summary: summary,
          key_achievements: achievements,
          challenges,
          resource_needs: resourceNeeds,
          attachments: attachmentMeta,
        });
      } else {
        await saveAction(submit ? "exr.submit" : "exr.draft", {
          recipient_staff_id: recipientId,
          department_code: selectedRoute?.department_code ?? "HR",
          period_label: period,
          title,
          executive_summary: summary,
          key_achievements: achievements,
          challenges,
          resource_needs: resourceNeeds,
          source_report_ids: [],
          attachments: attachmentMeta,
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
        {editing ? "Revise Executive Report" : "New Report to Executive Lead"}
      </p>
      {err && <p className="text-sm text-destructive">{err}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Submit To *</label>
          <select
            className={inputCls}
            value={recipientId}
            onChange={(e) => setRecipientId(e.target.value)}
            disabled={!!editing}
          >
            {execRoutes.map((r) => (
              <option key={r.recipient_staff_id} value={r.recipient_staff_id}>
                {r.recipient_name} — {r.recipient_position}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Reporting Period *</label>
          <input
            className={inputCls}
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            placeholder="e.g. Week 47, Nov 2026"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Report Title *</label>
        <input
          className={inputCls}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. HR Staff Requests Summary — Week 47"
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Executive Summary *</label>
        <textarea
          rows={4}
          className={`${inputCls} resize-none`}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Summarise the staff requests handled this period — leave, profile changes, grievances, documentation..."
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Key Achievements", val: achievements, set: setAchievements },
          { label: "Challenges", val: challenges, set: setChallenges },
          { label: "Resource Needs", val: resourceNeeds, set: setResourceNeeds },
        ].map(({ label, val, set }) => (
          <div key={label} className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">{label}</label>
            <textarea
              rows={3}
              className={`${inputCls} resize-none`}
              value={val}
              onChange={(e) => set(e.target.value)}
              placeholder={`${label}...`}
            />
          </div>
        ))}
      </div>

      {/* Supporting documents upload area */}
      <div className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900 dark:text-emerald-300">
          <Paperclip className="h-3 w-3" />
          Supporting Documents
        </div>
        <p className="text-[11px] text-muted-foreground">
          Attach any supporting document — any type up to 100 MB. Video is not allowed.
        </p>
        <TaskDocumentUploader
          attachments={attachments}
          onAttachmentsChange={setAttachments}
          folder="hr-exec-report"
          compact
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
          Submit to Executive
        </PrimaryButton>
      </div>
    </div>
  );
}

// ── Executive report card ────────────────────────────────────────────────────

function ExecutiveReportCard({
  report,
  onRevise,
}: {
  report: ExecutiveReport;
  onRevise?: (() => void) | undefined;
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
          <div className="pt-3 space-y-2">
            <FieldRow label="Executive Summary" value={report.executive_summary} />
            <FieldRow label="Key Achievements" value={report.key_achievements} />
            <FieldRow label="Challenges" value={report.challenges} />
            <FieldRow label="Resource Needs" value={report.resource_needs} />
          </div>
          {report.feedback && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 mb-1">
                Executive Feedback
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

// ── Main tab ──────────────────────────────────────────────────────────────────

export function HRReportingTab() {
  const { state } = useIMS();
  const [workspace, setWorkspace] = useState<ReportingWorkspace | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ExecutiveReport | undefined>(undefined);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setWorkspace(await loadWorkspace());
    } catch (e) {
      setWorkspace(null);
      setError(errorMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Live staff-request metrics from the IMS store.
  const pendingLeaves = state.leaveRequests.filter(
    (l) => l.status !== "Approved" && !l.status.includes("Rejected"),
  ).length;
  const pendingProfile = state.profileChangeRequests.filter(
    (p) => p.status === "Pending HR Review",
  ).length;
  const pendingDocs = state.employeeDocs.filter((d) => d.status === "Pending Review").length;
  const openGrievances = state.grievances.filter((g) => g.status !== "Closed").length;

  const execReports = workspace?.executiveReports ?? [];
  const execRoutes = workspace?.routes.filter((r) => r.category === "executive") ?? [];
  const submitted = execReports.filter((r) => r.status === "submitted").length;
  const returned = execReports.filter((r) => r.status === "changes_requested").length;
  const reviewed = execReports.filter((r) => r.status === "reviewed").length;

  const handleDone = async () => {
    setShowForm(false);
    setEditing(undefined);
    await refresh();
  };

  return (
    <div className="space-y-6">
      <SectionCard
        title="Report to Executive Lead"
        description="Summarise the staff requests HR has handled and submit to the Executive Lead for oversight"
        icon={FileText}
        actions={
          <SecondaryButton onClick={() => void refresh()} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </SecondaryButton>
        }
      >
        <InfoCallout tone="info" icon={FileText}>
          Use this module to keep the Executive Lead informed about the volume and status of staff
          requests — leave, profile changes, documentation, and grievances — without exposing
          confidential personnel records. The Executive reviews your summary and may return it with
          feedback or assign follow-up actions.
        </InfoCallout>
      </SectionCard>

      {/* Staff request metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatCard
          label="Pending Leave"
          value={pendingLeaves}
          hint="Awaiting review"
          icon={Clock}
          tone="pending"
        />
        <StatCard
          label="Profile Changes"
          value={pendingProfile}
          hint="Awaiting HR review"
          icon={ShieldCheck}
          tone="review"
        />
        <StatCard
          label="Docs Pending"
          value={pendingDocs}
          hint="Awaiting review"
          icon={FileText}
          tone="warning"
        />
        <StatCard
          label="Open Grievances"
          value={openGrievances}
          hint="Under investigation"
          icon={ShieldAlert}
          tone="pending"
        />
        <StatCard
          label="Staff on Record"
          value={state.users.length}
          hint="Total personnel"
          icon={Users}
          tone="neutral"
        />
      </div>

      {/* Report submission status */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="Submitted"
          value={submitted}
          hint="Awaiting exec review"
          icon={Inbox}
          tone="info"
        />
        <StatCard
          label="Returned"
          value={returned}
          hint="Needs revision"
          icon={RotateCcw}
          tone="warning"
        />
        <StatCard
          label="Reviewed"
          value={reviewed}
          hint="Accepted by exec"
          icon={ShieldCheck}
          tone="positive"
        />
        <StatCard
          label="Exec Routes"
          value={execRoutes.length}
          hint="Configured recipients"
          icon={FileText}
          tone="neutral"
        />
      </div>

      {error && (
        <p role="alert" className="rounded bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {/* Action bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="text-base font-semibold text-foreground">Executive Reports</h3>
        <PrimaryButton
          onClick={() => {
            setEditing(undefined);
            setShowForm(true);
          }}
        >
          <Send className="w-4 h-4" />
          New Report to Executive
        </PrimaryButton>
      </div>

      {showForm && (
        <ExecutiveReportForm
          routes={workspace?.routes ?? []}
          onDone={handleDone}
          editing={editing}
        />
      )}

      {/* Reports list */}
      {execReports.length === 0 && !showForm ? (
        <SectionCard title="Submitted Reports" icon={FileText}>
          <EmptyState
            message="No executive reports submitted yet."
            hint="Create a new report to summarise staff requests for the Executive Lead."
          />
        </SectionCard>
      ) : (
        <div className="space-y-3">
          {execReports.map((r) => (
            <ExecutiveReportCard
              key={r.id}
              report={r}
              onRevise={
                r.status === "changes_requested" || r.status === "draft"
                  ? () => {
                      setEditing(r);
                      setShowForm(true);
                    }
                  : undefined
              }
            />
          ))}
        </div>
      )}

      {/* Recent staff requests reference (read-only summary for HR to compile) */}
      <SectionCard
        title="Recent Staff Requests"
        description="Reference list to help compile your executive report"
        icon={Inbox}
        bodyClassName="space-y-2"
      >
        {state.leaveRequests.length === 0 &&
        state.profileChangeRequests.length === 0 &&
        state.employeeDocs.length === 0 ? (
          <EmptyState message="No recent staff requests on record." />
        ) : (
          <div className="space-y-2">
            {state.leaveRequests.slice(0, 5).map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-border bg-card"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <RefChip>{l.reference}</RefChip>
                  <span className="text-sm text-foreground truncate">
                    {l.employeeName} — {l.leaveType} ({l.daysRequested}d)
                  </span>
                </div>
                <StatusBadge status={l.status} />
              </div>
            ))}
            {state.profileChangeRequests.slice(0, 3).map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-border bg-card"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <RefChip>{p.employeeId}</RefChip>
                  <span className="text-sm text-foreground truncate">
                    {p.employeeName} — {p.fieldName} update
                  </span>
                </div>
                <StatusBadge status={p.status} />
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

export default HRReportingTab;

/**
 * PersonalAssistantDashboard — dedicated workspace for the
 * FARM STEW Founder's Personal Assistant / Executive Personal Assistant.
 *
 * Reporting chain implemented here:
 *   Departmental Leads  →  PA  →  Executive Lead
 *
 * The PA does not inherit Executive Director approval authority. They
 * consolidate departmental lead reports and communicate directly with the
 * Executive Lead — forwarding summaries, tracking follow-up actions, and
 * surfacing escalations. All other IMS modules keep working unchanged.
 *
 * This is additive: the existing `dashboard` tab (ExecutiveDashboard) and the
 * `reporting` tab (ReportingHub) remain available to every other role.
 */
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, SubTabs, PrimaryButton, SecondaryButton } from "./ui-primitives";
import {
  Briefcase,
  Inbox,
  Send,
  Users,
  RefreshCw,
  CheckCircle2,
  RotateCcw,
  FileText,
  ClipboardList,
  AlertTriangle,
  Clock,
  Network,
  Paperclip,
} from "lucide-react";
import { TaskDocumentUploader } from "./staff/TaskDocumentUploader";
import { type TaskAttachment } from "./staff/use-task-attachments";
import {
  type LeadInbox,
  type OperationalReport,
  type ExecutiveReport,
  type ReportingCategory,
  STATUS_COLORS,
  statusLabel,
} from "../types/reporting-framework";

// ── helpers ──────────────────────────────────────────────────────────────────

function errorMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e)
    return String((e as { message: string }).message);
  return "An error occurred.";
}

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

async function loadInbox(category: ReportingCategory): Promise<LeadInbox | null> {
  const { data, error } = await (supabase.rpc as any)("emis_lead_inbox", { p_category: category });
  if (error) return null;
  return data as unknown as LeadInbox;
}

async function saveAction(action: string, payload: Record<string, unknown>) {
  const { error } = await (supabase.rpc as any)("emis_reporting_save", {
    p_action: action,
    p_data: payload,
  });
  if (error) throw error;
}

// ── Departmental lead report card (forward / return) ──────────────────────────

function DeptLeadReportCard({
  report,
  onAction,
}: {
  report: OperationalReport;
  onAction: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [notes, setNotes] = useState("");

  const handle = async (action: "accept" | "return") => {
    setBusy(true);
    setErr("");
    try {
      await saveAction(action === "accept" ? "opr.review.accept" : "opr.review.return", {
        id: report.id,
        feedback: notes.trim() || undefined,
      });
      setNotes("");
      onAction();
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border border-border rounded-xl bg-card overflow-hidden">
      <button
        className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-muted/40 transition-colors"
        onClick={() => setExpanded((x) => !x)}
      >
        <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold truncate">{report.title}</span>
            <Badge status={report.status} />
          </div>
          <p className="text-xs text-muted-foreground">
            {report.reference} · {report.report_category} · {report.period_label}
            {report.author_name ? ` · From: ${report.author_name}` : ""}
          </p>
        </div>
      </button>
      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-border bg-muted/20">
          <div className="pt-3 space-y-2">
            {report.author_name && (
              <p className="text-xs text-muted-foreground">
                Submitted by: <strong>{report.author_name}</strong> ({report.author_position})
              </p>
            )}
            <FieldRow label="Summary" value={report.summary} />
            <FieldRow label="Achievements" value={report.achievements} />
            <FieldRow label="Challenges" value={report.challenges} />
            <FieldRow label="Next Steps" value={report.next_steps} />
          </div>
          {err && <p className="text-sm text-destructive">{err}</p>}
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">
              Note for Executive Lead (optional)
            </label>
            <textarea
              rows={2}
              className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add a summary note for the Executive Lead…"
            />
          </div>
          <div className="flex gap-2 flex-wrap pt-1">
            <PrimaryButton disabled={busy} onClick={() => handle("accept")}>
              <CheckCircle2 className="w-4 h-4" />
              Forward to Executive Lead
            </PrimaryButton>
            <SecondaryButton disabled={busy} onClick={() => handle("return")}>
              <RotateCcw className="w-4 h-4" />
              Return to Lead
            </SecondaryButton>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Executive summary submission form ─────────────────────────────────────────

function ExecutiveSummaryForm({
  sourceReports,
  onSubmitted,
}: {
  sourceReports: OperationalReport[];
  onSubmitted: () => void;
}) {
  const [title, setTitle] = useState("");
  const [period, setPeriod] = useState("");
  const [summary, setSummary] = useState("");
  const [achievements, setAchievements] = useState("");
  const [challenges, setChallenges] = useState("");
  const [needs, setNeeds] = useState("");
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState(false);

  const submit = async () => {
    setErr("");
    if (!title.trim() || !summary.trim()) {
      setErr("Title and executive summary are required.");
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
      await saveAction("exr.create", {
        title: title.trim(),
        period_label: period.trim() || "Consolidated update",
        executive_summary: summary.trim(),
        key_achievements: achievements.trim(),
        challenges: challenges.trim(),
        resource_needs: needs.trim(),
        source_report_ids: sourceReports.filter((r) => r.status === "reviewed").map((r) => r.id),
        attachments: attachmentMeta,
      });
      setTitle("");
      setPeriod("");
      setSummary("");
      setAchievements("");
      setChallenges("");
      setNeeds("");
      setAttachments([]);
      setOk(true);
      onSubmitted();
      setTimeout(() => setOk(false), 3000);
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border border-border rounded-xl bg-card p-5 space-y-4">
      <div className="space-y-1">
        <p className="text-sm font-bold text-foreground">Consolidated summary to Executive Lead</p>
        <p className="text-xs text-muted-foreground">
          Synthesise the departmental lead reports above into a single executive briefing for the
          Executive Lead.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Briefing title *</label>
          <input
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Weekly consolidated departmental briefing"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Period label</label>
          <input
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            placeholder="e.g. Week of 1 Dec 2026"
          />
        </div>
      </div>
      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Executive summary *</label>
        <textarea
          rows={3}
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Key achievements</label>
          <textarea
            rows={2}
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            value={achievements}
            onChange={(e) => setAchievements(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Challenges</label>
          <textarea
            rows={2}
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            value={challenges}
            onChange={(e) => setChallenges(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Resource needs</label>
          <textarea
            rows={2}
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            value={needs}
            onChange={(e) => setNeeds(e.target.value)}
          />
        </div>
      </div>
      {err && <p className="text-sm text-destructive">{err}</p>}
      {ok && (
        <p className="text-sm text-emerald-600 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" /> Submitted to the Executive Lead.
        </p>
      )}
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
          folder="pa-exec-summary"
          compact
        />
      </div>
      <div className="flex justify-end">
        <PrimaryButton disabled={busy} onClick={submit}>
          <Send className="w-4 h-4" />
          Send to Executive Lead
        </PrimaryButton>
      </div>
    </div>
  );
}

// ── Follow-up action card ─────────────────────────────────────────────────────

function ActionCard({
  action,
  onAction,
}: {
  action: import("../types/reporting-framework").ExecutiveAction;
  onAction: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");

  const resolve = async (status: "completed" | "closed") => {
    setBusy(true);
    setErr("");
    try {
      await saveAction("action.update", {
        id: action.id,
        status,
        resolution_note: note.trim() || undefined,
      });
      setNote("");
      onAction();
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border border-border rounded-xl bg-card p-4 space-y-2">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0 space-y-1">
          {action.report_title && (
            <p className="text-xs text-muted-foreground">
              Linked report: <span className="font-medium">{action.report_title}</span>
            </p>
          )}
          <p className="text-sm font-medium text-foreground">{action.description}</p>
          {action.assignee_name && (
            <p className="text-xs text-muted-foreground">
              Assigned to: <strong>{action.assignee_name}</strong>
            </p>
          )}
          {action.due_at && (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" /> Due:{" "}
              {new Date(action.due_at).toLocaleDateString("en-GB", {
                timeZone: "Africa/Blantyre",
              })}
            </p>
          )}
        </div>
        <Badge status={action.status} />
      </div>
      {err && <p className="text-xs text-destructive">{err}</p>}
      {action.status !== "completed" && action.status !== "closed" && (
        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
          <input
            className="flex-1 border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="Resolution note…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="flex gap-2">
            <SecondaryButton size="sm" disabled={busy} onClick={() => resolve("completed")}>
              <CheckCircle2 className="w-4 h-4" />
              Mark Completed
            </SecondaryButton>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main dashboard ───────────────────────────────────────────────────────────

export function PersonalAssistantDashboard() {
  const [tab, setTab] = useState("dept-reports");
  const [inbox, setInbox] = useState<LeadInbox | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const data = await loadInbox("operational");
      setInbox(data);
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const reports = inbox?.operationalReports ?? [];
  const pending = reports.filter((r) => r.status === "submitted");
  const reviewed = reports.filter((r) => r.status === "reviewed");
  const actions = inbox?.executiveActions ?? [];
  const execReports = inbox?.executiveReports ?? [];

  const tabs = [
    { id: "dept-reports", label: "Dept Lead Reports", badge: pending.length },
    { id: "executive", label: "Executive Briefings", badge: execReports.length },
    { id: "actions", label: "Follow-up Actions", badge: actions.length },
    { id: "reporters", label: "Leads I Receive From" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Executive Personal Assistant — Departmental Reporting Desk"
        description="Consolidate departmental lead reports and brief the Executive Lead. Reports flow Department Leads → you → Executive Lead."
        icon={Briefcase}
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

      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-card border border-border rounded-lg p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Pending Dept Reports
            </span>
            <Inbox className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-foreground">{pending.length}</div>
        </div>
        <div className="bg-card border border-border rounded-lg p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Forwarded
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-foreground">{reviewed.length}</div>
        </div>
        <div className="bg-card border border-border rounded-lg p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Executive Briefings
            </span>
            <Network className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-bold text-foreground">{execReports.length}</div>
        </div>
        <div className="bg-card border border-border rounded-lg p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Open Actions
            </span>
            <AlertTriangle className="w-4 h-4 text-orange-600" />
          </div>
          <div className="text-2xl font-bold text-foreground">
            {actions.filter((a) => a.status !== "completed" && a.status !== "closed").length}
          </div>
        </div>
      </div>

      <SubTabs tabs={tabs} active={tab} onChange={setTab} />

      {loading ? (
        <div className="flex justify-center py-12">
          <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          {tab === "dept-reports" && (
            <div className="space-y-4">
              {pending.length === 0 ? (
                <div className="p-6 rounded-xl border border-border bg-card text-center text-sm text-muted-foreground">
                  No departmental lead reports awaiting your review right now.
                </div>
              ) : (
                pending.map((r) => <DeptLeadReportCard key={r.id} report={r} onAction={load} />)
              )}
              {reviewed.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-muted-foreground">
                    Already forwarded to Executive Lead
                  </p>
                  {reviewed.map((r) => (
                    <DeptLeadReportCard key={r.id} report={r} onAction={load} />
                  ))}
                </div>
              )}
              <ExecutiveSummaryForm sourceReports={reports} onSubmitted={load} />
            </div>
          )}

          {tab === "executive" && (
            <div className="space-y-3">
              {execReports.length === 0 ? (
                <div className="p-6 rounded-xl border border-border bg-card text-center text-sm text-muted-foreground">
                  No executive briefings sent yet. Consolidate departmental reports and send a
                  summary above.
                </div>
              ) : (
                execReports.map((r) => (
                  <div key={r.id} className="border border-border rounded-xl bg-card p-4 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-foreground">{r.title}</span>
                      <Badge status={r.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {r.reference} · {r.period_label}
                      {r.feedback ? ` · Executive Lead feedback: ${r.feedback}` : ""}
                    </p>
                    {r.executive_summary && (
                      <p className="text-sm text-foreground mt-1">{r.executive_summary}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "actions" && (
            <div className="space-y-3">
              {actions.length === 0 ? (
                <div className="p-6 rounded-xl border border-border bg-card text-center text-sm text-muted-foreground">
                  No follow-up actions assigned from executive briefings yet.
                </div>
              ) : (
                actions.map((a) => <ActionCard key={a.id} action={a} onAction={load} />)
              )}
            </div>
          )}

          {tab === "reporters" && (
            <div className="space-y-3">
              {(inbox?.reporters ?? []).length === 0 ? (
                <div className="p-6 rounded-xl border border-border bg-card text-center text-sm text-muted-foreground">
                  No departmental leads are configured to report to you yet. A Super Admin can add
                  the reporting relationship in Reporting Admin.
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {(inbox?.reporters ?? []).map((r) => (
                    <div
                      key={r.reporter_staff_id}
                      className="border border-border rounded-xl bg-card p-4 flex items-start gap-3"
                    >
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <Users className="w-5 h-5 text-primary" />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-foreground">{r.full_name}</p>
                        <p className="text-xs text-muted-foreground">{r.position}</p>
                        <p className="text-xs text-muted-foreground">
                          {r.department_name ?? r.department_code}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="p-4 rounded-xl bg-muted/40 border border-border text-xs text-muted-foreground space-y-1">
                <p className="font-semibold text-foreground flex items-center gap-1.5">
                  <ClipboardList className="w-4 h-4" /> Reporting chain
                </p>
                <p>
                  Departmental Leads submit operational reports to you. You consolidate them and
                  send an executive briefing directly to the Executive Lead. Follow-up actions
                  assigned from accepted briefings appear under Follow-up Actions.
                </p>
                <p>
                  You do not inherit Executive Director approval authority — finance, leave and HR
                  approvals continue through their own configured approval hierarchies.
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * LeadInbox — Shared inbox component for Department Leads.
 *
 * Used by:
 *  - VLC Lead (category='operational') — sees Operational Reports from Technical,
 *    Learner Engagement, and ICT & Marketing Leads.
 *  - HR Lead (category='hr') — sees Scope of Work and leave submissions from all
 *    authorized staff and leads across departments.
 *  - Executive Lead (category='executive') — sees Executive Reports from all
 *    configured Department Leads plus authorized direct submissions.
 *
 * The backend (`emis_lead_inbox`) enforces who can see what via RLS and
 * configured reporting relationships — this component only presents data.
 */
import { useState, useCallback, useEffect } from "react";
import {
  Inbox,
  RefreshCw,
  CheckCircle2,
  RotateCcw,
  FileText,
  ChevronDown,
  ChevronRight,
  Users,
  Clock,
  AlertTriangle,
  Plus,
  Send,
  ClipboardList,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, SubTabs, PrimaryButton, SecondaryButton } from "./ui-primitives";
import {
  type LeadInbox,
  type OperationalReport,
  type ScopeOfWork,
  type ExecutiveReport,
  type ReportingWorkspace,
  type ReportingCategory,
  STATUS_COLORS,
  statusLabel,
  CATEGORY_LABELS,
} from "../types/reporting-framework";

// ── helpers ──────────────────────────────────────────────────────────────────

function Badge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_COLORS[status] ?? "bg-muted text-muted-foreground"}`}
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

function errorMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e)
    return String((e as { message: string }).message);
  return "An error occurred.";
}

async function loadInbox(category: ReportingCategory): Promise<LeadInbox> {
  const { data, error } = await (supabase.rpc as any)("emis_lead_inbox", { p_category: category });
  if (error) throw error;
  return data as unknown as LeadInbox;
}

async function saveAction(action: string, payload: Record<string, unknown>) {
  const { data, error } = await (supabase.rpc as any)("emis_reporting_save", {
    p_action: action,
    p_data: payload,
  });
  if (error) throw error;
  return data;
}

// ── Feedback modal ────────────────────────────────────────────────────────────

function FeedbackModal({
  title,
  onConfirm,
  onCancel,
  requireFeedback,
}: {
  title: string;
  onConfirm: (feedback: string) => void;
  onCancel: () => void;
  requireFeedback: boolean;
}) {
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl p-5 space-y-4">
        <p className="text-sm font-semibold">{title}</p>
        <textarea
          rows={4}
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          placeholder={requireFeedback ? "Feedback is required..." : "Optional comments..."}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {err && <p className="text-xs text-destructive">{err}</p>}
        <div className="flex gap-2 justify-end">
          <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>
          <PrimaryButton
            onClick={() => {
              if (requireFeedback && !text.trim()) {
                setErr("Please provide feedback before continuing.");
                return;
              }
              onConfirm(text.trim());
            }}
          >
            Confirm
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

// ── Operational Report review card ────────────────────────────────────────────

function OprReviewCard({ report, onAction }: { report: OperationalReport; onAction: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [modal, setModal] = useState<"accept" | "return" | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const handle = async (action: "accept" | "return", feedback: string) => {
    setModal(null);
    setBusy(true);
    setErr("");
    try {
      await saveAction(action === "accept" ? "opr.review.accept" : "opr.review.return", {
        id: report.id,
        feedback,
      });
      onAction();
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {modal && (
        <FeedbackModal
          title={
            modal === "accept"
              ? `Accept report: "${report.title}"?`
              : `Return report: "${report.title}" with feedback`
          }
          requireFeedback={modal === "return"}
          onConfirm={(fb) => handle(modal, fb)}
          onCancel={() => setModal(null)}
        />
      )}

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
          {expanded ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
          )}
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
            {report.status === "submitted" && (
              <div className="flex gap-2 flex-wrap pt-1">
                <PrimaryButton disabled={busy} onClick={() => setModal("accept")}>
                  <CheckCircle2 className="w-4 h-4" />
                  Accept Report
                </PrimaryButton>
                <SecondaryButton disabled={busy} onClick={() => setModal("return")}>
                  <RotateCcw className="w-4 h-4" />
                  Return with Feedback
                </SecondaryButton>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

// ── SoW review card (HR Lead) ─────────────────────────────────────────────────

function SoWReviewCard({ sow, onAction }: { sow: ScopeOfWork; onAction: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [modal, setModal] = useState<"accept" | "return" | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const handle = async (action: "accept" | "return", feedback: string) => {
    setModal(null);
    setBusy(true);
    setErr("");
    try {
      await saveAction(action === "accept" ? "sow.review.accept" : "sow.review.return", {
        id: sow.id,
        feedback,
      });
      onAction();
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {modal && (
        <FeedbackModal
          title={
            modal === "accept"
              ? `Accept Scope of Work: "${sow.title}"?`
              : `Return Scope of Work with feedback`
          }
          requireFeedback={modal === "return"}
          onConfirm={(fb) => handle(modal, fb)}
          onCancel={() => setModal(null)}
        />
      )}

      <div className="border border-border rounded-xl bg-card overflow-hidden">
        <button
          className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-muted/40 transition-colors"
          onClick={() => setExpanded((x) => !x)}
        >
          <ClipboardList className="w-4 h-4 text-muted-foreground shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold truncate">{sow.title}</span>
              <Badge status={sow.status} />
            </div>
            <p className="text-xs text-muted-foreground">
              {sow.reference} · {sow.period_label}
              {sow.author_name ? ` · ${sow.author_name}` : ""}
              {sow.author_dept_name ? ` (${sow.author_dept_name})` : ""}
            </p>
          </div>
          {expanded ? (
            <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-4 h-4 shrink-0 text-muted-foreground" />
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
            {err && <p className="text-sm text-destructive">{err}</p>}
            {sow.status === "submitted" && (
              <div className="flex gap-2 flex-wrap pt-1">
                <PrimaryButton disabled={busy} onClick={() => setModal("accept")}>
                  <CheckCircle2 className="w-4 h-4" />
                  Accept
                </PrimaryButton>
                <SecondaryButton disabled={busy} onClick={() => setModal("return")}>
                  <RotateCcw className="w-4 h-4" />
                  Return with Feedback
                </SecondaryButton>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

// ── Executive Report review card ──────────────────────────────────────────────

function ExrReviewCard({
  report,
  reporters,
  onAction,
}: {
  report: ExecutiveReport;
  reporters: LeadInbox["reporters"];
  onAction: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [modal, setModal] = useState<"accept" | "return" | null>(null);
  const [showActionForm, setShowActionForm] = useState(false);
  const [actionDesc, setActionDesc] = useState("");
  const [actionAssignee, setActionAssignee] = useState(report.author_staff_id);
  const [actionDue, setActionDue] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const handleReview = async (action: "accept" | "return", feedback: string) => {
    setModal(null);
    setBusy(true);
    setErr("");
    try {
      await saveAction(action === "accept" ? "exr.review.accept" : "exr.review.return", {
        id: report.id,
        feedback,
      });
      onAction();
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const handleAssignAction = async () => {
    if (!actionDesc.trim()) {
      setErr("Action description is required.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      await saveAction("action.assign", {
        executive_report_id: report.id,
        assigned_to_staff_id: actionAssignee,
        description: actionDesc.trim(),
        due_at: actionDue || null,
      });
      setShowActionForm(false);
      setActionDesc("");
      setActionDue("");
      onAction();
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {modal && (
        <FeedbackModal
          title={
            modal === "accept"
              ? `Review and accept: "${report.title}"?`
              : `Return report with feedback`
          }
          requireFeedback={modal === "return"}
          onConfirm={(fb) => handleReview(modal, fb)}
          onCancel={() => setModal(null)}
        />
      )}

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
              {report.reference} · {report.department_code} · {report.period_label}
              {report.author_name ? ` · From: ${report.author_name}` : ""}
            </p>
          </div>
          {expanded ? (
            <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-4 h-4 shrink-0 text-muted-foreground" />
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
                  Your Feedback
                </p>
                <p className="text-sm">{report.feedback}</p>
              </div>
            )}
            {err && <p className="text-sm text-destructive">{err}</p>}

            {report.status === "submitted" && (
              <div className="flex gap-2 flex-wrap pt-1">
                <PrimaryButton disabled={busy} onClick={() => setModal("accept")}>
                  <CheckCircle2 className="w-4 h-4" />
                  Review & Accept
                </PrimaryButton>
                <SecondaryButton disabled={busy} onClick={() => setModal("return")}>
                  <RotateCcw className="w-4 h-4" />
                  Request Changes
                </SecondaryButton>
              </div>
            )}

            {(report.status === "reviewed" || report.status === "submitted") && (
              <div>
                {!showActionForm ? (
                  <SecondaryButton onClick={() => setShowActionForm(true)}>
                    <Plus className="w-3.5 h-3.5" />
                    Assign Follow-up Action
                  </SecondaryButton>
                ) : (
                  <div className="p-3 border border-border rounded-lg space-y-3 bg-card">
                    <p className="text-xs font-semibold">New Follow-up Action</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">
                          Assign To
                        </label>
                        <select
                          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                          value={actionAssignee}
                          onChange={(e) => setActionAssignee(e.target.value)}
                        >
                          <option value={report.author_staff_id}>
                            {report.author_name ?? "Report Author"}
                          </option>
                          {reporters.map((r) => (
                            <option key={r.reporter_staff_id} value={r.reporter_staff_id}>
                              {r.full_name} — {r.position}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">
                          Due Date
                        </label>
                        <input
                          type="date"
                          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                          value={actionDue}
                          onChange={(e) => setActionDue(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">
                        Action Description *
                      </label>
                      <textarea
                        rows={3}
                        className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                        value={actionDesc}
                        onChange={(e) => setActionDesc(e.target.value)}
                        placeholder="Describe the required action..."
                      />
                    </div>
                    <div className="flex gap-2 justify-end">
                      <SecondaryButton onClick={() => setShowActionForm(false)}>
                        Cancel
                      </SecondaryButton>
                      <PrimaryButton disabled={busy} onClick={handleAssignAction}>
                        <Send className="w-3.5 h-3.5" />
                        Assign Action
                      </PrimaryButton>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

// ── Executive Report Form (for Department Leads submitting to Exec) ───────────

function ExrForm({
  routes,
  onDone,
  editing,
  sourceReports,
}: {
  routes: ReportingWorkspace["routes"];
  onDone: () => void | Promise<void>;
  editing?: ExecutiveReport | undefined;
  sourceReports?: OperationalReport[];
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
  const [resources, setResources] = useState(editing?.resource_needs ?? "");
  const [selectedSources, setSelectedSources] = useState<string[]>(
    editing?.source_report_ids ?? [],
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (execRoutes.length === 0) {
    return (
      <div className="p-4 border border-border rounded-xl bg-card text-sm text-muted-foreground">
        No executive reporting route configured. Contact the Super Admin.
      </div>
    );
  }

  const handleSave = async (submit: boolean) => {
    setErr("");
    if (!title.trim() || !summary.trim() || !period.trim()) {
      setErr("Title, period, and executive summary are required.");
      return;
    }
    setBusy(true);
    try {
      if (editing && editing.status === "changes_requested") {
        await saveAction("exr.resubmit", {
          id: editing.id,
          title,
          executive_summary: summary,
          key_achievements: achievements,
          challenges,
          resource_needs: resources,
        });
      } else {
        await saveAction(submit ? "exr.submit" : "exr.draft", {
          recipient_staff_id: recipientId,
          department_code: selectedRoute?.department_code ?? "",
          period_label: period,
          title,
          executive_summary: summary,
          key_achievements: achievements,
          challenges,
          resource_needs: resources,
          source_report_ids: selectedSources,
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
      <p className="text-sm font-semibold">
        {editing ? "Revise Executive Report" : "New Executive Report"}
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
            {execRoutes.map((r) => (
              <option key={r.recipient_staff_id} value={r.recipient_staff_id}>
                {r.recipient_name} — {r.recipient_position}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1 sm:col-span-2">
          <label className="text-xs font-medium text-muted-foreground">Period *</label>
          <input
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            placeholder="e.g. November 2026"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Report Title *</label>
        <input
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. VLC Departmental Report — November 2026"
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Executive Summary *</label>
        <textarea
          rows={4}
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Consolidated departmental overview for the Executive Lead..."
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Key Achievements", val: achievements, set: setAchievements },
          { label: "Challenges", val: challenges, set: setChallenges },
          { label: "Resource Needs", val: resources, set: setResources },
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

      {sourceReports && sourceReports.length > 0 && (
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">
            Source Operational Reports (optional — link reports this consolidates)
          </label>
          <div className="space-y-1 max-h-48 overflow-y-auto border border-input rounded-lg p-2">
            {sourceReports
              .filter((r) => r.status === "reviewed")
              .map((r) => (
                <label
                  key={r.id}
                  className="flex items-center gap-2 cursor-pointer p-1.5 rounded hover:bg-muted/40"
                >
                  <input
                    type="checkbox"
                    checked={selectedSources.includes(r.id)}
                    onChange={(e) =>
                      setSelectedSources((prev) =>
                        e.target.checked ? [...prev, r.id] : prev.filter((id) => id !== r.id),
                      )
                    }
                  />
                  <span className="text-sm">{r.title}</span>
                  <span className="text-xs text-muted-foreground ml-auto">{r.reference}</span>
                </label>
              ))}
          </div>
        </div>
      )}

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

// ── Main LeadInbox component ──────────────────────────────────────────────────

interface LeadInboxProps {
  category: ReportingCategory;
  /** Pass the reporter's own workspace so VLC Lead can compose an Exec report from their OPRs */
  reportingWorkspace?: ReportingWorkspace | null;
}

export function LeadInboxView({ category, reportingWorkspace }: LeadInboxProps) {
  const [data, setData] = useState<LeadInbox | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("pending");
  const [showExrForm, setShowExrForm] = useState(false);
  const [reviseExr, setReviseExr] = useState<ExecutiveReport | undefined>();

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      setData(await loadInbox(category));
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    void load();
  }, [load]);

  const done = async () => {
    setShowExrForm(false);
    setReviseExr(undefined);
    await load();
  };

  const categoryLabel = CATEGORY_LABELS[category];

  // Tabs differ by category
  const tabs = [
    { id: "pending", label: "Pending Review" },
    ...(category === "hr" ? [{ id: "sow", label: "Scope of Work" }] : []),
    ...(category !== "hr" ? [{ id: "reports", label: "All Reports" }] : []),
    ...(category === "executive"
      ? [
          { id: "actions", label: "Follow-up Actions" },
          { id: "submit", label: "Submit Report" },
        ]
      : []),
    ...(category === "operational" ? [{ id: "submit", label: "Submit to Executive" }] : []),
    { id: "reporters", label: "Reporters" },
  ];

  const pendingOpr = data?.operationalReports.filter((r) => r.status === "submitted") ?? [];
  const pendingSow = data?.scopeOfWork.filter((s) => s.status === "submitted") ?? [];
  const pendingExr = data?.executiveReports.filter((r) => r.status === "submitted") ?? [];
  const pendingCount = pendingOpr.length + pendingSow.length + pendingExr.length;

  const allReportedExrFromMe = reportingWorkspace?.operationalReports ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${categoryLabel} Inbox`}
        description={
          category === "operational"
            ? "Review operational reports from your functional leads"
            : category === "hr"
              ? "Review scope of work, attendance, and HR submissions from authorized staff"
              : "Review departmental reports and assign executive follow-up actions"
        }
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
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-border text-sm">
            <Clock className="w-4 h-4 text-blue-600" />
            <span className="font-semibold">{pendingCount}</span>
            <span className="text-muted-foreground">Pending review</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-border text-sm">
            <Users className="w-4 h-4 text-muted-foreground" />
            <span className="font-semibold">{data.reporters.length}</span>
            <span className="text-muted-foreground">Reporters</span>
          </div>
          {category === "executive" && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-border text-sm">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span className="font-semibold">
                {data.executiveActions.filter((a) => a.status === "pending").length}
              </span>
              <span className="text-muted-foreground">Open actions</span>
            </div>
          )}
        </div>
      )}

      <SubTabs
        tabs={tabs.map((t) => ({
          ...t,
          badge: t.id === "pending" && pendingCount ? pendingCount : undefined,
        }))}
        active={tab}
        onChange={setTab}
      />

      {/* PENDING REVIEW */}
      {tab === "pending" && (
        <div className="space-y-3">
          {category === "operational" && pendingOpr.length > 0 && (
            <>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Operational Reports
              </p>
              {pendingOpr.map((r) => (
                <OprReviewCard key={r.id} report={r} onAction={load} />
              ))}
            </>
          )}
          {category === "hr" && pendingSow.length > 0 && (
            <>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Scope of Work Submissions
              </p>
              {pendingSow.map((s) => (
                <SoWReviewCard key={s.id} sow={s} onAction={load} />
              ))}
            </>
          )}
          {category === "executive" && pendingExr.length > 0 && (
            <>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Departmental Reports
              </p>
              {pendingExr.map((r) => (
                <ExrReviewCard
                  key={r.id}
                  report={r}
                  reporters={data?.reporters ?? []}
                  onAction={load}
                />
              ))}
            </>
          )}
          {pendingCount === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">
              No submissions awaiting your review.
            </p>
          )}
        </div>
      )}

      {/* SoW (HR) */}
      {tab === "sow" && category === "hr" && (
        <div className="space-y-3">
          {data?.scopeOfWork.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No Scope of Work submissions received yet.
            </p>
          ) : (
            (data?.scopeOfWork ?? []).map((s) => (
              <SoWReviewCard key={s.id} sow={s} onAction={load} />
            ))
          )}
        </div>
      )}

      {/* ALL REPORTS */}
      {tab === "reports" && category !== "hr" && (
        <div className="space-y-3">
          {category === "operational" &&
            (data?.operationalReports ?? []).map((r) => (
              <OprReviewCard key={r.id} report={r} onAction={load} />
            ))}
          {category === "executive" &&
            (data?.executiveReports ?? []).map((r) => (
              <ExrReviewCard
                key={r.id}
                report={r}
                reporters={data?.reporters ?? []}
                onAction={load}
              />
            ))}
          {((category === "operational" && (data?.operationalReports ?? []).length === 0) ||
            (category === "executive" && (data?.executiveReports ?? []).length === 0)) && (
            <p className="text-sm text-muted-foreground text-center py-8">
              No reports received yet.
            </p>
          )}
        </div>
      )}

      {/* FOLLOW-UP ACTIONS (Executive) */}
      {tab === "actions" && category === "executive" && (
        <div className="space-y-3">
          {(data?.executiveActions ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No follow-up actions assigned yet.
            </p>
          ) : (
            (data?.executiveActions ?? []).map((a) => (
              <div key={a.id} className="p-4 border border-border rounded-xl bg-card space-y-2">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div>
                    <p className="text-sm font-semibold">{a.description}</p>
                    <p className="text-xs text-muted-foreground">
                      Assigned to: {a.assignee_name}
                      {a.report_title ? ` · ${a.report_title}` : ""}
                    </p>
                  </div>
                  <span
                    className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_COLORS[a.status] ?? "bg-muted text-muted-foreground"}`}
                  >
                    {statusLabel(a.status)}
                  </span>
                </div>
                {a.due_at && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Due {new Date(a.due_at).toLocaleDateString()}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* SUBMIT (Exec Report from VLC Lead / Dept Lead) */}
      {tab === "submit" && (
        <div className="space-y-3">
          {!showExrForm && !reviseExr && (
            <div className="flex justify-end">
              <PrimaryButton onClick={() => setShowExrForm(true)}>
                <Plus className="w-4 h-4" />
                New Executive Report
              </PrimaryButton>
            </div>
          )}
          {(showExrForm || reviseExr) && reportingWorkspace && (
            <ExrForm
              routes={reportingWorkspace.routes}
              onDone={done}
              editing={reviseExr}
              sourceReports={allReportedExrFromMe}
            />
          )}
          {!reportingWorkspace && (showExrForm || reviseExr) && (
            <p className="text-sm text-muted-foreground">Loading workspace data...</p>
          )}
          {reportingWorkspace &&
            reportingWorkspace.executiveReports.map((r) => (
              <div key={r.id} className="border border-border rounded-xl bg-card overflow-hidden">
                <div className="px-4 py-3 flex items-center gap-3">
                  <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold truncate">{r.title}</span>
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_COLORS[r.status] ?? ""}`}
                      >
                        {statusLabel(r.status)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {r.reference} · {r.period_label}
                      {r.recipient_name ? ` → ${r.recipient_name}` : ""}
                    </p>
                  </div>
                  {r.status === "changes_requested" && (
                    <SecondaryButton
                      onClick={() => {
                        setReviseExr(r);
                        setShowExrForm(false);
                      }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Revise
                    </SecondaryButton>
                  )}
                </div>
              </div>
            ))}
        </div>
      )}

      {/* REPORTERS */}
      {tab === "reporters" && (
        <div className="space-y-2">
          {(data?.reporters ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No reporters configured for this channel yet. Contact the Super Admin.
            </p>
          ) : (
            (data?.reporters ?? []).map((r) => (
              <div
                key={r.reporter_staff_id}
                className="flex items-center gap-3 p-3 border border-border rounded-xl bg-card"
              >
                <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center font-bold text-primary text-xs shrink-0">
                  {r.full_name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium">{r.full_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.position} · {r.department_name}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Executive Assistant — Application 2: Incoming Reports.
 * Departmental reports addressed to the EA (executive reports, recipient = me).
 * The EA opens the original report, requests clarification, marks it reviewed,
 * messages the submitting Lead, or forwards it to the Executive Director.
 *
 * Reuses the shared reporting RPC — one authoritative record, no duplicates.
 *   exr.review.return  → request clarification (changes_requested + feedback)
 *   exr.review.accept  → mark reviewed (EA administrative completeness check)
 *   exr.create         → forward/consolidate to the ED (new briefing, source linked)
 */
import { useState } from "react";
import {
  Inbox,
  ArrowLeft,
  Send,
  RotateCcw,
  CheckCircle2,
  MessageSquare,
  FileText,
} from "lucide-react";
import {
  PageHeader,
  SectionCard,
  PrimaryButton,
  SecondaryButton,
  EmptyState,
} from "../ui-primitives";
import {
  type EaWorkspaceData,
  type ExecutiveReport,
  saveReportingAction,
  sendEaMessage,
  fmtDate,
  inputCls,
  labelCls,
} from "./EaShared";
import { StatusPill, DetailRow, AttachmentList } from "./EaParts";

type Action = null | "clarify" | "reviewed" | "message" | "forward";

export function EaIncomingReports({
  data,
  onRefresh,
}: {
  data: EaWorkspaceData;
  onRefresh: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [action, setAction] = useState<Action>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const report = data.incomingReports.find((r) => r.id === selectedId) ?? null;

  const reset = () => {
    setAction(null);
    setText("");
    setErr("");
  };

  const run = async (fn: () => Promise<void>) => {
    setErr("");
    setBusy(true);
    try {
      await fn();
      setMsg("Done.");
      reset();
      onRefresh();
    } catch (e) {
      setErr((e as { message?: string })?.message ?? "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  if (report) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setSelectedId(null)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to reports
        </button>

        <SectionCard title={report.title} icon={FileText}>
          <div className="space-y-1">
            <DetailRow label="Reference" value={report.reference} />
            <DetailRow
              label="Submitted by"
              value={`${report.author_name ?? "—"}${report.author_position ? ` · ${report.author_position}` : ""}`}
            />
            <DetailRow
              label="Department"
              value={report.author_dept_name ?? report.department_code}
            />
            <DetailRow label="Reporting period" value={report.period_label} />
            <DetailRow label="Submitted" value={fmtDate(report.created_at)} />
            <DetailRow label="Status" value={<StatusPill status={report.status} />} />
          </div>
        </SectionCard>

        <SectionCard title="Report content">
          <div className="space-y-3 text-sm">
            <div>
              <p className={labelCls}>Summary</p>
              <p className="whitespace-pre-wrap text-foreground">{report.executive_summary}</p>
            </div>
            {report.key_achievements && (
              <div>
                <p className={labelCls}>Key achievements</p>
                <p className="whitespace-pre-wrap text-foreground">{report.key_achievements}</p>
              </div>
            )}
            {report.challenges && (
              <div>
                <p className={labelCls}>Challenges</p>
                <p className="whitespace-pre-wrap text-foreground">{report.challenges}</p>
              </div>
            )}
            {report.feedback && (
              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className={labelCls}>Your feedback</p>
                <p className="whitespace-pre-wrap text-foreground">{report.feedback}</p>
              </div>
            )}
            <div>
              <p className={labelCls}>Attachments</p>
              <AttachmentList attachments={report.source_report_ids} />
              <p className="text-[11px] text-muted-foreground mt-1">
                Report attachments are listed by the submitting Lead.
              </p>
            </div>
          </div>
        </SectionCard>

        {msg && (
          <div className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 px-4 py-2.5 text-sm">
            {msg}
          </div>
        )}
        {err && (
          <div className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200 px-4 py-2.5 text-sm">
            {err}
          </div>
        )}

        {action && (
          <SectionCard title={actionLabel(action)} icon={Send}>
            <textarea
              rows={4}
              className={`${inputCls} resize-none`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={actionPlaceholder(action)}
            />
            <div className="flex gap-2 justify-end pt-3">
              <SecondaryButton onClick={reset} disabled={busy}>
                Cancel
              </SecondaryButton>
              <PrimaryButton
                onClick={() => run(() => doAction(action, report, text, data, setMsg))}
                disabled={
                  busy ||
                  (action !== "reviewed" && !text.trim()) ||
                  (action === "forward" && !data.edRecipient)
                }
              >
                <Send className="w-4 h-4" /> {actionVerb(action)}
              </PrimaryButton>
            </div>
            {action === "forward" && !data.edRecipient && (
              <p className="text-xs text-amber-700 dark:text-amber-300 pt-2">
                No Executive Director reporting route is configured. Forwarding is unavailable.
              </p>
            )}
          </SectionCard>
        )}

        {!action && (
          <div className="flex flex-wrap gap-2">
            <SecondaryButton
              onClick={() => {
                setAction("clarify");
                setText("");
              }}
            >
              <RotateCcw className="w-4 h-4" /> Request Clarification
            </SecondaryButton>
            <SecondaryButton
              onClick={() => {
                setAction("reviewed");
                setText("");
              }}
            >
              <CheckCircle2 className="w-4 h-4" /> Mark Reviewed
            </SecondaryButton>
            <SecondaryButton
              onClick={() => {
                setAction("message");
                setText("");
              }}
            >
              <MessageSquare className="w-4 h-4" /> Message Author
            </SecondaryButton>
            <PrimaryButton
              onClick={() => {
                setAction("forward");
                setText(
                  `Forwarding report ${report.reference} for the Executive Director's review.`,
                );
              }}
            >
              <Send className="w-4 h-4" /> Forward to ED
            </PrimaryButton>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Incoming Reports"
        description="Departmental reports addressed to you."
        icon={Inbox}
      />
      {data.incomingReports.length === 0 ? (
        <SectionCard>
          <EmptyState
            message="No incoming reports"
            hint="Reports from configured Leads appear here."
          />
        </SectionCard>
      ) : (
        <div className="space-y-2.5">
          {data.incomingReports.map((r: ExecutiveReport) => (
            <button
              key={r.id}
              onClick={() => {
                setSelectedId(r.id);
                reset();
                setMsg("");
              }}
              className="w-full text-left border border-border rounded-xl bg-card px-4 py-3 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center gap-3 flex-wrap">
                <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold truncate">{r.title}</span>
                    <StatusPill status={r.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {r.reference} · {r.author_name ?? "—"} ·{" "}
                    {r.author_dept_name ?? r.department_code} · {fmtDate(r.created_at)}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function actionLabel(a: Action): string {
  return a === "clarify"
    ? "Request Clarification"
    : a === "reviewed"
      ? "Mark Reviewed"
      : a === "message"
        ? "Message Author"
        : "Forward to Executive Director";
}
function actionPlaceholder(a: Action): string {
  return a === "clarify"
    ? "Describe what needs clarification…"
    : a === "message"
      ? "Write a message to the submitting Lead…"
      : a === "forward"
        ? "Note for the Executive Director (optional)…"
        : "Optional review note…";
}
function actionVerb(a: Action): string {
  return a === "clarify"
    ? "Send"
    : a === "reviewed"
      ? "Mark Reviewed"
      : a === "message"
        ? "Send"
        : "Forward";
}

async function doAction(
  action: Action,
  report: ExecutiveReport,
  text: string,
  data: EaWorkspaceData,
  setMsg: (s: string) => void,
): Promise<void> {
  if (action === "clarify") {
    await saveReportingAction("exr.review.return", { id: report.id, feedback: text.trim() });
    setMsg(`Clarification requested on "${report.title}".`);
  } else if (action === "reviewed") {
    await saveReportingAction("exr.review.accept", { id: report.id, feedback: text.trim() });
    setMsg(`"${report.title}" marked reviewed.`);
  } else if (action === "message") {
    await sendEaMessage(data.selfStaffId, report.author_staff_id, text.trim());
    setMsg(`Message sent to ${report.author_name ?? "the Lead"}.`);
  } else if (action === "forward") {
    await saveReportingAction("exr.create", {
      title: `Forwarded: ${report.title}`,
      executive_summary: report.executive_summary,
      period_label: report.period_label,
      key_achievements: text.trim(),
      source_report_ids: [report.id],
      attachments: [],
    });
    setMsg(`"${report.title}" forwarded to the Executive Director.`);
  }
}

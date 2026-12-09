/**
 * Executive Assistant — Application 3: Meeting Minutes.
 * Meeting minutes / operational reports addressed to the EA (recipient = me).
 * The EA opens the minutes, requests corrections, marks reviewed, messages the
 * submitter, or forwards to the Executive Director.
 *
 * Reuses the shared reporting RPC:
 *   opr.review.return  → request corrections (changes_requested + feedback)
 *   opr.review.accept  → mark reviewed (administrative completeness check)
 *   exr.create         → forward to the ED (new briefing, source linked)
 */
import { useState } from "react";
import {
  CalendarDays,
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
  type OperationalReport,
  saveReportingAction,
  sendEaMessage,
  fmtDate,
  inputCls,
  labelCls,
} from "./EaShared";
import { StatusPill, DetailRow, AttachmentList } from "./EaParts";

type Action = null | "correct" | "reviewed" | "message" | "forward";

export function EaMeetingMinutes({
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

  const minutes = data.meetingMinutes.find((m) => m.id === selectedId) ?? null;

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

  if (minutes) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setSelectedId(null)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to minutes
        </button>

        <SectionCard title={minutes.title} icon={FileText}>
          <div className="space-y-1">
            <DetailRow label="Reference" value={minutes.reference} />
            <DetailRow
              label="Submitted by"
              value={`${minutes.author_name ?? "—"}${minutes.author_position ? ` · ${minutes.author_position}` : ""}`}
            />
            <DetailRow
              label="Department"
              value={minutes.author_dept_name ?? minutes.department_code}
            />
            <DetailRow label="Category" value={minutes.report_category} />
            <DetailRow label="Meeting date" value={minutes.period_label} />
            <DetailRow label="Received" value={fmtDate(minutes.created_at)} />
            <DetailRow label="Status" value={<StatusPill status={minutes.status} />} />
          </div>
        </SectionCard>

        <SectionCard title="Minutes content">
          <div className="space-y-3 text-sm">
            <div>
              <p className={labelCls}>Summary</p>
              <p className="whitespace-pre-wrap text-foreground">{minutes.summary}</p>
            </div>
            {minutes.achievements && (
              <div>
                <p className={labelCls}>Key points</p>
                <p className="whitespace-pre-wrap text-foreground">{minutes.achievements}</p>
              </div>
            )}
            {minutes.next_steps && (
              <div>
                <p className={labelCls}>Next steps</p>
                <p className="whitespace-pre-wrap text-foreground">{minutes.next_steps}</p>
              </div>
            )}
            {minutes.feedback && (
              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className={labelCls}>Your feedback</p>
                <p className="whitespace-pre-wrap text-foreground">{minutes.feedback}</p>
              </div>
            )}
            <div>
              <p className={labelCls}>Attachments</p>
              <AttachmentList attachments={(minutes as any).attachments} />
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
                onClick={() => run(() => doAction(action, minutes, text, data, setMsg))}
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
                setAction("correct");
                setText("");
              }}
            >
              <RotateCcw className="w-4 h-4" /> Request Corrections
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
              <MessageSquare className="w-4 h-4" /> Message Submitter
            </SecondaryButton>
            <PrimaryButton
              onClick={() => {
                setAction("forward");
                setText(
                  `Forwarding meeting minutes ${minutes.reference} for the Executive Director.`,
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
        title="Meeting Minutes"
        description="Meeting minutes and operational submissions addressed to you."
        icon={CalendarDays}
      />
      {data.meetingMinutes.length === 0 ? (
        <SectionCard>
          <EmptyState
            message="No meeting minutes"
            hint="Minutes from authorized senders appear here."
          />
        </SectionCard>
      ) : (
        <div className="space-y-2.5">
          {data.meetingMinutes.map((m: OperationalReport) => (
            <button
              key={m.id}
              onClick={() => {
                setSelectedId(m.id);
                reset();
                setMsg("");
              }}
              className="w-full text-left border border-border rounded-xl bg-card px-4 py-3 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center gap-3 flex-wrap">
                <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold truncate">{m.title}</span>
                    <StatusPill status={m.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {m.reference} · {m.author_name ?? "—"} · {m.report_category} ·{" "}
                    {fmtDate(m.created_at)}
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
  return a === "correct"
    ? "Request Corrections"
    : a === "reviewed"
      ? "Mark Reviewed"
      : a === "message"
        ? "Message Submitter"
        : "Forward to Executive Director";
}
function actionPlaceholder(a: Action): string {
  return a === "correct"
    ? "Describe the corrections needed…"
    : a === "message"
      ? "Write a message to the submitter…"
      : a === "forward"
        ? "Note for the Executive Director (optional)…"
        : "Optional review note…";
}
function actionVerb(a: Action): string {
  return a === "correct"
    ? "Send"
    : a === "reviewed"
      ? "Mark Reviewed"
      : a === "message"
        ? "Send"
        : "Forward";
}

async function doAction(
  action: Action,
  m: OperationalReport,
  text: string,
  data: EaWorkspaceData,
  setMsg: (s: string) => void,
): Promise<void> {
  if (action === "correct") {
    await saveReportingAction("opr.review.return", { id: m.id, feedback: text.trim() });
    setMsg(`Corrections requested on "${m.title}".`);
  } else if (action === "reviewed") {
    await saveReportingAction("opr.review.accept", { id: m.id, feedback: text.trim() });
    setMsg(`"${m.title}" marked reviewed.`);
  } else if (action === "message") {
    await sendEaMessage(data.selfStaffId, m.author_staff_id, text.trim());
    setMsg(`Message sent to ${m.author_name ?? "the submitter"}.`);
  } else if (action === "forward") {
    await saveReportingAction("exr.create", {
      title: `Forwarded minutes: ${m.title}`,
      executive_summary: m.summary,
      period_label: m.period_label,
      key_achievements: text.trim(),
      source_report_ids: [m.id],
      attachments: [],
    });
    setMsg(`"${m.title}" forwarded to the Executive Director.`);
  }
}

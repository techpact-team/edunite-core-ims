/**
 * MealDataCollection — Application 1.
 *
 * The MEAL Lead receives operational reports submitted by Departmental Leads
 * (routed to the MEAL category via emis_lead_inbox). Here the MEAL Lead can:
 *  - Open a submitted report and read the full response
 *  - View supporting attachments
 *  - Request clarification (sends a message to the submitting Lead)
 *  - Return a report with feedback for correction
 *  - Mark a report received / reviewed (accept)
 *
 * All submissions remain linked to the original request and submitting Lead —
 * no duplicate departmental records are created. The MEAL Lead never silently
 * edits another department's source data; review comments are added on top.
 */
import { useState, useMemo } from "react";
import {
  Inbox,
  FileText,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  RotateCcw,
  MessageCircle,
  Paperclip,
  Clock,
} from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { dispatchWorkflowNotificationFn } from "@/lib/staff-submission-notifications.functions";
import type { MealWorkspaceData } from "./MealLeadShared";
import { fmtDate, fmtDateTime, inputCls, convId, saveReportingAction } from "./MealLeadShared";
import {
  SectionCard,
  PrimaryButton,
  SecondaryButton,
  EmptyState,
  StatusBadge,
} from "../ui-primitives";
import {
  STATUS_COLORS,
  statusLabel,
  type OperationalReport,
} from "../../types/reporting-framework";

function FieldRow({ label, value }: { label: string; value?: string | null }) {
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

function ReviewModal({
  title,
  requireFeedback,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  requireFeedback: boolean;
  confirmLabel: string;
  onConfirm: (feedback: string) => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl p-5 space-y-4">
        <p className="text-sm font-semibold">{title}</p>
        <textarea
          rows={4}
          className={`${inputCls} resize-none`}
          placeholder={requireFeedback ? "Feedback is required…" : "Optional comments…"}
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
            {confirmLabel}
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

function DataReviewCard({
  report,
  selfStaffId,
  onAction,
}: {
  report: OperationalReport;
  selfStaffId: string | null;
  onAction: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [modal, setModal] = useState<"accept" | "return" | "clarify" | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const dispatch = useServerFn(dispatchWorkflowNotificationFn);

  const docs = Array.isArray((report as any).attachments)
    ? ((report as any).attachments as any[])
    : [];

  const run = async (kind: "accept" | "return" | "clarify", feedback: string) => {
    setModal(null);
    setBusy(true);
    setErr("");
    try {
      if (kind === "accept") {
        await saveReportingAction("opr.review.accept", { id: report.id, feedback });
      } else if (kind === "return") {
        await saveReportingAction("opr.review.return", { id: report.id, feedback });
      } else if (kind === "clarify") {
        // Return for clarification AND open a direct message to the submitting Lead
        await saveReportingAction("opr.review.return", {
          id: report.id,
          feedback: feedback || "Clarification requested by MEAL.",
        });
        if (selfStaffId && report.author_staff_id) {
          const cid = convId(selfStaffId, report.author_staff_id);
          const { supabase } = await import("@/integrations/supabase/client");
          await (supabase as any).from("emis_messages").insert({
            conversation_id: cid,
            sender_staff_id: selfStaffId,
            recipient_staff_id: report.author_staff_id,
            body: `Clarification requested for "${report.title}" (${report.reference}): ${feedback}`.slice(
              0,
              2000,
            ),
          });
        }
      }

      // Notify the submitting Lead
      if (report.author_staff_id) {
        void dispatch({
          data: {
            recipients: [report.author_staff_id],
            type: "report_review_update",
            message:
              kind === "accept"
                ? `Your report ${report.reference} ("${report.title.slice(0, 100)}") was accepted by MEAL.`
                : kind === "return"
                  ? `Your report ${report.reference} was returned by MEAL for correction.`
                  : `MEAL requested clarification on your report ${report.reference}.`,
          },
        }).catch(() => {});
      }
      onAction();
    } catch (e) {
      setErr((e as { message?: string })?.message ?? "Could not update the report.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {modal && (
        <ReviewModal
          title={
            modal === "accept"
              ? `Mark reviewed: "${report.title}"?`
              : modal === "return"
                ? `Return report: "${report.title}" with feedback`
                : `Request clarification on: "${report.title}"`
          }
          requireFeedback={modal === "clarify"}
          confirmLabel={
            modal === "accept" ? "Mark Reviewed" : modal === "return" ? "Return" : "Request"
          }
          onConfirm={(fb) => run(modal, fb)}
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
              <span
                className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  STATUS_COLORS[report.status] ?? "bg-muted text-muted-foreground"
                }`}
              >
                {statusLabel(report.status)}
              </span>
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
                  Submitted by: <strong>{report.author_name}</strong>
                  {report.author_position ? ` (${report.author_position})` : ""}
                  {report.author_dept_name ? ` · ${report.author_dept_name}` : ""}
                </p>
              )}
              <FieldRow label="Summary" value={report.summary} />
              <FieldRow label="Achievements" value={report.achievements} />
              <FieldRow label="Challenges" value={report.challenges} />
              <FieldRow label="Next Steps" value={report.next_steps} />
              <FieldRow label="Feedback" value={report.feedback} />
            </div>

            {docs.length > 0 && (
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Attachments
                </p>
                <ul className="text-sm space-y-1">
                  {docs.map((d, i) => (
                    <li key={i} className="flex items-center gap-2 text-foreground">
                      <Paperclip className="w-3.5 h-3.5 text-primary" />
                      <span className="truncate">
                        {d.name ?? d.storagePath ?? `attachment ${i + 1}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {err && <p className="text-sm text-destructive">{err}</p>}

            {report.status === "submitted" && (
              <div className="flex gap-2 flex-wrap pt-1">
                <PrimaryButton disabled={busy} onClick={() => setModal("accept")}>
                  <CheckCircle2 className="w-4 h-4" /> Mark Reviewed
                </PrimaryButton>
                <SecondaryButton disabled={busy} onClick={() => setModal("clarify")}>
                  <MessageCircle className="w-4 h-4" /> Request Clarification
                </SecondaryButton>
                <SecondaryButton disabled={busy} onClick={() => setModal("return")}>
                  <RotateCcw className="w-4 h-4" /> Return with Feedback
                </SecondaryButton>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

export function MealDataCollection({
  data,
  onRefresh,
  refreshing,
}: {
  data: MealWorkspaceData;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const reports = data.inbox?.operationalReports ?? [];
  const [filter, setFilter] = useState<"pending" | "all">("pending");

  const shown = useMemo(() => {
    if (filter === "pending") return reports.filter((r) => r.status === "submitted");
    return reports;
  }, [reports, filter]);

  const pendingCount = reports.filter((r) => r.status === "submitted").length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-[22px] sm:text-[28px] font-bold text-foreground tracking-tight">
            Data Collection
          </h1>
          <p className="text-[14px] text-muted-foreground mt-1">
            Operational reports and information submitted by Departmental Leads
          </p>
        </div>
        <SecondaryButton onClick={onRefresh} disabled={refreshing}>
          <span className={refreshing ? "animate-spin" : ""}>↻</span> Refresh
        </SecondaryButton>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilter("pending")}
          className={`px-3 py-1.5 rounded-lg text-sm font-semibold border ${
            filter === "pending"
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-card text-muted-foreground border-border hover:bg-muted"
          }`}
        >
          Awaiting Review ({pendingCount})
        </button>
        <button
          onClick={() => setFilter("all")}
          className={`px-3 py-1.5 rounded-lg text-sm font-semibold border ${
            filter === "all"
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-card text-muted-foreground border-border hover:bg-muted"
          }`}
        >
          All Submissions ({reports.length})
        </button>
      </div>

      {shown.length === 0 ? (
        <SectionCard title="Data Collection Inbox" icon={Inbox}>
          <EmptyState
            message={
              filter === "pending"
                ? "No submissions awaiting review"
                : "No submissions received yet"
            }
            hint="Operational reports from Departmental Leads appear here for your review."
          />
        </SectionCard>
      ) : (
        <div className="space-y-3">
          {shown.map((r) => (
            <DataReviewCard
              key={r.id}
              report={r}
              selfStaffId={data.selfStaffId}
              onAction={onRefresh}
            />
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-muted-foreground px-1">
        <Clock className="w-3.5 h-3.5" />
        Submissions remain linked to the submitting Lead — MEAL adds review comments without
        changing another department's source records.
      </div>
    </div>
  );
}

import { useState } from "react";
import {
  FileText,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import { PrimaryButton, SecondaryButton } from "../ui-primitives";
import type { OperationalReport } from "../../types/reporting-framework";
import {
  Badge,
  FieldRow,
  errorMsg,
  saveAction,
  FeedbackModal,
} from "./MealLeadHelpers";

export function OprReviewCard({
  report,
  onAction,
}: {
  report: OperationalReport;
  onAction: () => void;
}) {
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
          title={modal === "accept" ? "Accept MEAL report" : "Return MEAL report"}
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
              {report.feedback && <FieldRow label="Your Feedback" value={report.feedback} />}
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

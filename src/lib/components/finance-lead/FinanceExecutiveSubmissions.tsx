/**
 * FinanceExecutiveSubmissions — reviewed requisitions the CFO has forwarded
 * to the Executive Director, plus the ED's decision feedback.
 *
 * CFO review is NOT executive approval. The ED records the authorized
 * decision (approve / reject / return) and may request an invoice. The
 * decision and feedback return to the CFO here.
 */
import { useState, useMemo } from "react";
import { SectionCard, SecondaryButton, EmptyState, StatusBadge } from "../ui-primitives";
import {
  Send,
  RefreshCw,
  X,
  ArrowRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Receipt,
} from "lucide-react";
import type { FinanceWorkspaceData, FinanceRequisition } from "./FinanceShared";
import type { FinanceViewId } from "../finance-apps";
import { fmtDate, fmtDateTime } from "./FinanceShared";

export function FinanceExecutiveSubmissions({
  data,
  onNavigate,
  onRefresh,
  refreshing,
}: {
  data: FinanceWorkspaceData;
  onNavigate: (v: FinanceViewId) => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [openReq, setOpenReq] = useState<FinanceRequisition | null>(null);

  const forwarded = useMemo(
    () =>
      data.requisitions.filter(
        (r) =>
          r.status === "Forwarded to Executive Director" ||
          r.status === "Approved by Executive Director" ||
          r.status === "Rejected by Executive Director" ||
          r.status === "Returned by Executive Director" ||
          r.status === "Invoice Requested",
      ),
    [data.requisitions],
  );

  const awaitingDecision = forwarded.filter((r) => r.status === "Forwarded to Executive Director");
  const decided = forwarded.filter((r) => r.ed_decision);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-[22px] sm:text-[28px] font-bold text-foreground tracking-tight">
            Executive Submissions
          </h1>
          <p className="text-[14px] text-muted-foreground mt-1">
            Reviewed requisitions forwarded to the Executive Director and their decisions
          </p>
        </div>
        <SecondaryButton onClick={onRefresh} disabled={refreshing}>
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
        </SecondaryButton>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-[13px] font-medium text-muted-foreground uppercase">
            Awaiting ED Decision
          </p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{awaitingDecision.length}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-[13px] font-medium text-muted-foreground uppercase">
            ED Decisions Received
          </p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{decided.length}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-[13px] font-medium text-muted-foreground uppercase">
            Invoice Requests
          </p>
          <p className="text-2xl font-bold text-primary mt-1">
            {forwarded.filter((r) => r.status === "Invoice Requested").length}
          </p>
        </div>
      </div>

      {forwarded.length === 0 ? (
        <SectionCard title="Forwarded Requisitions" icon={Send}>
          <EmptyState
            message="No requisitions forwarded yet"
            hint="Reviewed requisitions you forward to the Executive Director appear here, along with the ED's decision."
          />
        </SectionCard>
      ) : (
        <SectionCard
          title="Forwarded Requisitions"
          icon={Send}
          description={`${forwarded.length} requisition(s)`}
        >
          <div className="space-y-2.5">
            {forwarded.map((r) => (
              <button
                key={r.id}
                onClick={() => setOpenReq(r)}
                className="w-full text-left rounded-lg border border-border/70 p-3 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{r.title}</p>
                    <p className="text-xs text-muted-foreground font-mono">{r.reference}</p>
                  </div>
                  <StatusBadge status={r.status} className="text-[11px] !px-2 !py-0.5" />
                </div>
                <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground flex-wrap">
                  <span>From: {r.originating_department_name}</span>
                  <span>Forwarded: {fmtDate(r.forwarded_to_ed_at)}</span>
                  {r.ed_decision && (
                    <span className="text-foreground font-semibold">ED: {r.ed_decision}</span>
                  )}
                </div>
                {r.status === "Invoice Requested" && (
                  <div className="mt-2 pt-2 border-t border-border/60 text-xs text-primary font-semibold flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5" /> Invoice requested by the ED — submit it
                    under <span className="underline">Invoices</span>.
                  </div>
                )}
              </button>
            ))}
          </div>
        </SectionCard>
      )}

      {openReq && (
        <ExecDetail req={openReq} onClose={() => setOpenReq(null)} onNavigate={onNavigate} />
      )}
    </div>
  );
}

function ExecDetail({
  req,
  onClose,
  onNavigate,
}: {
  req: FinanceRequisition;
  onClose: () => void;
  onNavigate: (v: FinanceViewId) => void;
}) {
  const comments = Array.isArray(req.comments) ? req.comments : [];
  const decisionTone =
    req.ed_decision === "Approved"
      ? "text-emerald-600"
      : req.ed_decision === "Rejected"
        ? "text-rose-600"
        : req.ed_decision === "Returned"
          ? "text-amber-600"
          : "text-muted-foreground";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl bg-card border border-border rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="min-w-0">
            <h3 className="font-bold text-foreground truncate">{req.title}</h3>
            <p className="text-xs text-muted-foreground font-mono">{req.reference}</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                From Department
              </p>
              <p className="text-foreground mt-0.5">{req.originating_department_name}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                Submitted By
              </p>
              <p className="text-foreground mt-0.5">{req.created_by_name ?? "—"}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">Forwarded</p>
              <p className="text-foreground mt-0.5">{fmtDateTime(req.forwarded_to_ed_at)}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                ED Decision
              </p>
              <p className={`mt-0.5 font-semibold ${decisionTone}`}>
                {req.ed_decision ?? "Pending"}
              </p>
            </div>
          </div>

          {req.cfo_comments && (
            <div className="rounded-lg bg-muted/40 p-3">
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                CFO Review Comments
              </p>
              <p className="text-sm text-foreground mt-0.5 whitespace-pre-wrap">
                {req.cfo_comments}
              </p>
            </div>
          )}

          {req.ed_feedback && (
            <div className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20 p-3">
              <p className="text-[11px] font-semibold uppercase text-emerald-700 dark:text-emerald-400">
                Executive Director Feedback
              </p>
              <p className="text-sm text-foreground mt-0.5 whitespace-pre-wrap">
                {req.ed_feedback}
              </p>
              {req.ed_decision_at && (
                <p className="text-[11px] text-muted-foreground mt-1">
                  {fmtDateTime(req.ed_decision_at)}
                </p>
              )}
            </div>
          )}

          {comments.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">Activity</p>
              <ol className="space-y-1.5 text-sm">
                {comments.map((c: any, i: number) => (
                  <li key={i} className="rounded-lg border border-border/60 p-2.5">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">{c.author ?? "—"}</span>
                      <span>{fmtDateTime(c.at)}</span>
                    </div>
                    <p className="text-xs mt-0.5 text-foreground">
                      <span className="font-semibold">{(c.action ?? "").replace(/_/g, " ")} </span>
                      {c.message}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {req.status === "Invoice Requested" && (
            <div className="flex items-center gap-2 text-sm text-primary font-semibold border-t border-border pt-3">
              <ArrowRight className="w-4 h-4" />
              <button onClick={() => onNavigate("invoices")} className="hover:underline">
                Go to Invoices to submit the requested invoice
              </button>
            </div>
          )}

          <div className="flex justify-end pt-2 border-t border-border">
            <SecondaryButton onClick={onClose}>Close</SecondaryButton>
          </div>
        </div>
      </div>
    </div>
  );
}

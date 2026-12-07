/**
 * FinanceOverview — the CFO landing view.
 *
 * Actionable counts only, each card navigating to its application:
 *  - Requisitions awaiting CFO review
 *  - Finance Manager tasks pending review
 *  - Requisitions forwarded to / decided by the ED
 *  - Invoices awaiting submission
 */
import { Inbox, ListTodo, Send, Receipt, Clock, AlertTriangle } from "lucide-react";
import type { FinanceWorkspaceData, FinanceRequisition } from "./FinanceShared";
import type { FinanceViewId } from "../finance-apps";
import { StatCard, SectionCard, EmptyState, StatusBadge } from "../ui-primitives";
import { fmtDate } from "./FinanceShared";

export function FinanceOverview({
  data,
  onNavigate,
}: {
  data: FinanceWorkspaceData;
  onNavigate: (v: FinanceViewId) => void;
}) {
  const { requisitions, tasks } = data;

  const awaitingReview = requisitions.filter(
    (r) =>
      r.status === "Submitted" || r.status === "Resubmitted" || r.status === "Under CFO Review",
  );
  const forwardedToEd = requisitions.filter(
    (r) =>
      r.status === "Forwarded to Executive Director" ||
      r.status === "Approved by Executive Director",
  );
  const edDecided = requisitions.filter(
    (r) => r.ed_decision && r.ed_decision !== "Invoice Requested",
  );
  const invoicesPending = requisitions.filter(
    (r) =>
      r.status === "Invoice Requested" ||
      (r.status === "Approved by Executive Director" && !r.invoice_submitted_at),
  );
  const tasksPendingReview = tasks.filter((t) => t.progression === "pending_review");

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-[22px] sm:text-[28px] font-bold text-foreground tracking-tight">
            Finance Lead Overview
          </h1>
          <p className="text-[14px] text-muted-foreground mt-1">
            Requisitions, Finance Manager tasks, Executive submissions, and invoices at a glance.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button onClick={() => onNavigate("requisitions")} className="text-left">
          <StatCard
            label="Requisitions Awaiting Review"
            value={awaitingReview.length}
            hint="From Departmental Leads"
            icon={Inbox}
            tone="review"
          />
        </button>
        <button onClick={() => onNavigate("manager-tasks")} className="text-left">
          <StatCard
            label="Tasks Pending Review"
            value={tasksPendingReview.length}
            hint="Finance Manager submissions"
            icon={ListTodo}
            tone="pending"
          />
        </button>
        <button onClick={() => onNavigate("exec-submissions")} className="text-left">
          <StatCard
            label="Forwarded to Executive"
            value={forwardedToEd.length}
            hint={`${edDecided.length} decided`}
            icon={Send}
            tone="info"
          />
        </button>
        <button onClick={() => onNavigate("invoices")} className="text-left">
          <StatCard
            label="Invoices Awaiting Submission"
            value={invoicesPending.length}
            hint="ED invoice requests"
            icon={Receipt}
            tone="warning"
          />
        </button>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <SectionCard title="Recent Requisitions" icon={Inbox}>
          {requisitions.length === 0 ? (
            <EmptyState
              message="No requisitions yet"
              hint="Requisitions from Departmental Leads appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {requisitions.slice(0, 5).map((r) => (
                <RequisitionRow key={r.id} r={r} onClick={() => onNavigate("requisitions")} />
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Finance Manager Tasks — Pending Review" icon={ListTodo}>
          {tasksPendingReview.length === 0 ? (
            <EmptyState
              message="No tasks pending review"
              hint="Finance Manager submissions awaiting your review appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {tasksPendingReview.slice(0, 5).map((t) => (
                <div key={t.task_id} className="rounded-lg border border-border/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground truncate">{t.title}</p>
                    <StatusBadge status="Pending Review" className="text-[11px] !px-2 !py-0.5" />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t.assigned_to_name ?? "Unassigned"} · due {fmtDate(t.due_date)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

function RequisitionRow({ r, onClick }: { r: FinanceRequisition; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left rounded-lg border border-border/70 p-3 hover:border-primary/40 transition-colors"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground truncate">{r.title}</p>
          <p className="text-xs text-muted-foreground font-mono">{r.reference}</p>
        </div>
        <StatusBadge status={r.status} className="text-[11px] !px-2 !py-0.5" />
      </div>
      <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
        <span>From: {r.originating_department_name}</span>
        <span>{fmtDate(r.created_at)}</span>
      </div>
    </button>
  );
}

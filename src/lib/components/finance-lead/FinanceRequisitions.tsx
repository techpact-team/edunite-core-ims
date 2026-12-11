/**
 * FinanceRequisitions — the CFO Requisition Inbox.
 *
 * Departmental Leads submit financial requisitions as cross-department
 * requests routed to the FINANCE department (emis_cross_dept_requests,
 * receiving_department_code = 'FINANCE'). The CFO receives them here and can:
 *  - Open the complete requisition + supporting attachments
 *  - Add review comments
 *  - Return incomplete requisitions for correction
 *  - Forward reviewed requisitions to the Executive Director
 *
 * Requisitions stay linked to their originating department/lead — no
 * duplicates are created. A failed query shows an error, never a zero.
 */
import { useState, useMemo, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  SectionCard,
  PrimaryButton,
  SecondaryButton,
  EmptyState,
  StatusBadge,
  Field,
} from "../ui-primitives";
import {
  Inbox,
  Send,
  AlertCircle,
  RotateCcw,
  Search,
  X,
  Eye,
  ArrowRight,
  Download,
  MessageSquare,
} from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { dispatchWorkflowNotificationFn } from "@/lib/staff-submission-notifications.functions";
import type { FinanceWorkspaceData, FinanceRequisition } from "./FinanceShared";
import type { FinanceViewId } from "../finance-apps";
import { fmtDate, fmtDateTime, inputCls, resolveStaffId } from "./FinanceShared";

export function FinanceRequisitions({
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
  const dispatch = useServerFn(dispatchWorkflowNotificationFn);
  const [cfoStaffId, setCfoStaffId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [openReq, setOpenReq] = useState<FinanceRequisition | null>(null);
  const [reviewComment, setReviewComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      const id = await resolveStaffId();
      if (active) setCfoStaffId(id);
    })();
    return () => {
      active = false;
    };
  }, []);

  const STATUS_FILTERS = [
    "all",
    "Submitted",
    "Resubmitted",
    "Under CFO Review",
    "Returned for Correction",
    "Forwarded to Executive Director",
  ];

  const filtered = useMemo(() => {
    return data.requisitions.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) {
        // group "Under CFO Review" loosely
        if (statusFilter === "Under CFO Review") return false;
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !r.title.toLowerCase().includes(q) &&
          !r.reference.toLowerCase().includes(q) &&
          !(r.description || "").toLowerCase().includes(q)
        )
          return false;
      }
      return true;
    });
  }, [data.requisitions, statusFilter, search]);

  const appendComment = (req: FinanceRequisition, comment: Record<string, unknown>) => {
    const existing = Array.isArray(req.comments) ? req.comments : [];
    return [...existing, comment];
  };

  const actOn = async (
    req: FinanceRequisition,
    action: "review" | "return" | "forward" | "message",
    comment: string,
  ) => {
    setErr(null);
    setMsg(null);
    setBusy(true);
    try {
      const nowIso = new Date().toISOString();
      const patch: Record<string, unknown> = { updated_at: nowIso };
      const newComment = {
        author: "Finance Lead (CFO)",
        at: nowIso,
        action,
        message: comment.trim() || "",
      };

      if (action === "review") {
        patch["status"] = "Under CFO Review";
      } else if (action === "return") {
        if (!comment.trim()) {
          setErr("Provide a comment for the correction request.");
          setBusy(false);
          return;
        }
        patch["status"] = "Returned for Correction";
      } else if (action === "message") {
        if (!comment.trim()) {
          setErr("Type a message to send to the requester.");
          setBusy(false);
          return;
        }
        // Informational update only — the requisition status is unchanged so
        // the workflow stage is not advanced or rolled back.
      } else if (action === "forward") {
        patch["status"] = "Forwarded to Executive Director";
        patch["forwarded_to_ed_at"] = nowIso;
        if (comment.trim()) patch["cfo_comments"] = comment.trim();
      }
      patch["comments"] = appendComment(req, newComment);

      const { error } = await (supabase as any)
        .from("emis_cross_dept_requests")
        .update(patch)
        .eq("id", req.id);
      if (error) throw error;

      // Notify the requesting lead (and ED on forward)
      const recipients: string[] = [];
      if (req.created_by_staff_id) recipients.push(req.created_by_staff_id);
      if (action === "forward") {
        // notify ED via role/department dispatch
        void dispatch({
          data: {
            departmentCode: "ED",
            type: "cross_dept_request",
            recordId: req.id,
            recordType: "finance_requisition",
            message: `Financial requisition ${req.reference} ("${req.title.slice(0, 120)}") forwarded by the CFO for your authorized decision.`,
          },
        }).catch(() => {});
      }
      if (recipients.length > 0) {
        void dispatch({
          data: {
            recipients,
            type: "cross_dept_update",
            recordId: req.id,
            recordType: "finance_requisition",
            message:
              action === "forward"
                ? `Your requisition ${req.reference} was forwarded by the CFO to the Executive Director.`
                : action === "return"
                  ? `Your requisition ${req.reference} was returned for correction by the CFO. ${comment.trim().slice(0, 160)}`
                  : action === "message"
                    ? `Update from the CFO on requisition ${req.reference}: ${comment.trim().slice(0, 200)}`
                    : `Your requisition ${req.reference} is under CFO review.`,
          },
        }).catch(() => {});
      }

      setMsg(
        action === "forward"
          ? `Requisition ${req.reference} forwarded to the Executive Director.`
          : action === "return"
            ? `Requisition ${req.reference} returned for correction.`
            : action === "message"
              ? `Update sent to ${req.created_by_name ?? "the requester"}.`
              : `Requisition ${req.reference} marked under review.`,
      );
      setOpenReq(null);
      setReviewComment("");
      setMessage("");
      onRefresh();
    } catch (e: any) {
      setErr(e?.message ?? "Could not update the requisition.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-[22px] sm:text-[28px] font-bold text-foreground tracking-tight">
            Requisitions
          </h1>
          <p className="text-[14px] text-muted-foreground mt-1">
            Financial requisitions received from Departmental Leads
          </p>
        </div>
        <SecondaryButton onClick={onRefresh} disabled={refreshing}>
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
        </SecondaryButton>
      </div>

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

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search requisitions…"
            className="w-full pl-8 pr-3 py-2 text-sm rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
        >
          {STATUS_FILTERS.map((s) => (
            <option key={s} value={s}>
              {s === "all" ? "All statuses" : s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <SectionCard title="CFO Requisition Inbox" icon={Inbox}>
          <EmptyState
            message="No requisitions match your filters"
            hint="Financial requisitions submitted by Departmental Leads to the Finance department appear here."
          />
        </SectionCard>
      ) : (
        <SectionCard
          title="CFO Requisition Inbox"
          icon={Inbox}
          description={`${filtered.length} requisition(s)`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-muted-foreground border-b border-border">
                  <th className="py-2 pr-3 font-semibold">Reference</th>
                  <th className="py-2 pr-3 font-semibold">Request</th>
                  <th className="py-2 pr-3 font-semibold">Amount</th>
                  <th className="py-2 pr-3 font-semibold">From</th>
                  <th className="py-2 pr-3 font-semibold">Submitted</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-b border-border/60 hover:bg-muted/20">
                    <td className="py-2.5 pr-3 font-mono text-xs font-bold text-primary">
                      {r.reference}
                    </td>
                    <td className="py-2.5 pr-3">
                      <button
                        onClick={() => setOpenReq(r)}
                        className="font-semibold text-foreground hover:text-primary text-left"
                      >
                        {r.title}
                      </button>
                      {r.responsible_officer && (
                        <div className="text-xs text-muted-foreground">
                          Officer: {r.responsible_officer}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-foreground whitespace-nowrap">
                      {r.currency ?? ""}{" "}
                      {r.amount != null ? Number(r.amount).toLocaleString() : "—"}
                    </td>
                    <td className="py-2.5 pr-3 text-muted-foreground">
                      <div className="font-medium text-foreground">
                        {r.originating_department_name}
                      </div>
                      {r.created_by_name && <div className="text-xs">{r.created_by_name}</div>}
                    </td>
                    <td className="py-2.5 pr-3 text-muted-foreground">{fmtDate(r.created_at)}</td>
                    <td className="py-2.5 pr-3">
                      <StatusBadge status={r.status} className="text-[11px] !px-2 !py-0.5" />
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => setOpenReq(r)}
                        className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" /> Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {openReq && (
        <RequisitionDetail
          req={openReq}
          cfoStaffId={cfoStaffId}
          comment={reviewComment}
          setComment={setReviewComment}
          message={message}
          setMessage={setMessage}
          onMessage={() => actOn(openReq, "message", message)}
          onClose={() => {
            setOpenReq(null);
            setReviewComment("");
            setMessage("");
          }}
          onAct={(action) => actOn(openReq, action, reviewComment)}
          busy={busy}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}

function RefreshCw({ className }: { className?: string }) {
  return <span className={className}>↻</span>;
}

function RequisitionDetail({
  req,
  comment,
  setComment,
  message,
  setMessage,
  onMessage,
  onClose,
  onAct,
  busy,
  onNavigate,
}: {
  req: FinanceRequisition;
  cfoStaffId: string | null;
  comment: string;
  setComment: (v: string) => void;
  message: string;
  setMessage: (v: string) => void;
  onMessage: () => void;
  onClose: () => void;
  onAct: (action: "review" | "return" | "forward" | "message") => void;
  busy: boolean;
  onNavigate: (v: FinanceViewId) => void;
}) {
  const comments = Array.isArray(req.comments) ? req.comments : [];
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloadErr, setDownloadErr] = useState<string | null>(null);

  const downloadDoc = async (d: any) => {
    setDownloadErr(null);
    const path = d?.storagePath;
    if (!path) {
      setDownloadErr("This attachment has no stored document.");
      return;
    }
    setDownloading(path);
    try {
      const { data, error } = await supabase.storage
        .from("emis-attachments")
        .createSignedUrl(path, 300);
      if (error || !data?.signedUrl) {
        setDownloadErr(error?.message ?? "Could not generate a download link.");
        return;
      }
      const a = document.createElement("a");
      a.href = data.signedUrl;
      a.download = d?.name ?? "attachment";
      a.rel = "noopener";
      a.target = "_blank";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e: any) {
      setDownloadErr(e?.message ?? "Could not download the document.");
    } finally {
      setDownloading(null);
    }
  };
  const canForward =
    req.status === "Submitted" || req.status === "Resubmitted" || req.status === "Under CFO Review";
  const alreadyForwarded = req.status === "Forwarded to Executive Director";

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
            <Detail label="From Department" value={req.originating_department_name} />
            <Detail label="Submitted By" value={req.created_by_name ?? "—"} />
            <Detail label="Priority" value={req.priority} />
            <Detail
              label="Amount"
              value={`${req.currency ?? ""} ${req.amount != null ? Number(req.amount).toLocaleString() : "—"}`}
            />
            <Detail label="Due Date" value={fmtDate(req.due_date)} />
            <Detail label="Submitted" value={fmtDateTime(req.created_at)} />
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">Status</p>
              <StatusBadge status={req.status} className="mt-1 text-[11px] !px-2 !py-0.5" />
            </div>
          </div>

          {req.description && (
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                Purpose / Description
              </p>
              <p className="text-sm text-foreground whitespace-pre-wrap">{req.description}</p>
            </div>
          )}

          {(req.supporting_docs?.length ?? 0) > 0 && (
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                Supporting Attachments
              </p>
              <ul className="text-sm space-y-1">
                {(req.supporting_docs ?? []).map((d: any, i: number) => (
                  <li key={i} className="flex items-center gap-2 text-foreground">
                    <span className="text-primary">📎</span>
                    <span className="truncate flex-1">
                      {d.name ?? d.storagePath ?? `attachment ${i + 1}`}
                    </span>
                    {d.storagePath && (
                      <button
                        type="button"
                        onClick={() => void downloadDoc(d)}
                        disabled={downloading === d.storagePath}
                        className="text-muted-foreground hover:text-primary inline-flex items-center gap-1 text-xs font-semibold disabled:opacity-50"
                        title="Download document"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {downloading === d.storagePath ? "Preparing…" : "Download"}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {downloadErr && (
                <p className="text-[11px] text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> {downloadErr}
                </p>
              )}
            </div>
          )}

          {comments.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                Activity / Comments
              </p>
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

          <Field
            label="CFO Review Comment"
            hint="Visible to the requesting Lead and (on forward) the Executive Director."
          >
            <textarea
              className={`${inputCls} min-h-[80px] resize-none`}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add review notes for the requesting Lead or ED…"
            />
          </Field>

          <Field
            label="Send an Update to the Requester"
            hint="A quick note (e.g. 'Received', 'Under review', 'Thank you') confirming the request reached Finance. This does not change the requisition status."
          >
            <div className="flex gap-2">
              <input
                className={inputCls}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="e.g. Received — under review"
              />
              <SecondaryButton
                onClick={onMessage}
                disabled={busy || !message.trim()}
                icon={<MessageSquare className="w-4 h-4" />}
              >
                Send Update
              </SecondaryButton>
            </div>
          </Field>

          <div className="flex flex-wrap gap-2 justify-end pt-2 border-t border-border">
            <SecondaryButton onClick={onClose} disabled={busy}>
              Close
            </SecondaryButton>
            {canForward && (
              <SecondaryButton
                onClick={() => onAct("return")}
                disabled={busy || !comment.trim()}
                icon={<RotateCcw className="w-4 h-4" />}
              >
                Return for Correction
              </SecondaryButton>
            )}
            {canForward && (
              <PrimaryButton
                onClick={() => onAct("forward")}
                disabled={busy}
                icon={<Send className="w-4 h-4" />}
              >
                Forward to Executive Director
              </PrimaryButton>
            )}
            {alreadyForwarded && (
              <div className="text-xs text-muted-foreground flex items-center gap-1.5 py-2">
                <ArrowRight className="w-4 h-4 text-primary" /> Forwarded to the Executive Director
                — track the decision under{" "}
                <button
                  onClick={() => onNavigate("exec-submissions")}
                  className="text-primary hover:underline font-semibold"
                >
                  Executive Submissions
                </button>
                .
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase text-muted-foreground">{label}</p>
      <p className="text-sm text-foreground mt-0.5">{value}</p>
    </div>
  );
}

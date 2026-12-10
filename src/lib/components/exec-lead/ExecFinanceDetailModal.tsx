/**
 * ExecFinanceDetailModal — the Executive Director's financial requisition
 * detail view. Split out of ExecutiveFinanceRequisitions to keep each module
 * focused.
 *
 * Receives the requisition and action callbacks from the parent (which owns
 * the DB writes + notifications). Renders the original VLC request, CFO
 * review, the ED decision actions, the invoice-request action, and the
 * submitted-invoice review/feedback surface.
 */
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { StatusBadge, Field, PrimaryButton, SecondaryButton } from "../ui-primitives";
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  X,
  Send,
  Receipt,
  Download,
  AlertCircle,
} from "lucide-react";
import type { FinanceRequisition } from "../finance-lead/FinanceShared";
import { fmtDateTime, inputCls } from "../finance-lead/FinanceShared";

const ATTACHMENT_BUCKET = "emis-attachments";

export interface ExecFinanceActions {
  onDecide: (
    req: FinanceRequisition,
    mode: "approve" | "reject" | "return",
    comment: string,
  ) => void;
  onRequestInvoice: (req: FinanceRequisition, instructions: string) => void;
  onInvoiceFeedback: (req: FinanceRequisition, feedback: string, acknowledge: boolean) => void;
  /** Send a free-form message to the Finance Lead (CFO) at any workflow stage. */
  onMessageCfo: (req: FinanceRequisition, message: string) => void;
}

export function ExecFinanceDetailModal({
  req,
  onClose,
  actions,
  busy,
  err,
  msg,
}: {
  req: FinanceRequisition;
  onClose: () => void;
  actions: ExecFinanceActions;
  busy: boolean;
  err: string | null;
  msg: string | null;
}) {
  const comments = Array.isArray(req.comments) ? req.comments : [];
  const [decisionComment, setDecisionComment] = useState("");
  const [invoiceInstructions, setInvoiceInstructions] = useState("");
  const [invoiceFeedback, setInvoiceFeedback] = useState("");
  const [cfoMessage, setCfoMessage] = useState("");
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadErr, setDownloadErr] = useState<string | null>(null);
  const [docBusy, setDocBusy] = useState<string | null>(null);

  const isAwaitingDecision = req.status === "Forwarded to Executive Director";
  const isApproved =
    req.status === "Approved by Executive Director" || req.ed_decision === "Approved";
  const isRejected = req.status === "Rejected by Executive Director";
  const isReturned = req.status === "Returned by Executive Director";
  const invoiceRequested = req.status === "Invoice Requested" || !!req.invoice_requested_at;
  const invoiceSubmitted = !!req.invoice_submitted_at;

  const downloadSupportingDoc = async (path: string, filename: string) => {
    setDownloadErr(null);
    setDocBusy(path);
    try {
      const { data, error } = await supabase.storage
        .from(ATTACHMENT_BUCKET)
        .createSignedUrl(path, 300);
      if (error || !data?.signedUrl) {
        setDownloadErr(error?.message ?? "Could not generate a download link for this document.");
        return;
      }
      const a = document.createElement("a");
      a.href = data.signedUrl;
      a.download = filename;
      a.rel = "noopener";
      a.target = "_blank";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e: any) {
      setDownloadErr(e?.message ?? "Could not download the document.");
    } finally {
      setDocBusy(null);
    }
  };

  const downloadInvoice = async () => {
    setDownloadErr(null);
    if (!req.invoice_storage_path) {
      setDownloadErr("No invoice document is attached.");
      return;
    }
    try {
      const { data, error } = await supabase.storage
        .from(ATTACHMENT_BUCKET)
        .createSignedUrl(req.invoice_storage_path, 300);
      if (error || !data?.signedUrl) {
        setDownloadErr(error?.message ?? "Could not generate a download link.");
        return;
      }
      setDownloadUrl(data.signedUrl);
      const a = document.createElement("a");
      a.href = data.signedUrl;
      a.download = req.invoice_reference || "invoice";
      a.rel = "noopener";
      a.target = "_blank";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e: any) {
      setDownloadErr(e?.message ?? "Could not download the invoice.");
    }
  };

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
        <div className="flex items-center justify-between px-5 py-4 border-b border-border sticky top-0 bg-card z-10">
          <div className="min-w-0">
            <h3 className="font-bold text-foreground truncate">{req.title}</h3>
            <p className="text-xs text-muted-foreground font-mono">{req.reference}</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {msg && (
            <div className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 px-4 py-2.5 text-sm">
              {msg}
            </div>
          )}
          {err && (
            <div className="flex items-center gap-1.5 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" /> {err}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 text-sm">
            <Detail label="From Department" value={req.originating_department_name} />
            <Detail label="Submitted By" value={req.created_by_name ?? "—"} />
            <Detail
              label="Amount"
              value={`${req.currency ?? ""} ${req.amount != null ? Number(req.amount).toLocaleString() : "—"}`}
            />
            <Detail label="Forwarded" value={fmtDateTime(req.forwarded_to_ed_at)} />
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">Status</p>
              <StatusBadge status={req.status} className="mt-1 text-[11px] !px-2 !py-0.5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                ED Decision
              </p>
              <p className={`mt-1 font-semibold ${decisionTone}`}>{req.ed_decision ?? "Pending"}</p>
            </div>
          </div>

          {req.description && (
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                Purpose / Justification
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
                {(req.supporting_docs ?? []).map((d: any, i: number) => {
                  const docKey = d.storagePath ?? `doc-${i}`;
                  const label = d.name ?? d.storagePath ?? `attachment ${i + 1}`;
                  return (
                    <li key={docKey} className="flex items-center gap-2 text-foreground">
                      <span className="text-primary">📎</span>
                      <span className="truncate flex-1 min-w-0">{label}</span>
                      {d.storagePath && (
                        <button
                          type="button"
                          onClick={() => void downloadSupportingDoc(d.storagePath, label)}
                          disabled={docBusy === d.storagePath}
                          className="shrink-0 text-xs font-semibold text-primary hover:underline disabled:opacity-50"
                        >
                          {docBusy === d.storagePath ? "Preparing…" : "Download"}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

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
                Your Decision Comments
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

          {/* ED → CFO message channel (available at every stage) */}
          <div className="space-y-2 border-t border-border pt-4">
            <Field
              label="Message to the Finance Lead (CFO)"
              hint="Use this to update the CFO at any time — for example, whether to proceed with an invoice, request changes, or share a decision context."
            >
              <textarea
                className={`${inputCls} min-h-[70px] resize-none`}
                value={cfoMessage}
                onChange={(e) => setCfoMessage(e.target.value)}
                placeholder="Type a message to the Finance Lead (CFO)…"
              />
            </Field>
            <div className="flex justify-end">
              <PrimaryButton
                onClick={() => {
                  actions.onMessageCfo(req, cfoMessage);
                  setCfoMessage("");
                }}
                disabled={busy || !cfoMessage.trim()}
                icon={<Send className="w-4 h-4" />}
              >
                Send to CFO
              </PrimaryButton>
            </div>
          </div>

          {/* ED decision actions */}
          {isAwaitingDecision && (
            <div className="space-y-3 border-t border-border pt-4">
              <Field
                label="Decision Comments"
                hint="Required for Reject / Return. Visible to the CFO and the requesting Lead."
              >
                <textarea
                  className={`${inputCls} min-h-[80px] resize-none`}
                  value={decisionComment}
                  onChange={(e) => setDecisionComment(e.target.value)}
                  placeholder="Add decision notes for the Finance Lead and requesting department…"
                />
              </Field>
              <div className="flex flex-wrap gap-2 justify-end">
                <SecondaryButton
                  onClick={() => actions.onDecide(req, "return", decisionComment)}
                  disabled={busy || !decisionComment.trim()}
                  icon={<RotateCcw className="w-4 h-4" />}
                >
                  Return for Clarification
                </SecondaryButton>
                <SecondaryButton
                  onClick={() => actions.onDecide(req, "reject", decisionComment)}
                  disabled={busy || !decisionComment.trim()}
                  icon={<XCircle className="w-4 h-4" />}
                >
                  Reject
                </SecondaryButton>
                <PrimaryButton
                  onClick={() => actions.onDecide(req, "approve", decisionComment)}
                  disabled={busy}
                  icon={<CheckCircle2 className="w-4 h-4" />}
                >
                  Approve
                </PrimaryButton>
              </div>
            </div>
          )}

          {/* Request invoice (approved, not yet requested) */}
          {isApproved && !invoiceRequested && !isRejected && !isReturned && (
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400 font-semibold">
                <CheckCircle2 className="w-4 h-4" /> Approved — eligible for an invoice request
              </div>
              <Field label="Instructions to CFO (optional)">
                <textarea
                  className={`${inputCls} min-h-[70px] resize-none`}
                  value={invoiceInstructions}
                  onChange={(e) => setInvoiceInstructions(e.target.value)}
                  placeholder="e.g. Please submit the vendor invoice for the approved amount…"
                />
              </Field>
              <div className="flex justify-end">
                <PrimaryButton
                  onClick={() => actions.onRequestInvoice(req, invoiceInstructions)}
                  disabled={busy}
                  icon={<Receipt className="w-4 h-4" />}
                >
                  Request Invoice
                </PrimaryButton>
              </div>
            </div>
          )}

          {/* Invoice request summary */}
          {invoiceRequested && !invoiceSubmitted && (
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
              <p className="text-[11px] font-semibold uppercase text-primary">Invoice Requested</p>
              <p className="text-foreground mt-0.5">
                Requested {fmtDateTime(req.invoice_requested_at)}. Awaiting the Finance Lead (CFO)
                to submit the invoice.
              </p>
              {req.invoice_request_instructions && (
                <p className="text-xs text-muted-foreground mt-1">
                  Your instructions: {req.invoice_request_instructions}
                </p>
              )}
            </div>
          )}

          {/* Submitted invoice + feedback */}
          {invoiceSubmitted && (
            <div className="space-y-3 border-t border-border pt-4">
              <div className="rounded-lg border border-border p-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Submitted Invoice
                </p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <Detail label="Invoice Number" value={req.invoice_reference ?? "—"} />
                  <Detail label="Submitted" value={fmtDateTime(req.invoice_submitted_at)} />
                </div>
                <div className="flex items-center gap-2">
                  <SecondaryButton
                    onClick={downloadInvoice}
                    disabled={busy}
                    icon={<Download className="w-4 h-4" />}
                  >
                    Download Document
                  </SecondaryButton>
                  {downloadUrl && (
                    <a
                      href={downloadUrl}
                      target="_blank"
                      rel="noopener"
                      className="text-xs text-primary hover:underline"
                    >
                      Open in new tab
                    </a>
                  )}
                </div>
                {downloadErr && (
                  <p className="text-xs text-destructive flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5" /> {downloadErr}
                  </p>
                )}
                {req.invoice_feedback && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Previous feedback: {req.invoice_feedback}
                  </p>
                )}
              </div>
              <Field label="Feedback to CFO (optional for acknowledgement)">
                <textarea
                  className={`${inputCls} min-h-[70px] resize-none`}
                  value={invoiceFeedback}
                  onChange={(e) => setInvoiceFeedback(e.target.value)}
                  placeholder="Clarification or correction notes for the Finance Lead…"
                />
              </Field>
              <div className="flex flex-wrap gap-2 justify-end">
                <SecondaryButton
                  onClick={() => actions.onInvoiceFeedback(req, invoiceFeedback, false)}
                  disabled={busy || !invoiceFeedback.trim()}
                  icon={<Send className="w-4 h-4" />}
                >
                  Send Feedback
                </SecondaryButton>
                <PrimaryButton
                  onClick={() => actions.onInvoiceFeedback(req, invoiceFeedback, true)}
                  disabled={busy}
                  icon={<CheckCircle2 className="w-4 h-4" />}
                >
                  Acknowledge Receipt
                </PrimaryButton>
              </div>
            </div>
          )}

          {(isRejected || isReturned) && !isAwaitingDecision && (
            <div className="flex justify-end pt-2 border-t border-border">
              <SecondaryButton onClick={onClose}>Close</SecondaryButton>
            </div>
          )}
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

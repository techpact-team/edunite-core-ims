/**
 * FinanceInvoices — the CFO Invoice Inbox.
 *
 * After the ED approves a requisition, the ED requests an invoice. The CFO
 * receives the request here, attaches the genuine invoice document, enters
 * the invoice number/reference, and submits it to the ED. The invoice is
 * stored securely and linked to the original requisition. Submitting an
 * invoice does NOT mark the requisition as paid.
 */
import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  SectionCard,
  PrimaryButton,
  SecondaryButton,
  EmptyState,
  StatusBadge,
  Field,
} from "../ui-primitives";
import { Receipt, RefreshCw, X, Send, AlertCircle, CheckCircle2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { dispatchWorkflowNotificationFn } from "@/lib/staff-submission-notifications.functions";
import { TaskDocumentUploader } from "../staff/TaskDocumentUploader";
import { type TaskAttachment } from "../staff/use-task-attachments";
import type { FinanceWorkspaceData, FinanceRequisition } from "./FinanceShared";
import type { FinanceViewId } from "../finance-apps";
import { fmtDate, fmtDateTime, inputCls } from "./FinanceShared";

export function FinanceInvoices({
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
  const [openReq, setOpenReq] = useState<FinanceRequisition | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  // Invoice submission form state
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceRef, setInvoiceRef] = useState("");
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);

  const invoiceRequests = useMemo(
    () =>
      data.requisitions.filter(
        (r) =>
          r.status === "Invoice Requested" ||
          r.status === "Invoice Submitted" ||
          (r.status === "Approved by Executive Director" &&
            (r.invoice_requested_at || r.invoice_submitted_at)),
      ),
    [data.requisitions],
  );

  const pending = invoiceRequests.filter((r) => !r.invoice_submitted_at);
  const submitted = invoiceRequests.filter((r) => r.invoice_submitted_at);

  const openForSubmit = (r: FinanceRequisition) => {
    setOpenReq(r);
    setInvoiceNumber("");
    setInvoiceRef("");
    setAttachments([]);
    setErr(null);
    setMsg(null);
  };

  const submitInvoice = async () => {
    if (!openReq) return;
    setErr(null);
    setMsg(null);
    if (!invoiceNumber.trim()) {
      setErr("Invoice number is required.");
      return;
    }
    if (attachments.length === 0) {
      setErr("Attach the invoice document before submitting.");
      return;
    }
    setBusy(true);
    try {
      const nowIso = new Date().toISOString();
      const att = attachments[0];
      if (!att) {
        setErr("Attach the invoice document before submitting.");
        return;
      }
      const patch: Record<string, unknown> = {
        status: "Invoice Submitted",
        invoice_reference: invoiceNumber.trim(),
        invoice_storage_path: att.storagePath,
        invoice_submitted_at: nowIso,
        updated_at: nowIso,
        comments: [
          ...(Array.isArray(openReq.comments) ? openReq.comments : []),
          {
            author: "Finance Lead (CFO)",
            at: nowIso,
            action: "invoice_submitted",
            message: `Invoice ${invoiceNumber.trim()} submitted to the Executive Director.`,
          },
        ],
      };
      const { error } = await (supabase as any)
        .from("emis_cross_dept_requests")
        .update(patch)
        .eq("id", openReq.id);
      if (error) throw error;

      // Notify the ED (Executive Department code is 'ED', not 'EXEC')
      void dispatch({
        data: {
          departmentCode: "ED",
          type: "cross_dept_update",
          recordId: openReq.id,
          recordType: "finance_requisition",
          message: `Invoice ${invoiceNumber.trim()} submitted by the CFO for requisition ${openReq.reference} ("${openReq.title.slice(0, 100)}").`,
        },
      }).catch(() => {});

      setMsg(`Invoice ${invoiceNumber.trim()} submitted to the Executive Director.`);
      setOpenReq(null);
      onRefresh();
    } catch (e: any) {
      setErr(e?.message ?? "Could not submit the invoice.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-[22px] sm:text-[28px] font-bold text-foreground tracking-tight">
            Invoices
          </h1>
          <p className="text-[14px] text-muted-foreground mt-1">
            Invoice requests from the Executive Director and submitted invoices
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-[13px] font-medium text-muted-foreground uppercase">
            Awaiting Submission
          </p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{pending.length}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-[13px] font-medium text-muted-foreground uppercase">
            Invoices Submitted
          </p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{submitted.length}</p>
        </div>
      </div>

      {invoiceRequests.length === 0 ? (
        <SectionCard title="CFO Invoice Inbox" icon={Receipt}>
          <EmptyState
            message="No invoice requests yet"
            hint="When the Executive Director approves a requisition and requests an invoice, it appears here for you to submit."
          />
        </SectionCard>
      ) : (
        <SectionCard
          title="CFO Invoice Inbox"
          icon={Receipt}
          description={`${invoiceRequests.length} invoice request(s)`}
        >
          <div className="space-y-2.5">
            {invoiceRequests.map((r) => (
              <div key={r.id} className="rounded-lg border border-border/70 p-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{r.title}</p>
                    <p className="text-xs text-muted-foreground font-mono">{r.reference}</p>
                  </div>
                  <StatusBadge
                    status={r.invoice_submitted_at ? "Invoice Submitted" : "Invoice Requested"}
                    className="text-[11px] !px-2 !py-0.5"
                  />
                </div>
                <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground flex-wrap">
                  <span>From: {r.originating_department_name}</span>
                  <span>Requested: {fmtDate(r.invoice_requested_at)}</span>
                  {r.invoice_reference && (
                    <span className="text-foreground font-semibold">
                      Invoice: {r.invoice_reference}
                    </span>
                  )}
                </div>
                <div className="mt-2 pt-2 border-t border-border/60 flex justify-end">
                  {r.invoice_submitted_at ? (
                    <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Submitted{" "}
                      {fmtDateTime(r.invoice_submitted_at)}
                    </span>
                  ) : (
                    <PrimaryButton
                      size="sm"
                      onClick={() => openForSubmit(r)}
                      icon={<Send className="w-3.5 h-3.5" />}
                    >
                      Submit Invoice
                    </PrimaryButton>
                  )}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {openReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div className="min-w-0">
                <h3 className="font-bold text-foreground truncate">Submit Invoice</h3>
                <p className="text-xs text-muted-foreground font-mono">{openReq.reference}</p>
              </div>
              <button
                onClick={() => setOpenReq(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div className="rounded-lg bg-muted/40 p-3 text-sm">
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Requisition
                </p>
                <p className="text-foreground mt-0.5">{openReq.title}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  From {openReq.originating_department_name} · ED approved{" "}
                  {fmtDate(openReq.ed_decision_at)}
                </p>
              </div>
              <Field label="Invoice Number" required>
                <input
                  className={inputCls}
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder="e.g. INV-2026-0142"
                />
              </Field>
              <Field label="Invoice Reference (optional)">
                <input
                  className={inputCls}
                  value={invoiceRef}
                  onChange={(e) => setInvoiceRef(e.target.value)}
                  placeholder="Additional reference / PO number"
                />
              </Field>
              <div className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900 dark:text-emerald-300">
                  <Receipt className="h-3.5 w-3.5" /> Invoice Document
                </div>
                <TaskDocumentUploader
                  attachments={attachments}
                  onAttachmentsChange={setAttachments}
                  folder="finance-invoices"
                  compact
                />
              </div>
              {err && (
                <div className="flex items-center gap-1.5 text-sm text-destructive">
                  <AlertCircle className="h-4 w-4" /> {err}
                </div>
              )}
              <div className="flex gap-2 justify-end pt-2 border-t border-border">
                <SecondaryButton onClick={() => setOpenReq(null)} disabled={busy}>
                  Cancel
                </SecondaryButton>
                <PrimaryButton
                  onClick={submitInvoice}
                  disabled={busy}
                  icon={<Send className="w-4 h-4" />}
                >
                  {busy ? "Submitting…" : "Submit Invoice to Executive Director"}
                </PrimaryButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

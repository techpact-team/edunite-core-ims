/**
 * VlcFinanceRequests — VLC Lead submits financial requests to the configured
 * Finance Assistant.
 *
 * Reuses the existing Finance module's requisition flow. Requests appear in
 * the Finance Dashboard; feedback returns to the VLC Lead. No separate VLC
 * finance system is built. The Finance Assistant does not receive payment
 * approval authority.
 */
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  SectionCard,
  PrimaryButton,
  SecondaryButton,
  EmptyState,
  StatusBadge,
  Field,
} from "../ui-primitives";
import { Wallet, Send, AlertCircle, RefreshCw, Paperclip } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { notifyFinanceUpdateFn } from "@/lib/staff-submission-notifications.functions";
import { TaskDocumentUploader } from "../staff/TaskDocumentUploader";
import { type TaskAttachment } from "../staff/use-task-attachments";
import type { VlcViewId } from "../vlc-apps";
import { resolveStaffId, fmtDate, inputCls } from "./vlcShared";

interface FinanceRow {
  id: string;
  reference: string;
  title: string;
  amount: number;
  currency: string;
  purpose: string;
  status: string;
  feedback: string | null;
  created_at: string;
}

const CURRENCIES = ["USD", "KES", "EUR", "GBP", "MWK"];

export function VlcFinanceRequests({ onNavigate }: { onNavigate: (v: VlcViewId) => void }) {
  const notifyFinance = useServerFn(notifyFinanceUpdateFn);
  const [staffId, setStaffId] = useState<string | null>(null);
  const [history, setHistory] = useState<FinanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [purpose, setPurpose] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      const id = await resolveStaffId();
      if (active) setStaffId(id);
    })();
    return () => {
      active = false;
    };
  }, []);

  const loadHistory = async () => {
    if (!staffId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await (supabase as any)
        .from("emis_finance_requests")
        .select(
          "id, reference, title, amount, currency, purpose, status, feedback, created_at, requester_staff_id",
        )
        .eq("requester_staff_id", staffId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      setHistory((data ?? []) as FinanceRow[]);
    } catch (e: any) {
      setError(e?.message ?? "Could not load finance requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staffId]);

  const submit = async () => {
    setFormErr(null);
    setMsg(null);
    if (!title.trim() || !purpose.trim() || !amount) {
      setFormErr("Title, purpose, and amount are required.");
      return;
    }
    const amt = Number(amount);
    if (Number.isNaN(amt) || amt <= 0) {
      setFormErr("Amount must be a positive number.");
      return;
    }
    setBusy(true);
    try {
      const reference = `E2S-FIN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const attachmentMeta = (attachments ?? []).map((a) => ({
        id: a.id,
        name: a.name,
        mimeType: a.mimeType,
        size: a.size,
        storagePath: a.storagePath,
        uploadedAt: a.uploadedAt,
      }));
      const { error } = await (supabase as any).from("emis_finance_requests").insert({
        reference,
        title: title.trim(),
        purpose: purpose.trim(),
        amount: amt,
        currency,
        department_code: "VLC",
        requester_staff_id: staffId,
        status: "Submitted to Staff Finance",
        attachments: attachmentMeta,
      });
      if (error) throw error;

      // Notify the Finance Assistant(s).
      void notifyFinance({
        data: {
          event: "submitted",
          reference,
          title: title.trim(),
          amountLabel: `${currency} ${amt.toLocaleString()}`,
          requesterStaffId: staffId ?? "",
        },
      }).catch(() => {});

      setMsg(`Finance request ${reference} submitted to the Finance Assistant.`);
      setTitle("");
      setPurpose("");
      setAmount("");
      setAttachments([]);
      void loadHistory();
    } catch (e: any) {
      setFormErr(e?.message ?? "Could not submit the finance request.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-[22px] sm:text-[28px] font-bold text-foreground tracking-tight">
            Finance Requests
          </h1>
          <p className="text-[14px] text-muted-foreground mt-1">
            Submit financial requests to the Finance Assistant
          </p>
        </div>
        <SecondaryButton onClick={() => void loadHistory()}>
          <RefreshCw className="w-4 h-4" /> Refresh
        </SecondaryButton>
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 px-4 py-2.5 text-sm">
          {msg}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200 px-4 py-2.5 text-sm">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Request form */}
        <SectionCard title="New Finance Request" icon={Wallet}>
          <div className="space-y-3">
            <Field label="Request Title" required>
              <input
                className={inputCls}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. VLC learner engagement materials"
              />
            </Field>
            <Field label="Purpose / Justification" required>
              <textarea
                className={`${inputCls} min-h-[80px] resize-none`}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Explain why this request is needed"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Amount" required>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className={inputCls}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                />
              </Field>
              <Field label="Currency">
                <select
                  className={inputCls}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900 dark:text-emerald-300">
                <Paperclip className="h-3 w-3" /> Supporting Attachments
              </div>
              <TaskDocumentUploader
                attachments={attachments}
                onAttachmentsChange={setAttachments}
                folder="vlc-finance"
                compact
              />
            </div>
            {formErr && (
              <div className="flex items-center gap-1.5 text-sm text-destructive">
                <AlertCircle className="h-4 w-4" /> {formErr}
              </div>
            )}
            <PrimaryButton onClick={submit} disabled={busy} icon={<Send className="w-4 h-4" />}>
              {busy ? "Submitting…" : "Submit to Finance"}
            </PrimaryButton>
          </div>
        </SectionCard>

        {/* History */}
        <SectionCard title="Request History" icon={Wallet}>
          {loading ? (
            <p className="text-sm text-muted-foreground text-center py-6">Loading…</p>
          ) : history.length === 0 ? (
            <EmptyState
              message="No finance requests yet"
              hint="Submitted requests and Finance feedback appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {history.map((r) => (
                <div key={r.id} className="rounded-lg border border-border/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{r.title}</p>
                      <p className="text-xs text-muted-foreground font-mono">{r.reference}</p>
                    </div>
                    <StatusBadge status={r.status} className="text-[11px] !px-2 !py-0.5" />
                  </div>
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                    <span>
                      {r.currency} {Number(r.amount ?? 0).toLocaleString()}
                    </span>
                    <span>{fmtDate(r.created_at)}</span>
                  </div>
                  {r.feedback && (
                    <p className="text-xs text-muted-foreground mt-1.5 border-t border-border/40 pt-1.5">
                      Feedback: {r.feedback}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

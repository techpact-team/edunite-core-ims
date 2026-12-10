/**
 * FinanceReconciliation — financial reconciliation.
 *
 * Compare recorded transactions with actual payment records and available bank
 * or financial statements. Records statement balance, recorded balance,
 * deposits in transit, outstanding payments, adjustments and the difference.
 */
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  SectionCard,
  PrimaryButton,
  SecondaryButton,
  EmptyState,
  StatusBadge,
  Field,
} from "../ui-primitives";
import { Scale, Plus, X, RefreshCw, Download, AlertCircle } from "lucide-react";
import { TaskDocumentUploader } from "../staff/TaskDocumentUploader";
import type { TaskAttachment } from "../staff/use-task-attachments";
import type { FinanceExpansionData, ReconciliationRow } from "./FinanceExpansionShared";
import { fmtMoney, fmtDate, inputCls } from "./FinanceExpansionShared";
import { resolveStaffId } from "./FinanceShared";

export function FinanceReconciliation({
  expansion,
  onRefresh,
  refreshing,
}: {
  expansion: FinanceExpansionData;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const { reconciliations, payments, expenditures, income } = expansion;
  const [showForm, setShowForm] = useState(false);
  const [open, setOpen] = useState<ReconciliationRow | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-[22px] sm:text-[28px] font-bold text-foreground tracking-tight">
            Financial Reconciliation
          </h1>
          <p className="text-[14px] text-muted-foreground mt-1">
            Compare recorded transactions with bank and financial statements
          </p>
        </div>
        <div className="flex gap-2">
          <SecondaryButton onClick={onRefresh} disabled={refreshing}>
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
          </SecondaryButton>
          <PrimaryButton onClick={() => setShowForm(true)} icon={<Plus className="w-4 h-4" />}>
            New Reconciliation
          </PrimaryButton>
        </div>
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

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-[13px] font-medium text-muted-foreground uppercase">Reconciliations</p>
          <p className="text-2xl font-bold text-foreground mt-1">{reconciliations.length}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-[13px] font-medium text-muted-foreground uppercase">Reconciled</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">
            {reconciliations.filter((r) => r.status === "reconciled").length}
          </p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-[13px] font-medium text-muted-foreground uppercase">
            Variance Flagged
          </p>
          <p className="text-2xl font-bold text-amber-600 mt-1">
            {reconciliations.filter((r) => r.status === "variance").length}
          </p>
        </div>
      </div>

      {reconciliations.length === 0 ? (
        <SectionCard title="Reconciliation Records" icon={Scale}>
          <EmptyState
            message="No reconciliations yet"
            hint="Create a reconciliation to compare recorded transactions with bank statements and identify variances."
          />
        </SectionCard>
      ) : (
        <SectionCard
          title="Reconciliation Records"
          icon={Scale}
          description={`${reconciliations.length} record(s)`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-muted-foreground border-b border-border">
                  <th className="py-2 pr-3 font-semibold">Reference</th>
                  <th className="py-2 pr-3 font-semibold">Period</th>
                  <th className="py-2 pr-3 font-semibold">Account</th>
                  <th className="py-2 pr-3 font-semibold">Statement</th>
                  <th className="py-2 pr-3 font-semibold">Recorded</th>
                  <th className="py-2 pr-3 font-semibold">Difference</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {reconciliations.map((r) => (
                  <tr key={r.id} className="border-b border-border/60 hover:bg-muted/20">
                    <td className="py-2.5 pr-3 font-mono text-xs font-bold text-primary">
                      {r.reconciliation_ref}
                    </td>
                    <td className="py-2.5 pr-3">{r.period_label || "—"}</td>
                    <td className="py-2.5 pr-3">{r.account_label || "—"}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      {fmtMoney(r.statement_balance, r.currency)}
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      {fmtMoney(r.recorded_balance, r.currency)}
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap font-semibold">
                      {r.difference === 0 ? (
                        <span className="text-emerald-600">{fmtMoney(0, r.currency)}</span>
                      ) : (
                        <span className="text-amber-600">{fmtMoney(r.difference, r.currency)}</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusBadge
                        status={r.status.replace("_", " ")}
                        className="text-[11px] !px-2 !py-0.5"
                      />
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => setOpen(r)}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {showForm && (
        <ReconciliationForm
          payments={payments}
          expenditures={expenditures}
          income={income}
          onClose={() => setShowForm(false)}
          onDone={(m) => {
            setMsg(m);
            setShowForm(false);
            onRefresh();
          }}
          onError={setErr}
        />
      )}

      {open && (
        <ReconciliationDetail
          row={open}
          onClose={() => setOpen(null)}
          onRefresh={onRefresh}
          onMessage={setMsg}
          onError={setErr}
        />
      )}
    </div>
  );
}

function ReconciliationForm({
  payments,
  expenditures,
  income,
  onClose,
  onDone,
  onError,
}: {
  payments: FinanceExpansionData["payments"];
  expenditures: FinanceExpansionData["expenditures"];
  income: FinanceExpansionData["income"];
  onClose: () => void;
  onDone: (m: string) => void;
  onError: (e: string) => void;
}) {
  const [ref, setRef] = useState(`REC-${Date.now().toString().slice(-6)}`);
  const [periodLabel, setPeriodLabel] = useState(new Date().toISOString().slice(0, 7));
  const [accountLabel, setAccountLabel] = useState("");
  const [statementBalance, setStatementBalance] = useState("");
  const [currency, setCurrency] = useState("MWK");
  const [depositsInTransit, setDepositsInTransit] = useState("");
  const [outstandingPayments, setOutstandingPayments] = useState("");
  const [adjustments, setAdjustments] = useState("");
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [busy, setBusy] = useState(false);

  // Auto-calculate recorded balance from actual records in the period.
  const recordedBalance = useMemo(() => {
    const inc = income
      .filter((i) => i.date_received.startsWith(periodLabel))
      .reduce((s, i) => s + i.amount_received, 0);
    const exp = expenditures
      .filter((e) => e.status !== "reversed" && e.transaction_date.startsWith(periodLabel))
      .reduce((s, e) => s + e.amount, 0);
    return inc - exp;
  }, [income, expenditures, periodLabel]);

  const submit = async () => {
    onError("");
    const stmt = Number(statementBalance);
    if (Number.isNaN(stmt)) {
      onError("Enter a valid statement balance.");
      return;
    }
    setBusy(true);
    try {
      const dit = Number(depositsInTransit) || 0;
      const op = Number(outstandingPayments) || 0;
      const adj = Number(adjustments) || 0;
      const difference = stmt + dit - op + adj - recordedBalance;
      const stmtPath = attachments[0]?.storagePath ?? null;
      const stmtName = attachments[0]?.name ?? null;
      const status = Math.abs(difference) < 0.01 ? "reconciled" : "variance";
      const sid = await resolveStaffId();
      const { error } = await (supabase as any).from("emis_reconciliations").insert({
        reconciliation_ref: ref.trim(),
        period_label: periodLabel,
        account_label: accountLabel.trim(),
        statement_balance: stmt,
        recorded_balance: recordedBalance,
        deposits_in_transit: dit,
        outstanding_payments: op,
        adjustments: adj,
        difference,
        currency,
        statement_storage_path: stmtPath,
        statement_name: stmtName,
        status,
        prepared_by_staff_id: sid,
      });
      if (error) throw error;
      onDone("Reconciliation created.");
    } catch (e: any) {
      onError(e?.message ?? "Could not create the reconciliation.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h3 className="font-bold text-foreground">New Reconciliation</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Reference" required>
              <input className={inputCls} value={ref} onChange={(e) => setRef(e.target.value)} />
            </Field>
            <Field label="Period (YYYY-MM)" required>
              <input
                className={inputCls}
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
                placeholder="2026-03"
              />
            </Field>
          </div>
          <Field label="Account / Bank">
            <input
              className={inputCls}
              value={accountLabel}
              onChange={(e) => setAccountLabel(e.target.value)}
              placeholder="e.g. National Bank — Main"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Statement Balance" required>
              <input
                className={inputCls}
                type="number"
                value={statementBalance}
                onChange={(e) => setStatementBalance(e.target.value)}
              />
            </Field>
            <Field label="Currency">
              <select
                className={inputCls}
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                <option value="MWK">MWK</option>
                <option value="USD">USD</option>
              </select>
            </Field>
          </div>
          <div className="rounded-lg bg-muted/40 p-3 text-sm">
            <p className="text-[11px] font-semibold uppercase text-muted-foreground">
              Recorded Balance (auto-calculated)
            </p>
            <p className="text-foreground mt-0.5 font-medium">
              {fmtMoney(recordedBalance, currency)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Income minus expenditure for {periodLabel || "this period"}, from actual records.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Deposits in Transit">
              <input
                className={inputCls}
                type="number"
                value={depositsInTransit}
                onChange={(e) => setDepositsInTransit(e.target.value)}
              />
            </Field>
            <Field label="Outstanding Payments">
              <input
                className={inputCls}
                type="number"
                value={outstandingPayments}
                onChange={(e) => setOutstandingPayments(e.target.value)}
              />
            </Field>
            <Field label="Adjustments">
              <input
                className={inputCls}
                type="number"
                value={adjustments}
                onChange={(e) => setAdjustments(e.target.value)}
              />
            </Field>
          </div>
          <div className="rounded-lg border border-border p-3 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase text-muted-foreground">
              Bank Statement Document
            </p>
            <TaskDocumentUploader
              attachments={attachments}
              onAttachmentsChange={setAttachments}
              folder="finance-reconciliation"
              compact
            />
          </div>
          <div className="flex gap-2 justify-end pt-2 border-t border-border">
            <SecondaryButton onClick={onClose} disabled={busy}>
              Cancel
            </SecondaryButton>
            <PrimaryButton onClick={submit} disabled={busy}>
              {busy ? "Saving…" : "Create Reconciliation"}
            </PrimaryButton>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReconciliationDetail({
  row,
  onClose,
  onRefresh,
  onMessage,
  onError,
}: {
  row: ReconciliationRow;
  onClose: () => void;
  onRefresh: () => void;
  onMessage: (m: string) => void;
  onError: (e: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const updateStatus = async (status: "in_review" | "reconciled" | "variance") => {
    setBusy(true);
    onError("");
    try {
      const { error } = await (supabase as any)
        .from("emis_reconciliations")
        .update({ status })
        .eq("id", row.id);
      if (error) throw error;
      onMessage(`Reconciliation ${row.reconciliation_ref} marked ${status.replace("_", " ")}.`);
      onRefresh();
      onClose();
    } catch (e: any) {
      onError(e?.message ?? "Could not update the reconciliation.");
    } finally {
      setBusy(false);
    }
  };

  const downloadStatement = async () => {
    if (!row.statement_storage_path) return;
    setDownloading(true);
    try {
      const { data, error } = await supabase.storage
        .from("emis-attachments")
        .createSignedUrl(row.statement_storage_path, 300);
      if (error || !data?.signedUrl) return;
      const a = document.createElement("a");
      a.href = data.signedUrl;
      a.download = row.statement_name ?? "statement";
      a.target = "_blank";
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h3 className="font-bold text-foreground">{row.reconciliation_ref}</h3>
            <p className="text-xs text-muted-foreground">
              {row.period_label} · {row.account_label}
            </p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <Detail
              label="Statement Balance"
              value={fmtMoney(row.statement_balance, row.currency)}
            />
            <Detail label="Recorded Balance" value={fmtMoney(row.recorded_balance, row.currency)} />
            <Detail
              label="Deposits in Transit"
              value={fmtMoney(row.deposits_in_transit, row.currency)}
            />
            <Detail
              label="Outstanding Payments"
              value={fmtMoney(row.outstanding_payments, row.currency)}
            />
            <Detail label="Adjustments" value={fmtMoney(row.adjustments, row.currency)} />
            <Detail label="Difference" value={fmtMoney(row.difference, row.currency)} />
          </div>
          {row.statement_storage_path && (
            <div className="rounded-lg border border-border p-3 flex items-center gap-2">
              <span className="text-primary">📄</span>
              <span className="truncate flex-1">{row.statement_name ?? "Bank statement"}</span>
              <button
                onClick={downloadStatement}
                disabled={downloading}
                className="text-xs font-semibold text-primary hover:underline disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5 inline" /> Download
              </button>
            </div>
          )}
          {row.notes && <p className="text-muted-foreground">{row.notes}</p>}
          <div className="flex flex-wrap gap-2 justify-end pt-2 border-t border-border">
            {row.status !== "reconciled" && (
              <PrimaryButton onClick={() => updateStatus("reconciled")} disabled={busy}>
                Mark Reconciled
              </PrimaryButton>
            )}
            {row.status !== "variance" && (
              <SecondaryButton onClick={() => updateStatus("variance")} disabled={busy}>
                Flag Variance
              </SecondaryButton>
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
      <p className="text-foreground mt-0.5">{value}</p>
    </div>
  );
}

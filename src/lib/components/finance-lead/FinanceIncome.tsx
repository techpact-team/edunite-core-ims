/**
 * FinanceIncome — organisational income management.
 *
 * Record income sources, grants, donations and other approved income: income
 * source, funding organisation, amount received, date received, related
 * project, funding period and supporting documentation.
 */
import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SectionCard, PrimaryButton, SecondaryButton, EmptyState, Field } from "../ui-primitives";
import { TrendingUp, Plus, X, RefreshCw, Search, Download } from "lucide-react";
import { TaskDocumentUploader } from "../staff/TaskDocumentUploader";
import type { TaskAttachment } from "../staff/use-task-attachments";
import type { FinanceExpansionData, IncomeRow } from "./FinanceExpansionShared";
import { fmtMoney, fmtDate, inputCls } from "./FinanceExpansionShared";

export function FinanceIncome({
  expansion,
  onRefresh,
  refreshing,
}: {
  expansion: FinanceExpansionData;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const { income } = expansion;
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<IncomeRow | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!search.trim()) return income;
    const q = search.toLowerCase();
    return income.filter(
      (i) =>
        i.income_ref.toLowerCase().includes(q) ||
        i.income_source.toLowerCase().includes(q) ||
        i.funding_organisation.toLowerCase().includes(q),
    );
  }, [income, search]);

  const total = income.reduce((s, i) => s + i.amount_received, 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-[22px] sm:text-[28px] font-bold text-foreground tracking-tight">
            Income Management
          </h1>
          <p className="text-[14px] text-muted-foreground mt-1">
            Record organisational income, grants, donations and approved income sources
          </p>
        </div>
        <div className="flex gap-2">
          <SecondaryButton onClick={onRefresh} disabled={refreshing}>
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
          </SecondaryButton>
          <PrimaryButton onClick={() => setShowForm(true)} icon={<Plus className="w-4 h-4" />}>
            Record Income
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-[13px] font-medium text-muted-foreground uppercase">
            Total Income Recorded
          </p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{fmtMoney(total)}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-[13px] font-medium text-muted-foreground uppercase">Income Records</p>
          <p className="text-2xl font-bold text-foreground mt-1">{income.length}</p>
        </div>
      </div>

      <div className="relative flex-1 max-w-xs">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search income…"
          className="w-full pl-8 pr-3 py-2 text-sm rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <SectionCard title="Income Records" icon={TrendingUp}>
          <EmptyState
            message="No income records yet"
            hint="Record grants, donations and other approved income sources with supporting documentation."
          />
        </SectionCard>
      ) : (
        <SectionCard
          title="Income Records"
          icon={TrendingUp}
          description={`${filtered.length} record(s)`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-muted-foreground border-b border-border">
                  <th className="py-2 pr-3 font-semibold">Reference</th>
                  <th className="py-2 pr-3 font-semibold">Source</th>
                  <th className="py-2 pr-3 font-semibold">Funding Organisation</th>
                  <th className="py-2 pr-3 font-semibold">Project</th>
                  <th className="py-2 pr-3 font-semibold">Date</th>
                  <th className="py-2 pr-3 font-semibold">Amount</th>
                  <th className="py-2 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((i) => (
                  <tr key={i.id} className="border-b border-border/60 hover:bg-muted/20">
                    <td className="py-2.5 pr-3 font-mono text-xs font-bold text-primary">
                      {i.income_ref}
                    </td>
                    <td className="py-2.5 pr-3">{i.income_source || "—"}</td>
                    <td className="py-2.5 pr-3">{i.funding_organisation || "—"}</td>
                    <td className="py-2.5 pr-3 text-muted-foreground">{i.project_code ?? "—"}</td>
                    <td className="py-2.5 pr-3 text-muted-foreground">
                      {fmtDate(i.date_received)}
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap font-medium text-emerald-600">
                      {fmtMoney(i.amount_received, i.currency)}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => setOpen(i)}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        View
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
        <IncomeForm
          onClose={() => setShowForm(false)}
          onDone={(m) => {
            setMsg(m);
            setShowForm(false);
            onRefresh();
          }}
          onError={setErr}
        />
      )}

      {open && <IncomeDetail row={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function IncomeForm({
  onClose,
  onDone,
  onError,
}: {
  onClose: () => void;
  onDone: (m: string) => void;
  onError: (e: string) => void;
}) {
  const [incomeRef, setIncomeRef] = useState(`INC-${Date.now().toString().slice(-6)}`);
  const [incomeSource, setIncomeSource] = useState("");
  const [fundingOrg, setFundingOrg] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("MWK");
  const [dateReceived, setDateReceived] = useState(new Date().toISOString().slice(0, 10));
  const [projectCode, setProjectCode] = useState("");
  const [fundingPeriod, setFundingPeriod] = useState("");
  const [notes, setNotes] = useState("");
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    onError("");
    const amt = Number(amount);
    if (!incomeRef.trim()) {
      onError("Income reference is required.");
      return;
    }
    if (!amt || Number.isNaN(amt)) {
      onError("Enter a valid amount.");
      return;
    }
    setBusy(true);
    try {
      const docs = attachments.map((a) => ({ name: a.name, storagePath: a.storagePath }));
      const { error } = await (supabase as any).from("emis_income_records").insert({
        income_ref: incomeRef.trim(),
        income_source: incomeSource.trim(),
        funding_organisation: fundingOrg.trim(),
        amount_received: amt,
        currency,
        date_received: dateReceived,
        project_code: projectCode.trim() || null,
        funding_period: fundingPeriod.trim(),
        notes: notes.trim(),
        supporting_documents: docs,
      });
      if (error) throw error;
      onDone("Income recorded.");
    } catch (e: any) {
      onError(e?.message ?? "Could not record the income.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h3 className="font-bold text-foreground">Record Income</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Income Reference" required>
              <input
                className={inputCls}
                value={incomeRef}
                onChange={(e) => setIncomeRef(e.target.value)}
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
          <Field label="Income Source">
            <input
              className={inputCls}
              value={incomeSource}
              onChange={(e) => setIncomeSource(e.target.value)}
              placeholder="e.g. Grant, Donation, Project Income"
            />
          </Field>
          <Field label="Funding Organisation">
            <input
              className={inputCls}
              value={fundingOrg}
              onChange={(e) => setFundingOrg(e.target.value)}
              placeholder="e.g. UNICEF, World Bank"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount Received" required>
              <input
                className={inputCls}
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </Field>
            <Field label="Date Received" required>
              <input
                className={inputCls}
                type="date"
                value={dateReceived}
                onChange={(e) => setDateReceived(e.target.value)}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Related Project">
              <input
                className={inputCls}
                value={projectCode}
                onChange={(e) => setProjectCode(e.target.value)}
                placeholder="e.g. EDU-2026"
              />
            </Field>
            <Field label="Funding Period">
              <input
                className={inputCls}
                value={fundingPeriod}
                onChange={(e) => setFundingPeriod(e.target.value)}
                placeholder="e.g. Jan–Dec 2026"
              />
            </Field>
          </div>
          <Field label="Notes">
            <textarea
              className={inputCls}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
          <div className="rounded-lg border border-border p-3 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase text-muted-foreground">
              Supporting Documentation
            </p>
            <TaskDocumentUploader
              attachments={attachments}
              onAttachmentsChange={setAttachments}
              folder="finance-income"
              compact
            />
          </div>
          <div className="flex gap-2 justify-end pt-2 border-t border-border">
            <SecondaryButton onClick={onClose} disabled={busy}>
              Cancel
            </SecondaryButton>
            <PrimaryButton onClick={submit} disabled={busy}>
              {busy ? "Saving…" : "Record Income"}
            </PrimaryButton>
          </div>
        </div>
      </div>
    </div>
  );
}

function IncomeDetail({ row, onClose }: { row: IncomeRow; onClose: () => void }) {
  const [downloading, setDownloading] = useState<string | null>(null);

  const downloadDoc = async (d: any) => {
    const path = d?.storagePath;
    if (!path) return;
    setDownloading(path);
    try {
      const { data, error } = await supabase.storage
        .from("emis-attachments")
        .createSignedUrl(path, 300);
      if (error || !data?.signedUrl) return;
      const a = document.createElement("a");
      a.href = data.signedUrl;
      a.download = d?.name ?? "document";
      a.target = "_blank";
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h3 className="font-bold text-foreground">{row.income_ref}</h3>
            <p className="text-xs text-muted-foreground">{fmtDate(row.date_received)}</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <Detail label="Income Source" value={row.income_source || "—"} />
            <Detail label="Funding Organisation" value={row.funding_organisation || "—"} />
            <Detail label="Amount" value={fmtMoney(row.amount_received, row.currency)} />
            <Detail label="Related Project" value={row.project_code ?? "—"} />
            <Detail label="Funding Period" value={row.funding_period || "—"} />
            <Detail label="Date Received" value={fmtDate(row.date_received)} />
          </div>
          {row.notes && (
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">Notes</p>
              <p className="text-foreground mt-0.5 whitespace-pre-wrap">{row.notes}</p>
            </div>
          )}
          {(row.supporting_documents?.length ?? 0) > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                Supporting Documentation
              </p>
              <ul className="space-y-1 mt-1">
                {(row.supporting_documents ?? []).map((d: any, i: number) => (
                  <li key={i} className="flex items-center gap-2 text-sm">
                    <span className="text-primary">📎</span>
                    <span className="truncate flex-1">{d.name ?? `document ${i + 1}`}</span>
                    {d.storagePath && (
                      <button
                        onClick={() => void downloadDoc(d)}
                        disabled={downloading === d.storagePath}
                        className="text-xs font-semibold text-primary hover:underline disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5 inline" /> Download
                      </button>
                    )}
                  </li>
                ))}
              </ul>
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
      <p className="text-foreground mt-0.5">{value}</p>
    </div>
  );
}

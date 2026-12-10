/**
 * FinanceExpenditure — comprehensive expenditure recording.
 *
 * Each expenditure records: transaction reference, date, department, project,
 * expense category, description, amount, payment method, payment reference,
 * supporting documents and responsible employee. Expenditure can be linked to
 * an existing requisition via linked_requisition_id (no duplicate records).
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
import { Wallet, Plus, X, RefreshCw, AlertCircle, Search, Download } from "lucide-react";
import { TaskDocumentUploader } from "../staff/TaskDocumentUploader";
import type { TaskAttachment } from "../staff/use-task-attachments";
import type { FinanceExpansionData, ExpenditureRow } from "./FinanceExpansionShared";
import { fmtMoney, fmtDate, inputCls } from "./FinanceExpansionShared";

export function FinanceExpenditure({
  expansion,
  onRefresh,
  refreshing,
}: {
  expansion: FinanceExpansionData;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const { expenditures, departments, staff } = expansion;
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [open, setOpen] = useState<ExpenditureRow | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return expenditures.filter((e) => {
      if (deptFilter !== "all" && e.department_code !== deptFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !e.transaction_ref.toLowerCase().includes(q) &&
          !e.description.toLowerCase().includes(q) &&
          !e.expense_category.toLowerCase().includes(q)
        )
          return false;
      }
      return true;
    });
  }, [expenditures, deptFilter, search]);

  const total = filtered.filter((e) => e.status !== "reversed").reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-[22px] sm:text-[28px] font-bold text-foreground tracking-tight">
            Expenditure Management
          </h1>
          <p className="text-[14px] text-muted-foreground mt-1">
            Record and track organisational expenditure by department, project and category
          </p>
        </div>
        <div className="flex gap-2">
          <SecondaryButton onClick={onRefresh} disabled={refreshing}>
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
          </SecondaryButton>
          <PrimaryButton onClick={() => setShowForm(true)} icon={<Plus className="w-4 h-4" />}>
            Record Expenditure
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
          <p className="text-[13px] font-medium text-muted-foreground uppercase">
            Total Expenditure
          </p>
          <p className="text-2xl font-bold text-foreground mt-1">{fmtMoney(total)}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-[13px] font-medium text-muted-foreground uppercase">Transactions</p>
          <p className="text-2xl font-bold text-foreground mt-1">{filtered.length}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-[13px] font-medium text-muted-foreground uppercase">Pending</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">
            {filtered.filter((e) => e.status === "pending").length}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search transactions…"
            className="w-full pl-8 pr-3 py-2 text-sm rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
        >
          <option value="all">All departments</option>
          {departments.map((d) => (
            <option key={d.code} value={d.code}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <SectionCard title="Expenditure Records" icon={Wallet}>
          <EmptyState
            message="No expenditure records match your filters"
            hint="Record organisational expenditure with transaction references, departments, projects and supporting documents."
          />
        </SectionCard>
      ) : (
        <SectionCard
          title="Expenditure Records"
          icon={Wallet}
          description={`${filtered.length} record(s)`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-muted-foreground border-b border-border">
                  <th className="py-2 pr-3 font-semibold">Reference</th>
                  <th className="py-2 pr-3 font-semibold">Date</th>
                  <th className="py-2 pr-3 font-semibold">Department</th>
                  <th className="py-2 pr-3 font-semibold">Category</th>
                  <th className="py-2 pr-3 font-semibold">Description</th>
                  <th className="py-2 pr-3 font-semibold">Amount</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((e) => {
                  const deptName = e.department_code
                    ? (departments.find((d) => d.code === e.department_code)?.name ??
                      e.department_code)
                    : "—";
                  return (
                    <tr key={e.id} className="border-b border-border/60 hover:bg-muted/20">
                      <td className="py-2.5 pr-3 font-mono text-xs font-bold text-primary">
                        {e.transaction_ref}
                      </td>
                      <td className="py-2.5 pr-3 text-muted-foreground">
                        {fmtDate(e.transaction_date)}
                      </td>
                      <td className="py-2.5 pr-3">{deptName}</td>
                      <td className="py-2.5 pr-3">{e.expense_category || "—"}</td>
                      <td className="py-2.5 pr-3 max-w-[200px] truncate">{e.description || "—"}</td>
                      <td className="py-2.5 pr-3 whitespace-nowrap font-medium">
                        {fmtMoney(e.amount, e.currency)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusBadge status={e.status} className="text-[11px] !px-2 !py-0.5" />
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          onClick={() => setOpen(e)}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {showForm && (
        <ExpenditureForm
          departments={departments}
          staff={staff}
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
        <ExpenditureDetail
          row={open}
          departments={departments}
          staff={staff}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}

function ExpenditureForm({
  departments,
  staff,
  onClose,
  onDone,
  onError,
}: {
  departments: { code: string; name: string }[];
  staff: { staff_id: string; full_name: string }[];
  onClose: () => void;
  onDone: (m: string) => void;
  onError: (e: string) => void;
}) {
  const [transactionRef, setTransactionRef] = useState(`EXP-${Date.now().toString().slice(-6)}`);
  const [transactionDate, setTransactionDate] = useState(new Date().toISOString().slice(0, 10));
  const [departmentCode, setDepartmentCode] = useState("");
  const [projectCode, setProjectCode] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("MWK");
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [paymentReference, setPaymentReference] = useState("");
  const [responsibleStaffId, setResponsibleStaffId] = useState("");
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    onError("");
    const amt = Number(amount);
    if (!transactionRef.trim()) {
      onError("Transaction reference is required.");
      return;
    }
    if (!amt || Number.isNaN(amt)) {
      onError("Enter a valid amount.");
      return;
    }
    setBusy(true);
    try {
      const docs = attachments.map((a) => ({ name: a.name, storagePath: a.storagePath }));
      const { error } = await (supabase as any).from("emis_expenditures").insert({
        transaction_ref: transactionRef.trim(),
        transaction_date: transactionDate,
        department_code: departmentCode || null,
        project_code: projectCode.trim() || null,
        expense_category: expenseCategory.trim(),
        description: description.trim(),
        amount: amt,
        currency,
        payment_method: paymentMethod,
        payment_reference: paymentReference.trim(),
        responsible_staff_id: responsibleStaffId || null,
        supporting_documents: docs,
        status: "recorded",
      });
      if (error) throw error;
      onDone("Expenditure recorded.");
    } catch (e: any) {
      onError(e?.message ?? "Could not record the expenditure.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h3 className="font-bold text-foreground">Record Expenditure</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Transaction Reference" required>
              <input
                className={inputCls}
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
              />
            </Field>
            <Field label="Transaction Date" required>
              <input
                className={inputCls}
                type="date"
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Department">
              <select
                className={inputCls}
                value={departmentCode}
                onChange={(e) => setDepartmentCode(e.target.value)}
              >
                <option value="">—</option>
                {departments.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Project / Programme">
              <input
                className={inputCls}
                value={projectCode}
                onChange={(e) => setProjectCode(e.target.value)}
                placeholder="e.g. EDU-2026"
              />
            </Field>
          </div>
          <Field label="Expense Category">
            <input
              className={inputCls}
              value={expenseCategory}
              onChange={(e) => setExpenseCategory(e.target.value)}
              placeholder="e.g. Personnel, Travel, Supplies"
            />
          </Field>
          <Field label="Description">
            <textarea
              className={inputCls}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount" required>
              <input
                className={inputCls}
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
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
          <div className="grid grid-cols-2 gap-3">
            <Field label="Payment Method">
              <select
                className={inputCls}
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option>Bank Transfer</option>
                <option>Cheque</option>
                <option>Mobile Money</option>
                <option>Cash</option>
                <option>Card</option>
              </select>
            </Field>
            <Field label="Payment Reference">
              <input
                className={inputCls}
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Responsible Employee">
            <select
              className={inputCls}
              value={responsibleStaffId}
              onChange={(e) => setResponsibleStaffId(e.target.value)}
            >
              <option value="">—</option>
              {staff.map((s) => (
                <option key={s.staff_id} value={s.staff_id}>
                  {s.full_name}
                </option>
              ))}
            </select>
          </Field>
          <div className="rounded-lg border border-border p-3 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase text-muted-foreground">
              Supporting Documents
            </p>
            <TaskDocumentUploader
              attachments={attachments}
              onAttachmentsChange={setAttachments}
              folder="finance-expenditure"
              compact
            />
          </div>
          <div className="flex gap-2 justify-end pt-2 border-t border-border">
            <SecondaryButton onClick={onClose} disabled={busy}>
              Cancel
            </SecondaryButton>
            <PrimaryButton onClick={submit} disabled={busy}>
              {busy ? "Saving…" : "Record Expenditure"}
            </PrimaryButton>
          </div>
        </div>
      </div>
    </div>
  );
}

function ExpenditureDetail({
  row,
  departments,
  staff,
  onClose,
}: {
  row: ExpenditureRow;
  departments: { code: string; name: string }[];
  staff: { staff_id: string; full_name: string }[];
  onClose: () => void;
}) {
  const [downloading, setDownloading] = useState<string | null>(null);
  const deptName = row.department_code
    ? (departments.find((d) => d.code === row.department_code)?.name ?? row.department_code)
    : "—";
  const responsible = row.responsible_staff_id
    ? (staff.find((s) => s.staff_id === row.responsible_staff_id)?.full_name ?? "—")
    : "—";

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
            <h3 className="font-bold text-foreground">{row.transaction_ref}</h3>
            <p className="text-xs text-muted-foreground">{fmtDate(row.transaction_date)}</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <Detail label="Department" value={deptName} />
            <Detail label="Project" value={row.project_code ?? "—"} />
            <Detail label="Category" value={row.expense_category || "—"} />
            <Detail label="Amount" value={fmtMoney(row.amount, row.currency)} />
            <Detail label="Payment Method" value={row.payment_method || "—"} />
            <Detail label="Payment Reference" value={row.payment_reference || "—"} />
            <Detail label="Responsible" value={responsible} />
            <Detail label="Status" value={row.status} />
          </div>
          {row.description && (
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                Description
              </p>
              <p className="text-foreground mt-0.5 whitespace-pre-wrap">{row.description}</p>
            </div>
          )}
          {(row.supporting_documents?.length ?? 0) > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                Supporting Documents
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

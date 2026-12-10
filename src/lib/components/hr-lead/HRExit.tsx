/**
 * Employee Exit Management — resignation submissions, termination records,
 * exit interviews, asset clearance, outstanding organisational responsibilities,
 * final HR clearance, and employment-history preservation. Uses public.emis_exits.
 */
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  SubTabs,
  StatusBadge,
  EmptyState,
  PrimaryButton,
  SecondaryButton,
  Field,
} from "../ui-primitives";
import { HRHeader, fmtDate, inputCls, labelCls, type HRStaffRow } from "./hrShared";
import { type ExitRow, prettyLabel } from "./hrPeopleShared";
import { AlertCircle, CheckCircle2 } from "lucide-react";

const TABS = [
  { id: "open", label: "Open Exits" },
  { id: "completed", label: "Cleared" },
  { id: "create", label: "Record Exit" },
];

const EXIT_TYPES = ["resignation", "termination", "contract_expiry", "retirement"];
const CLEARANCE_STATUS = ["pending", "cleared", "outstanding"];
const FINAL_STATUS = ["pending", "cleared", "denied"];

export function HRExit({
  data,
  onRefresh,
  refreshing,
}: {
  data: { staff: HRStaffRow[] };
  onNavigate: (v: any) => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [tab, setTab] = useState<string>("open");
  const [rows, setRows] = useState<ExitRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ExitRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: r } = await supabase
      .from("emis_exits")
      .select("*")
      .order("created_at", { ascending: false });
    setRows((r as ExitRow[]) ?? []);
    setLoading(false);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const name = (id: string) => data.staff.find((s) => s.staff_id === id)?.full_name ?? id;

  if (selected) {
    return (
      <ExitDetail
        row={selected}
        name={name}
        onBack={() => setSelected(null)}
        onRefresh={() => {
          void load();
          onRefresh();
        }}
      />
    );
  }

  const open = rows.filter((r) => r.final_clearance_status !== "cleared");
  const completed = rows.filter((r) => r.final_clearance_status === "cleared");
  const current = tab === "completed" ? completed : tab === "open" ? open : [];

  return (
    <div className="space-y-4">
      <HRHeader
        title="Employee Exit Management"
        description="Resignations, terminations, clearance and final HR sign-off."
        onRefresh={onRefresh}
        refreshing={refreshing}
      />
      <SubTabs tabs={TABS} active={tab} onChange={setTab} />
      {tab === "create" ? (
        <CreateExit
          staff={data.staff}
          onSaved={() => {
            setTab("open");
            void load();
            onRefresh();
          }}
        />
      ) : loading ? (
        <p className="text-sm text-muted-foreground text-center py-6">Loading…</p>
      ) : current.length === 0 ? (
        <EmptyState
          message={tab === "completed" ? "No cleared exits" : "No open exits"}
          hint="Record an employee separation to begin."
        />
      ) : (
        <div className="border border-border rounded-xl bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="text-left font-semibold px-4 py-3">Employee</th>
                <th className="text-left font-semibold px-4 py-3">Type</th>
                <th className="text-left font-semibold px-4 py-3">Submitted</th>
                <th className="text-left font-semibold px-4 py-3">Last Day</th>
                <th className="text-left font-semibold px-4 py-3">Asset</th>
                <th className="text-left font-semibold px-4 py-3">Final</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {current.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => setSelected(r)}
                  className="cursor-pointer hover:bg-muted/30"
                >
                  <td className="px-4 py-3 font-medium text-foreground">{name(r.staff_id)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{prettyLabel(r.exit_type)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{fmtDate(r.submission_date)}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {fmtDate(r.last_working_date)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={prettyLabel(r.asset_clearance_status)} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={prettyLabel(r.final_clearance_status)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CreateExit({ staff, onSaved }: { staff: HRStaffRow[]; onSaved: () => void }) {
  const [staffId, setStaffId] = useState(staff[0]?.staff_id ?? "");
  const [exitType, setExitType] = useState(EXIT_TYPES[0] ?? "resignation");
  const [submissionDate, setSubmissionDate] = useState(new Date().toISOString().slice(0, 10));
  const [lastWorkingDate, setLastWorkingDate] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null);
    if (!staffId) {
      setErr("Select an employee.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.from("emis_exits").insert({
        staff_id: staffId,
        exit_type: exitType,
        submission_date: submissionDate,
        last_working_date: lastWorkingDate || null,
        reason,
      });
      if (error) throw error;
      onSaved();
    } catch (e: any) {
      setErr(e?.message ?? "Could not record the exit.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3 max-w-2xl">
      <h3 className="text-sm font-bold text-foreground">Record Employee Exit</h3>
      {err && (
        <p className="text-sm text-destructive flex items-start gap-1.5">
          <AlertCircle className="w-4 h-4 mt-0.5" />
          {err}
        </p>
      )}
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Employee">
          <select className={inputCls} value={staffId} onChange={(e) => setStaffId(e.target.value)}>
            {staff.map((s) => (
              <option key={s.staff_id} value={s.staff_id}>
                {s.full_name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Exit Type">
          <select
            className={inputCls}
            value={exitType}
            onChange={(e) => setExitType(e.target.value)}
          >
            {EXIT_TYPES.map((t) => (
              <option key={t} value={t}>
                {prettyLabel(t)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Submission Date">
          <input
            type="date"
            className={inputCls}
            value={submissionDate}
            onChange={(e) => setSubmissionDate(e.target.value)}
          />
        </Field>
        <Field label="Last Working Date">
          <input
            type="date"
            className={inputCls}
            value={lastWorkingDate}
            onChange={(e) => setLastWorkingDate(e.target.value)}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Reason / Notes">
            <textarea
              rows={3}
              className={inputCls}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
        </div>
      </div>
      <PrimaryButton onClick={submit} disabled={busy}>
        {busy ? "Recording…" : "Record exit"}
      </PrimaryButton>
    </div>
  );
}

function ExitDetail({
  row,
  name,
  onBack,
  onRefresh,
}: {
  row: ExitRow;
  name: (id: string) => string;
  onBack: () => void;
  onRefresh: () => void;
}) {
  const [form, setForm] = useState<any>(row);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const save = async () => {
    setErr(null);
    setMsg(null);
    setBusy(true);
    try {
      const { error } = await supabase
        .from("emis_exits")
        .update({
          last_working_date: form.last_working_date || null,
          reason: form.reason,
          asset_clearance_status: form.asset_clearance_status,
          outstanding_responsibilities: form.outstanding_responsibilities,
          final_clearance_status: form.final_clearance_status,
          final_clearance_date: form.final_clearance_date || null,
          exit_interview: form.exit_interview ?? {},
        })
        .eq("id", row.id);
      if (error) throw error;
      setMsg("Exit record updated.");
      onRefresh();
    } catch (e: any) {
      setErr(e?.message ?? "Could not save.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-sm text-muted-foreground hover:text-foreground">
        ← Back to exits
      </button>
      <HRHeader
        title={`${name(row.staff_id)} — ${prettyLabel(row.exit_type)}`}
        description={`Submitted ${fmtDate(row.submission_date)}`}
      />
      {err && <p className="text-sm text-destructive">{err}</p>}
      {msg && (
        <p className="text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" />
          {msg}
        </p>
      )}
      <div className="bg-card border border-border rounded-xl p-4 space-y-3 max-w-3xl">
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Last Working Date">
            <input
              type="date"
              className={inputCls}
              value={form.last_working_date ?? ""}
              onChange={(e) => setForm({ ...form, last_working_date: e.target.value })}
            />
          </Field>
          <Field label="Asset Clearance">
            <select
              className={inputCls}
              value={form.asset_clearance_status ?? "pending"}
              onChange={(e) => setForm({ ...form, asset_clearance_status: e.target.value })}
            >
              {CLEARANCE_STATUS.map((s) => (
                <option key={s} value={s}>
                  {prettyLabel(s)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Final Clearance">
            <select
              className={inputCls}
              value={form.final_clearance_status ?? "pending"}
              onChange={(e) => setForm({ ...form, final_clearance_status: e.target.value })}
            >
              {FINAL_STATUS.map((s) => (
                <option key={s} value={s}>
                  {prettyLabel(s)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Final Clearance Date">
            <input
              type="date"
              className={inputCls}
              value={form.final_clearance_date ?? ""}
              onChange={(e) => setForm({ ...form, final_clearance_date: e.target.value })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Reason">
              <textarea
                rows={2}
                className={inputCls}
                value={form.reason ?? ""}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Outstanding Responsibilities">
              <textarea
                rows={2}
                className={inputCls}
                value={form.outstanding_responsibilities ?? ""}
                onChange={(e) => setForm({ ...form, outstanding_responsibilities: e.target.value })}
              />
            </Field>
          </div>
        </div>
        <div className="flex gap-2 pt-1">
          <SecondaryButton onClick={onBack}>Cancel</SecondaryButton>
          <PrimaryButton onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save exit record"}
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

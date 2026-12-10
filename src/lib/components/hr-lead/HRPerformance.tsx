/**
 * Performance Management — HR and authorised supervisors create appraisal
 * periods, assign objectives, record achievements, evaluate performance,
 * provide feedback, record improvement areas, set development objectives,
 * and maintain appraisal history. Uses public.emis_appraisals.
 */
import { useEffect, useState, useMemo, useCallback } from "react";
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
import { type AppraisalRow, APPRAISAL_STATUS, RATING_OPTIONS, prettyLabel } from "./hrPeopleShared";
import { AlertCircle, CheckCircle2, Plus, Target, Star } from "lucide-react";

const TABS = [
  { id: "list", label: "Appraisals" },
  { id: "create", label: "New Appraisal" },
];

export function HRPerformance({
  data,
  onRefresh,
  refreshing,
}: {
  data: { staff: HRStaffRow[] };
  onNavigate: (v: any) => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [tab, setTab] = useState<string>("list");
  const [appraisals, setAppraisals] = useState<AppraisalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AppraisalRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: rows } = await supabase
      .from("emis_appraisals")
      .select("*")
      .order("created_at", { ascending: false });
    setAppraisals((rows as AppraisalRow[]) ?? []);
    setLoading(false);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const name = (id: string | null) =>
    data.staff.find((s) => s.staff_id === id)?.full_name ?? id ?? "—";

  if (selected) {
    return (
      <AppraisalDetail
        appraisal={selected}
        name={name}
        staff={data.staff}
        onBack={() => setSelected(null)}
        onRefresh={() => {
          void load();
          onRefresh();
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <HRHeader
        title="Performance Management"
        description="Appraisal periods, objectives, evaluation and feedback."
        onRefresh={onRefresh}
        refreshing={refreshing}
      />
      <SubTabs tabs={TABS} active={tab} onChange={setTab} />
      {tab === "list" &&
        (loading ? (
          <p className="text-sm text-muted-foreground text-center py-6">Loading…</p>
        ) : appraisals.length === 0 ? (
          <EmptyState message="No appraisals yet" hint="Create an appraisal period to begin." />
        ) : (
          <div className="border border-border rounded-xl bg-card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Employee</th>
                  <th className="text-left font-semibold px-4 py-3">Period</th>
                  <th className="text-left font-semibold px-4 py-3">Supervisor</th>
                  <th className="text-left font-semibold px-4 py-3">Status</th>
                  <th className="text-left font-semibold px-4 py-3">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {appraisals.map((a) => (
                  <tr
                    key={a.id}
                    onClick={() => setSelected(a)}
                    className="cursor-pointer hover:bg-muted/30"
                  >
                    <td className="px-4 py-3 font-medium text-foreground">{name(a.staff_id)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{a.period_label}</td>
                    <td className="px-4 py-3 text-muted-foreground">{name(a.supervisor_id)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={prettyLabel(a.status)} />
                    </td>
                    <td className="px-4 py-3">{a.rating ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      {tab === "create" && (
        <CreateAppraisal
          staff={data.staff}
          onSaved={() => {
            setTab("list");
            void load();
            onRefresh();
          }}
        />
      )}
    </div>
  );
}

function CreateAppraisal({ staff, onSaved }: { staff: HRStaffRow[]; onSaved: () => void }) {
  const [staffId, setStaffId] = useState(staff[0]?.staff_id ?? "");
  const [label, setLabel] = useState(
    `Q${Math.ceil((new Date().getMonth() + 1) / 3)} ${new Date().getFullYear()}`,
  );
  const [start, setStart] = useState(
    new Date(new Date().getFullYear(), Math.floor(new Date().getMonth() / 3) * 3, 1)
      .toISOString()
      .slice(0, 10),
  );
  const [end, setEnd] = useState(new Date().toISOString().slice(0, 10));
  const [supervisor, setSupervisor] = useState("");
  const [objectives, setObjectives] = useState<string[]>([""]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null);
    if (!staffId || !label.trim() || !start || !end) {
      setErr("Employee, period label and dates are required.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.from("emis_appraisals").insert({
        staff_id: staffId,
        period_label: label.trim(),
        period_start: start,
        period_end: end,
        status: "objectives_set",
        supervisor_id: supervisor || null,
        objectives: objectives.filter((o) => o.trim()),
      });
      if (error) throw error;
      onSaved();
    } catch (e: any) {
      setErr(e?.message ?? "Could not create the appraisal.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3 max-w-2xl">
      <h3 className="text-sm font-bold text-foreground">New Appraisal Period</h3>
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
        <Field label="Supervisor">
          <select
            className={inputCls}
            value={supervisor}
            onChange={(e) => setSupervisor(e.target.value)}
          >
            <option value="">—</option>
            {staff.map((s) => (
              <option key={s.staff_id} value={s.staff_id}>
                {s.full_name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Period Label">
          <input className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Start">
            <input
              type="date"
              className={inputCls}
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </Field>
          <Field label="End">
            <input
              type="date"
              className={inputCls}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </Field>
        </div>
      </div>
      <div className="space-y-2">
        <span className={labelCls}>Performance Objectives</span>
        {objectives.map((o, i) => (
          <div key={i} className="flex gap-2">
            <input
              className={inputCls}
              value={o}
              onChange={(e) =>
                setObjectives(objectives.map((x, idx) => (idx === i ? e.target.value : x)))
              }
              placeholder={`Objective ${i + 1}`}
            />
            <button
              onClick={() => setObjectives(objectives.filter((_, idx) => idx !== i))}
              className="text-destructive text-xs px-2"
            >
              ✕
            </button>
          </div>
        ))}
        <SecondaryButton onClick={() => setObjectives([...objectives, ""])}>
          <Plus className="w-3.5 h-3.5" /> Add objective
        </SecondaryButton>
      </div>
      <PrimaryButton onClick={submit} disabled={busy}>
        {busy ? "Creating…" : "Create appraisal"}
      </PrimaryButton>
    </div>
  );
}

function AppraisalDetail({
  appraisal,
  name,
  staff,
  onBack,
  onRefresh,
}: {
  appraisal: AppraisalRow;
  name: (id: string | null) => string;
  staff: HRStaffRow[];
  onBack: () => void;
  onRefresh: () => void;
}) {
  const [form, setForm] = useState<any>(appraisal);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const save = async () => {
    setErr(null);
    setMsg(null);
    setBusy(true);
    try {
      const { error } = await supabase
        .from("emis_appraisals")
        .update({
          achievements: form.achievements,
          evaluation: form.evaluation,
          supervisor_feedback: form.supervisor_feedback,
          improvement_areas: form.improvement_areas,
          development_objectives: form.development_objectives ?? [],
          rating: form.rating || null,
          status: form.status,
        })
        .eq("id", appraisal.id);
      if (error) throw error;
      setMsg("Appraisal updated.");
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
        ← Back to appraisals
      </button>
      <HRHeader
        title={`${name(appraisal.staff_id)} — ${appraisal.period_label}`}
        description={`${fmtDate(appraisal.period_start)} – ${fmtDate(appraisal.period_end)}`}
      />
      {err && <p className="text-sm text-destructive">{err}</p>}
      {msg && (
        <p className="text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" />
          {msg}
        </p>
      )}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Target className="w-4 h-4" /> Objectives
          </h3>
          {(appraisal.objectives ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No objectives set.</p>
          ) : (
            <ul className="list-disc list-inside text-sm space-y-1 text-foreground">
              {(appraisal.objectives as string[]).map((o, i) => (
                <li key={i}>{o}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Star className="w-4 h-4" /> Evaluation
          </h3>
          <Field label="Achievements">
            <textarea
              rows={3}
              className={inputCls}
              value={form.achievements ?? ""}
              onChange={(e) => setForm({ ...form, achievements: e.target.value })}
            />
          </Field>
          <Field label="Evaluation">
            <textarea
              rows={3}
              className={inputCls}
              value={form.evaluation ?? ""}
              onChange={(e) => setForm({ ...form, evaluation: e.target.value })}
            />
          </Field>
          <Field label="Supervisor Feedback">
            <textarea
              rows={3}
              className={inputCls}
              value={form.supervisor_feedback ?? ""}
              onChange={(e) => setForm({ ...form, supervisor_feedback: e.target.value })}
            />
          </Field>
          <Field label="Areas for Improvement">
            <textarea
              rows={2}
              className={inputCls}
              value={form.improvement_areas ?? ""}
              onChange={(e) => setForm({ ...form, improvement_areas: e.target.value })}
            />
          </Field>
          <Field label="Rating">
            <select
              className={inputCls}
              value={form.rating ?? ""}
              onChange={(e) => setForm({ ...form, rating: e.target.value })}
            >
              <option value="">—</option>
              {RATING_OPTIONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select
              className={inputCls}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {APPRAISAL_STATUS.map((s) => (
                <option key={s} value={s}>
                  {prettyLabel(s)}
                </option>
              ))}
            </select>
          </Field>
          <PrimaryButton onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save appraisal"}
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

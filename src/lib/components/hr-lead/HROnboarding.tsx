/**
 * Employee Onboarding — structured workflow:
 * Recruitment/Selection → Appointment → Documentation → Orientation →
 * Department Assignment → Supervisor Assignment → Onboarding Completion.
 * Uses public.emis_onboarding.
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
  ProgressSteps,
} from "../ui-primitives";
import { HRHeader, fmtDate, inputCls, labelCls, type HRStaffRow } from "./hrShared";
import { type OnboardingRow, ONBOARDING_STAGES, prettyLabel } from "./hrPeopleShared";
import { AlertCircle, CheckCircle2, Plus, UserPlus } from "lucide-react";

const TABS = [
  { id: "active", label: "In Progress" },
  { id: "completed", label: "Completed" },
  { id: "create", label: "Start Onboarding" },
];

export function HROnboarding({
  data,
  onRefresh,
  refreshing,
}: {
  data: { staff: HRStaffRow[] };
  onNavigate: (v: any) => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [tab, setTab] = useState<string>("active");
  const [rows, setRows] = useState<OnboardingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<OnboardingRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: r } = await supabase
      .from("emis_onboarding")
      .select("*")
      .order("created_at", { ascending: false });
    setRows((r as OnboardingRow[]) ?? []);
    setLoading(false);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const name = (id: string) => data.staff.find((s) => s.staff_id === id)?.full_name ?? id;
  const active = rows.filter((r) => r.status !== "completed");
  const completed = rows.filter((r) => r.status === "completed");

  if (selected) {
    return (
      <OnboardingDetail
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

  const current = tab === "completed" ? completed : tab === "active" ? active : [];

  return (
    <div className="space-y-4">
      <HRHeader
        title="Employee Onboarding"
        description="Structured onboarding workflow from recruitment to completion."
        onRefresh={onRefresh}
        refreshing={refreshing}
      />
      <SubTabs tabs={TABS} active={tab} onChange={setTab} />
      {tab === "create" ? (
        <CreateOnboarding
          staff={data.staff}
          onSaved={() => {
            setTab("active");
            void load();
            onRefresh();
          }}
        />
      ) : loading ? (
        <p className="text-sm text-muted-foreground text-center py-6">Loading…</p>
      ) : current.length === 0 ? (
        <EmptyState
          message={tab === "completed" ? "No completed onboardings" : "No active onboardings"}
          hint="Start onboarding a new employee."
        />
      ) : (
        <div className="space-y-3">
          {current.map((r) => {
            const stageIdx = ONBOARDING_STAGES.indexOf(r.stage as any);
            return (
              <div
                key={r.id}
                onClick={() => setSelected(r)}
                className="bg-card border border-border rounded-xl p-4 cursor-pointer hover:border-primary/40 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-foreground">{name(r.staff_id)}</p>
                    <p className="text-sm text-muted-foreground">Started {fmtDate(r.created_at)}</p>
                  </div>
                  <StatusBadge status={prettyLabel(r.status)} />
                </div>
                <ProgressSteps
                  steps={ONBOARDING_STAGES.map((s) => prettyLabel(s))}
                  currentIndex={stageIdx}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CreateOnboarding({ staff, onSaved }: { staff: HRStaffRow[]; onSaved: () => void }) {
  const [staffId, setStaffId] = useState(staff[0]?.staff_id ?? "");
  const [notes, setNotes] = useState("");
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
      const today = new Date().toISOString().slice(0, 10);
      const { error } = await supabase.from("emis_onboarding").insert({
        staff_id: staffId,
        stage: "recruitment",
        recruitment_date: today,
        notes,
        status: "in_progress",
      });
      if (error) throw error;
      onSaved();
    } catch (e: any) {
      setErr(e?.message ?? "Could not start onboarding.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3 max-w-lg">
      <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
        <UserPlus className="w-4 h-4" /> Start Onboarding
      </h3>
      {err && (
        <p className="text-sm text-destructive flex items-start gap-1.5">
          <AlertCircle className="w-4 h-4 mt-0.5" />
          {err}
        </p>
      )}
      <Field label="Employee">
        <select className={inputCls} value={staffId} onChange={(e) => setStaffId(e.target.value)}>
          {staff.map((s) => (
            <option key={s.staff_id} value={s.staff_id}>
              {s.full_name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Notes">
        <textarea
          rows={2}
          className={inputCls}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </Field>
      <PrimaryButton onClick={submit} disabled={busy}>
        {busy ? "Starting…" : "Start onboarding"}
      </PrimaryButton>
    </div>
  );
}

function OnboardingDetail({
  row,
  name,
  onBack,
  onRefresh,
}: {
  row: OnboardingRow;
  name: (id: string) => string;
  onBack: () => void;
  onRefresh: () => void;
}) {
  const [form, setForm] = useState<OnboardingRow>(row);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const stageIdx = ONBOARDING_STAGES.indexOf(form.stage as any);
  const advance = async () => {
    setErr(null);
    setMsg(null);
    setBusy(true);
    try {
      const nextIdx = Math.min(stageIdx + 1, ONBOARDING_STAGES.length - 1);
      const nextStage = ONBOARDING_STAGES[nextIdx];
      if (!nextStage) return;
      const patch: any = { stage: nextStage };
      const today = new Date().toISOString().slice(0, 10);
      const dateMap: Record<string, string> = {
        appointment: "appointment_date",
        documentation: "documentation_date",
        orientation: "orientation_date",
        department_assignment: "department_assignment_date",
        supervisor_assignment: "supervisor_assignment_date",
        completed: "completion_date",
      };
      if (dateMap[nextStage]) patch[dateMap[nextStage]] = today;
      if (nextStage === "completed") patch.status = "completed";
      const { error } = await supabase.from("emis_onboarding").update(patch).eq("id", row.id);
      if (error) throw error;
      setForm({ ...form, ...patch });
      setMsg(`Advanced to ${prettyLabel(nextStage)}.`);
      onRefresh();
    } catch (e: any) {
      setErr(e?.message ?? "Could not advance.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-sm text-muted-foreground hover:text-foreground">
        ← Back
      </button>
      <HRHeader
        title={`${name(row.staff_id)} — Onboarding`}
        description={`Stage: ${prettyLabel(form.stage)}`}
      />
      {err && <p className="text-sm text-destructive">{err}</p>}
      {msg && (
        <p className="text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" />
          {msg}
        </p>
      )}
      <ProgressSteps steps={ONBOARDING_STAGES.map((s) => prettyLabel(s))} currentIndex={stageIdx} />
      <div className="bg-card border border-border rounded-xl p-4 space-y-2 text-sm">
        <div className="grid sm:grid-cols-2 gap-2">
          <Read label="Recruitment" v={fmtDate(form.recruitment_date)} />
          <Read label="Appointment" v={fmtDate(form.appointment_date)} />
          <Read label="Documentation" v={fmtDate(form.documentation_date)} />
          <Read label="Orientation" v={fmtDate(form.orientation_date)} />
          <Read label="Department Assignment" v={fmtDate(form.department_assignment_date)} />
          <Read label="Supervisor Assignment" v={fmtDate(form.supervisor_assignment_date)} />
          <Read label="Completion" v={fmtDate(form.completion_date)} />
        </div>
        <Field label="Notes">
          <textarea
            rows={2}
            className={inputCls}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </Field>
        <div className="flex gap-2">
          <PrimaryButton onClick={advance} disabled={busy || form.stage === "completed"}>
            {form.stage === "completed"
              ? "Completed"
              : busy
                ? "Advancing…"
                : "Advance to next stage"}
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

function Read({ label, v }: { label: string; v: string }) {
  return (
    <div>
      <p className={labelCls}>{label}</p>
      <p className="text-foreground">{v}</p>
    </div>
  );
}

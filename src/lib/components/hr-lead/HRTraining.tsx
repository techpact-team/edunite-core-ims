/**
 * Staff Training Management — training programmes, training records,
 * attendance, certificates, professional development plans and training
 * history. Uses public.emis_training_programmes, emis_training_records and
 * emis_development_plans.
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
import {
  type TrainingProgrammeRow,
  type TrainingRecordRow,
  type DevelopmentPlanRow,
  prettyLabel,
} from "./hrPeopleShared";
import { AlertCircle, CheckCircle2, Plus, GraduationCap } from "lucide-react";

const TABS = [
  { id: "programmes", label: "Programmes" },
  { id: "records", label: "Attendance & Certificates" },
  { id: "development", label: "Development Plans" },
];

const PROG_STATUS = ["scheduled", "in_progress", "completed", "cancelled"];
const ATTENDANCE_STATUS = ["registered", "attended", "absent", "completed"];

export function HRTraining({
  data,
  onRefresh,
  refreshing,
}: {
  data: { staff: HRStaffRow[] };
  onNavigate: (v: any) => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [tab, setTab] = useState<string>("programmes");
  const [programmes, setProgrammes] = useState<TrainingProgrammeRow[]>([]);
  const [records, setRecords] = useState<TrainingRecordRow[]>([]);
  const [plans, setPlans] = useState<DevelopmentPlanRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [p, r, d] = await Promise.all([
      supabase
        .from("emis_training_programmes")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("emis_training_records").select("*").order("created_at", { ascending: false }),
      supabase.from("emis_development_plans").select("*").order("updated_at", { ascending: false }),
    ]);
    setProgrammes((p.data as TrainingProgrammeRow[]) ?? []);
    setRecords((r.data as TrainingRecordRow[]) ?? []);
    setPlans((d.data as DevelopmentPlanRow[]) ?? []);
    setLoading(false);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const name = (id: string) => data.staff.find((s) => s.staff_id === id)?.full_name ?? id;
  const progTitle = (id: string) =>
    programmes.find((p) => p.id === id)?.title ?? "Unknown programme";

  return (
    <div className="space-y-4">
      <HRHeader
        title="Staff Training Management"
        description="Programmes, attendance, certificates and professional development."
        onRefresh={onRefresh}
        refreshing={refreshing}
      />
      <SubTabs tabs={TABS} active={tab} onChange={setTab} />
      {loading ? (
        <p className="text-sm text-muted-foreground text-center py-6">Loading…</p>
      ) : tab === "programmes" ? (
        <ProgrammesTab
          programmes={programmes}
          staff={data.staff}
          onRefresh={() => {
            void load();
            onRefresh();
          }}
        />
      ) : tab === "records" ? (
        records.length === 0 ? (
          <EmptyState message="No training records" hint="Enrol staff into a programme." />
        ) : (
          <div className="border border-border rounded-xl bg-card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Employee</th>
                  <th className="text-left font-semibold px-4 py-3">Programme</th>
                  <th className="text-left font-semibold px-4 py-3">Attendance</th>
                  <th className="text-left font-semibold px-4 py-3">Completed</th>
                  <th className="text-left font-semibold px-4 py-3">Certificate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium text-foreground">{name(rec.staff_id)}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {progTitle(rec.programme_id)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={prettyLabel(rec.attendance_status)} />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{fmtDate(rec.completed_at)}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {rec.certificate_name ? (
                        <a
                          href={rec.certificate_url ?? "#"}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary hover:underline"
                        >
                          {rec.certificate_name}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <DevelopmentTab
          plans={plans}
          staff={data.staff}
          name={name}
          onRefresh={() => {
            void load();
            onRefresh();
          }}
        />
      )}
    </div>
  );
}

function ProgrammesTab({
  programmes,
  staff,
  onRefresh,
}: {
  programmes: TrainingProgrammeRow[];
  staff: HRStaffRow[];
  onRefresh: () => void;
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const create = async () => {
    setErr(null);
    if (!title.trim()) {
      setErr("Programme title is required.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.from("emis_training_programmes").insert({
        title: title.trim(),
        description,
        start_date: start || null,
        end_date: end || null,
        status: "scheduled",
      });
      if (error) throw error;
      setTitle("");
      setDescription("");
      setStart("");
      setEnd("");
      setShowCreate(false);
      onRefresh();
    } catch (e: any) {
      setErr(e?.message ?? "Could not create programme.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <PrimaryButton onClick={() => setShowCreate((s) => !s)}>
          <Plus className="w-4 h-4" /> New programme
        </PrimaryButton>
      </div>
      {showCreate && (
        <div className="bg-card border border-border rounded-xl p-4 space-y-3 max-w-2xl">
          {err && (
            <p className="text-sm text-destructive flex items-start gap-1.5">
              <AlertCircle className="w-4 h-4 mt-0.5" />
              {err}
            </p>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Title">
              <input
                className={inputCls}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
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
          <Field label="Description">
            <textarea
              rows={2}
              className={inputCls}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>
          <PrimaryButton onClick={create} disabled={busy}>
            {busy ? "Creating…" : "Create programme"}
          </PrimaryButton>
        </div>
      )}
      {programmes.length === 0 ? (
        <EmptyState message="No training programmes" hint="Create a programme to begin." />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {programmes.map((p) => (
            <div key={p.id} className="bg-card border border-border rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-bold text-foreground">{p.title}</h3>
              </div>
              {p.description && (
                <p className="text-sm text-muted-foreground line-clamp-3">{p.description}</p>
              )}
              <p className="text-sm text-muted-foreground">
                {fmtDate(p.start_date)} – {fmtDate(p.end_date)}
              </p>
              <StatusBadge status={prettyLabel(p.status)} />
            </div>
          ))}
        </div>
      )}
      {programmes.length > 0 && (
        <EnrolStaff programmes={programmes} staff={staff} onRefresh={onRefresh} />
      )}
    </div>
  );
}

function EnrolStaff({
  programmes,
  staff,
  onRefresh,
}: {
  programmes: TrainingProgrammeRow[];
  staff: HRStaffRow[];
  onRefresh: () => void;
}) {
  const [progId, setProgId] = useState(programmes[0]?.id ?? "");
  const [staffId, setStaffId] = useState(staff[0]?.staff_id ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const enrol = async () => {
    setErr(null);
    if (!progId || !staffId) {
      setErr("Select a programme and an employee.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.from("emis_training_records").insert({
        programme_id: progId,
        staff_id: staffId,
        attendance_status: "registered",
      });
      if (error) throw error;
      onRefresh();
    } catch (e: any) {
      setErr(e?.message ?? "Could not enrol staff.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3">
      <h3 className="text-sm font-bold text-foreground">Enrol staff in training</h3>
      {err && <p className="text-sm text-destructive">{err}</p>}
      <div className="grid sm:grid-cols-3 gap-3 items-end">
        <Field label="Programme">
          <select className={inputCls} value={progId} onChange={(e) => setProgId(e.target.value)}>
            {programmes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Employee">
          <select className={inputCls} value={staffId} onChange={(e) => setStaffId(e.target.value)}>
            {staff.map((s) => (
              <option key={s.staff_id} value={s.staff_id}>
                {s.full_name}
              </option>
            ))}
          </select>
        </Field>
        <PrimaryButton onClick={enrol} disabled={busy}>
          {busy ? "Enrolling…" : "Enrol"}
        </PrimaryButton>
      </div>
    </div>
  );
}

function DevelopmentTab({
  plans,
  staff,
  name,
  onRefresh,
}: {
  plans: DevelopmentPlanRow[];
  staff: HRStaffRow[];
  name: (id: string) => string;
  onRefresh: () => void;
}) {
  const [staffId, setStaffId] = useState(staff[0]?.staff_id ?? "");
  const [objectives, setObjectives] = useState<string[]>([""]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const existing = plans.find((p) => p.staff_id === staffId);
  const existingObjectives = (existing?.objectives as string[]) ?? [];

  const save = async () => {
    setErr(null);
    setMsg(null);
    if (!staffId) {
      setErr("Select an employee.");
      return;
    }
    setBusy(true);
    try {
      const cleaned = objectives.filter((o) => o.trim());
      if (existing) {
        const { error } = await supabase
          .from("emis_development_plans")
          .update({ objectives: cleaned })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("emis_development_plans").insert({
          staff_id: staffId,
          objectives: cleaned,
        });
        if (error) throw error;
      }
      setMsg("Development plan saved.");
      onRefresh();
    } catch (e: any) {
      setErr(e?.message ?? "Could not save.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-card border border-border rounded-xl p-4 space-y-3 max-w-2xl">
        <h3 className="text-sm font-bold text-foreground">Professional Development Plan</h3>
        {err && <p className="text-sm text-destructive">{err}</p>}
        {msg && (
          <p className="text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            {msg}
          </p>
        )}
        <Field label="Employee">
          <select
            className={inputCls}
            value={staffId}
            onChange={(e) => {
              setStaffId(e.target.value);
              const found = plans.find((p) => p.staff_id === e.target.value);
              setObjectives((found?.objectives as string[]) ?? [""]);
            }}
          >
            {staff.map((s) => (
              <option key={s.staff_id} value={s.staff_id}>
                {s.full_name}
              </option>
            ))}
          </select>
        </Field>
        {existingObjectives.length > 0 && (
          <div className="text-sm text-muted-foreground">
            Current objectives: {existingObjectives.join(" · ")}
          </div>
        )}
        <span className={labelCls}>Development Objectives</span>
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
              className="text-destructive text-sm px-2"
            >
              ✕
            </button>
          </div>
        ))}
        <SecondaryButton onClick={() => setObjectives([...objectives, ""])}>
          <Plus className="w-3.5 h-3.5" /> Add objective
        </SecondaryButton>
        <PrimaryButton onClick={save} disabled={busy}>
          {busy ? "Saving…" : "Save plan"}
        </PrimaryButton>
      </div>
    </div>
  );
}

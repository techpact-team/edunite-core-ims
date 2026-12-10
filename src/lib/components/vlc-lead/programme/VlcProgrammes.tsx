/**
 * VlcProgrammes — programme and project register for the VLC department.
 * Leads create and maintain programmes; members see them and their activities.
 */
import { useMemo, useState } from "react";
import { SectionCard, PrimaryButton, SecondaryButton, StatusBadge } from "../../ui-primitives";
import { fmtDate } from "../vlcShared";
import {
  db,
  labelOf,
  PROGRAMME_STATUSES,
  ACTIVITY_STATUSES,
  type ProgrammeStatus,
  type VlcProgramme,
  type VlcProgrammeWorkspace,
} from "./vlcProgrammeData";
import {
  DataTable,
  Detail,
  Field,
  Notice,
  ProgressBar,
  inputCls,
  useAction,
} from "./vlcProgrammeUi";

const EMPTY_FORM = {
  kind: "programme",
  title: "",
  description: "",
  objectives: "",
  expected_outputs: "",
  responsible_staff_id: "",
  start_date: "",
  end_date: "",
  finance_reference: "",
  meal_reference: "",
};

export function VlcProgrammes({
  ws,
  reload,
}: {
  ws: VlcProgrammeWorkspace;
  reload: () => Promise<void>;
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { busy, flash, run } = useAction(reload);
  const isLead = ws.me.isLead;

  const statsByProgramme = useMemo(() => {
    const map = new Map<string, { total: number; done: number; avg: number }>();
    for (const p of ws.programmes) {
      const acts = ws.activities.filter((a) => a.programme_id === p.id && a.status !== "cancelled");
      const done = acts.filter((a) => a.status === "completed").length;
      const avg = acts.length
        ? Math.round(acts.reduce((sum, a) => sum + a.progress, 0) / acts.length)
        : 0;
      map.set(p.id, { total: acts.length, done, avg });
    }
    return map;
  }, [ws.programmes, ws.activities]);

  const selected = ws.programmes.find((p) => p.id === selectedId) ?? null;
  const selectedActivities = selected
    ? ws.activities.filter((a) => a.programme_id === selected.id)
    : [];
  const set = (key: keyof typeof EMPTY_FORM, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const create = () =>
    run(async () => {
      if (!form.title.trim()) throw new Error("Title is required.");
      if (form.start_date && form.end_date && form.end_date < form.start_date) {
        throw new Error("End date cannot be before the start date.");
      }
      const responsible = ws.staff.find((s) => s.staff_id === form.responsible_staff_id) ?? null;
      const { error } = await db.from("vlc_programmes").insert({
        kind: form.kind,
        title: form.title.trim(),
        description: form.description.trim() || null,
        objectives: form.objectives.trim() || null,
        expected_outputs: form.expected_outputs.trim() || null,
        responsible_staff_id: responsible?.staff_id ?? null,
        responsible_name: responsible?.full_name ?? null,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        finance_reference: form.finance_reference || null,
        meal_reference: form.meal_reference || null,
        created_by_name: ws.me.name || null,
      });
      if (error) throw error;
      setForm(EMPTY_FORM);
      setShowForm(false);
    }, "Programme saved.");

  const setStatus = (p: VlcProgramme, status: ProgrammeStatus) =>
    run(async () => {
      const { error } = await db
        .from("vlc_programmes")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", p.id);
      if (error) throw error;
    }, "Programme status updated.");

  const remove = (p: VlcProgramme) => {
    if (
      !window.confirm(
        `Delete ${p.reference}? Linked activities stay in the register without a programme.`,
      )
    ) {
      return;
    }
    void run(async () => {
      const { error } = await db.from("vlc_programmes").delete().eq("id", p.id);
      if (error) throw error;
      setSelectedId(null);
    }, "Programme deleted.");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">Programmes & Projects</h2>
          <p className="text-sm text-muted-foreground">
            Objectives, expected outputs, responsible employees and implementation timelines.
          </p>
        </div>
        {isLead && (
          <PrimaryButton size="sm" onClick={() => setShowForm((s) => !s)}>
            {showForm ? "Close form" : "New programme or project"}
          </PrimaryButton>
        )}
      </div>

      {!isLead && (
        <Notice tone="info">
          Programmes are maintained by VLC leads. You can see their objectives, outputs and your
          linked activities.
        </Notice>
      )}
      {flash && <Notice tone={flash.tone}>{flash.text}</Notice>}

      {isLead && showForm && (
        <SectionCard
          title="New programme or project"
          description="Finance and MEAL links are optional and connect this record to existing requisitions and indicators."
        >
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              void create();
            }}
          >
            <Field label="Title *">
              <input
                className={inputCls}
                value={form.title}
                maxLength={200}
                onChange={(e) => set("title", e.target.value)}
              />
            </Field>
            <Field label="Type">
              <select
                className={inputCls}
                value={form.kind}
                onChange={(e) => set("kind", e.target.value)}
              >
                <option value="programme">Programme</option>
                <option value="project">Project</option>
              </select>
            </Field>
            <Field label="Responsible employee">
              <select
                className={inputCls}
                value={form.responsible_staff_id}
                onChange={(e) => set("responsible_staff_id", e.target.value)}
              >
                <option value="">Unassigned</option>
                {ws.staff.map((s) => (
                  <option key={s.staff_id} value={s.staff_id}>
                    {s.full_name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Start date">
                <input
                  type="date"
                  className={inputCls}
                  value={form.start_date}
                  onChange={(e) => set("start_date", e.target.value)}
                />
              </Field>
              <Field label="End date">
                <input
                  type="date"
                  className={inputCls}
                  value={form.end_date}
                  onChange={(e) => set("end_date", e.target.value)}
                />
              </Field>
            </div>
            <Field label="Description" className="md:col-span-2">
              <textarea
                rows={2}
                className={inputCls}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </Field>
            <Field label="Objectives" className="md:col-span-2">
              <textarea
                rows={3}
                className={inputCls}
                value={form.objectives}
                onChange={(e) => set("objectives", e.target.value)}
              />
            </Field>
            <Field label="Expected outputs" className="md:col-span-2">
              <textarea
                rows={3}
                className={inputCls}
                value={form.expected_outputs}
                onChange={(e) => set("expected_outputs", e.target.value)}
              />
            </Field>
            <Field label="Finance requisition (optional)">
              <select
                className={inputCls}
                value={form.finance_reference}
                onChange={(e) => set("finance_reference", e.target.value)}
              >
                <option value="">None</option>
                {(ws.finance ?? []).map((f) => (
                  <option key={f.reference} value={f.reference}>
                    {f.reference} · {f.title ?? "Untitled"}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="MEAL indicator (optional)">
              <select
                className={inputCls}
                value={form.meal_reference}
                onChange={(e) => set("meal_reference", e.target.value)}
              >
                <option value="">None</option>
                {(ws.meal ?? []).map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.code} · {m.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="md:col-span-2 flex justify-end gap-2">
              <SecondaryButton type="button" onClick={() => setShowForm(false)}>
                Cancel
              </SecondaryButton>
              <PrimaryButton type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save programme"}
              </PrimaryButton>
            </div>
          </form>
        </SectionCard>
      )}

      <SectionCard title={`Register (${ws.programmes.length})`}>
        <DataTable
          headers={[
            "Reference",
            "Programme / project",
            "Responsible",
            "Timeline",
            "Status",
            "Activities",
            "Progress",
            "",
          ]}
          empty="No programmes or projects yet."
          rows={ws.programmes.map((p) => {
            const s = statsByProgramme.get(p.id) ?? { total: 0, done: 0, avg: 0 };
            return [
              <span className="font-mono text-xs whitespace-nowrap">{p.reference}</span>,
              <div className="min-w-[180px]">
                <div className="font-semibold text-foreground">{p.title}</div>
                <div className="text-xs text-muted-foreground capitalize">{p.kind}</div>
              </div>,
              p.responsible_name ?? "—",
              <span className="text-xs whitespace-nowrap">
                {fmtDate(p.start_date)} – {fmtDate(p.end_date)}
              </span>,
              isLead ? (
                <select
                  className={`${inputCls} min-w-[140px]`}
                  value={p.status}
                  disabled={busy}
                  onChange={(e) => void setStatus(p, e.target.value as ProgrammeStatus)}
                >
                  {PROGRAMME_STATUSES.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <StatusBadge status={labelOf(PROGRAMME_STATUSES, p.status)} />
              ),
              `${s.done} of ${s.total} completed`,
              <div className="min-w-[120px]">
                <ProgressBar value={s.avg} />
              </div>,
              <SecondaryButton size="sm" onClick={() => setSelectedId(p.id)}>
                Details
              </SecondaryButton>,
            ];
          })}
        />
      </SectionCard>

      {selected && (
        <SectionCard
          title={`${selected.reference} · ${selected.title}`}
          description={`${labelOf(PROGRAMME_STATUSES, selected.status)} · ${fmtDate(selected.start_date)} to ${fmtDate(selected.end_date)}`}
          actions={
            isLead ? (
              <SecondaryButton size="sm" disabled={busy} onClick={() => remove(selected)}>
                Delete
              </SecondaryButton>
            ) : undefined
          }
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Detail label="Objectives" value={selected.objectives} />
            <Detail label="Expected outputs" value={selected.expected_outputs} />
            <Detail label="Description" value={selected.description} />
            <Detail label="Finance reference" value={selected.finance_reference} />
            <Detail label="MEAL indicator" value={selected.meal_reference} />
          </div>
          <h3 className="mt-6 mb-2 text-sm font-semibold text-foreground">
            Implementation activities
          </h3>
          <DataTable
            headers={["Reference", "Activity", "Responsible", "Due", "Status", "Progress"]}
            empty="No activities linked to this programme yet. Link activities from Work Plans & Activities."
            rows={selectedActivities.map((a) => [
              <span className="font-mono text-xs whitespace-nowrap">{a.reference}</span>,
              a.title,
              a.responsible_name ?? "—",
              fmtDate(a.due_date),
              labelOf(ACTIVITY_STATUSES, a.status),
              <div className="min-w-[120px]">
                <ProgressBar value={a.progress} />
              </div>,
            ])}
          />
        </SectionCard>
      )}
    </div>
  );
}

/**
 * VlcTrainings — training session management for the VLC department.
 *
 * Record training sessions with category, location, facilitator, date,
 * participants and attendance, training materials, outcomes and
 * evaluation. Leads may delete sessions; authors edit their own.
 */
import { useMemo, useState } from "react";
import { SectionCard, PrimaryButton, SecondaryButton } from "../../ui-primitives";
import { fmtDate, todayISO } from "../vlcShared";
import {
  db,
  TRAINING_CATEGORIES,
  type VlcAttendee,
  type VlcTraining,
  type VlcProgrammeWorkspace,
  type EvidenceFile,
} from "./vlcProgrammeData";
import {
  DataTable,
  Detail,
  EvidenceList,
  EvidenceUploader,
  Field,
  Notice,
  inputCls,
  useAction,
} from "./vlcProgrammeUi";

const EMPTY_FORM = {
  title: "",
  category: TRAINING_CATEGORIES[0],
  location: "",
  facilitator_name: "",
  training_date: todayISO(),
  programme_id: "",
  activity_id: "",
  outcomes: "",
  evaluation_score: "",
  evaluation_notes: "",
};

export function VlcTrainings({
  ws,
  reload,
}: {
  ws: VlcProgrammeWorkspace;
  reload: () => Promise<void>;
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [materials, setMaterials] = useState<EvidenceFile[]>([]);
  const [attendees, setAttendees] = useState<VlcAttendee[]>([]);
  const [attendeeName, setAttendeeName] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const { busy, flash, run } = useAction(reload);
  const me = ws.me;

  const programmeName = (id: string | null) => ws.programmes.find((p) => p.id === id)?.title ?? "—";

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ws.trainings.filter(
      (t) => !q || t.title.toLowerCase().includes(q) || t.reference.toLowerCase().includes(q),
    );
  }, [ws.trainings, search]);

  const selected = ws.trainings.find((t) => t.id === selectedId) ?? null;

  const setF = (key: keyof typeof EMPTY_FORM, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const addAttendee = () => {
    const name = attendeeName.trim();
    if (!name) return;
    setAttendees((a) => [...a, { name, attended: true }]);
    setAttendeeName("");
  };

  const toggleAttendee = (idx: number) =>
    setAttendees((a) => a.map((x, i) => (i === idx ? { ...x, attended: !x.attended } : x)));

  const removeAttendee = (idx: number) => setAttendees((a) => a.filter((_, i) => i !== idx));

  const create = () =>
    run(async () => {
      if (!form.title.trim()) throw new Error("Training title is required.");
      const score = form.evaluation_score ? Number(form.evaluation_score) : null;
      if (score !== null && (score < 0 || score > 5))
        throw new Error("Evaluation score must be between 0 and 5.");
      const { error } = await db.from("vlc_trainings").insert({
        title: form.title.trim(),
        category: form.category,
        location: form.location.trim() || null,
        facilitator_name: form.facilitator_name.trim() || null,
        training_date: form.training_date || todayISO(),
        programme_id: form.programme_id || null,
        activity_id: form.activity_id || null,
        attendees,
        materials,
        outcomes: form.outcomes.trim() || null,
        evaluation_score: score,
        evaluation_notes: form.evaluation_notes.trim() || null,
      });
      if (error) throw error;
      setForm(EMPTY_FORM);
      setMaterials([]);
      setAttendees([]);
      setShowForm(false);
    }, "Training session saved.");

  const remove = (t: VlcTraining) => {
    if (!window.confirm(`Delete training ${t.reference}?`)) return;
    void run(async () => {
      const { error } = await db.from("vlc_trainings").delete().eq("id", t.id);
      if (error) throw error;
      setSelectedId(null);
    }, "Training deleted.");
  };

  const attendanceRate = (t: VlcTraining): string => {
    if (t.attendees.length === 0) return "—";
    const present = t.attendees.filter((a) => a.attended).length;
    return `${present}/${t.attendees.length}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">Training Management</h2>
          <p className="text-sm text-muted-foreground">
            Training sessions, facilitators, participants, attendance, materials and evaluation.
          </p>
        </div>
        <PrimaryButton size="sm" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Close form" : "Record training"}
        </PrimaryButton>
      </div>

      {flash && <Notice tone={flash.tone}>{flash.text}</Notice>}

      {showForm && (
        <SectionCard title="New training session">
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              void create();
            }}
          >
            <Field label="Training title *" className="md:col-span-2">
              <input
                className={inputCls}
                maxLength={200}
                value={form.title}
                onChange={(e) => setF("title", e.target.value)}
              />
            </Field>
            <Field label="Category">
              <select
                className={inputCls}
                value={form.category}
                onChange={(e) => setF("category", e.target.value)}
              >
                {TRAINING_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Location">
              <input
                className={inputCls}
                value={form.location}
                onChange={(e) => setF("location", e.target.value)}
              />
            </Field>
            <Field label="Facilitator">
              <input
                className={inputCls}
                value={form.facilitator_name}
                onChange={(e) => setF("facilitator_name", e.target.value)}
              />
            </Field>
            <Field label="Training date">
              <input
                type="date"
                className={inputCls}
                value={form.training_date}
                onChange={(e) => setF("training_date", e.target.value)}
              />
            </Field>
            <Field label="Programme / project">
              <select
                className={inputCls}
                value={form.programme_id}
                onChange={(e) => setF("programme_id", e.target.value)}
              >
                <option value="">Not linked</option>
                {ws.programmes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.reference} · {p.title}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Activity">
              <select
                className={inputCls}
                value={form.activity_id}
                onChange={(e) => setF("activity_id", e.target.value)}
              >
                <option value="">Not linked</option>
                {ws.activities.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.reference} · {a.title}
                  </option>
                ))}
              </select>
            </Field>

            <div className="md:col-span-2">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                Participants &amp; attendance
              </span>
              <div className="flex gap-2 mb-2">
                <input
                  className={inputCls}
                  placeholder="Participant name"
                  value={attendeeName}
                  onChange={(e) => setAttendeeName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addAttendee();
                    }
                  }}
                />
                <SecondaryButton type="button" size="sm" onClick={addAttendee}>
                  Add
                </SecondaryButton>
              </div>
              {attendees.length > 0 && (
                <ul className="space-y-1">
                  {attendees.map((a, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-1.5 text-sm"
                    >
                      <span>{a.name}</span>
                      <span className="flex items-center gap-2">
                        <button
                          type="button"
                          className="text-xs font-semibold text-primary hover:underline"
                          onClick={() => toggleAttendee(i)}
                        >
                          {a.attended ? "Present" : "Absent"}
                        </button>
                        <button
                          type="button"
                          className="text-xs text-destructive hover:underline"
                          onClick={() => removeAttendee(i)}
                        >
                          Remove
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <Field label="Training outcomes" className="md:col-span-2">
              <textarea
                rows={2}
                className={inputCls}
                value={form.outcomes}
                onChange={(e) => setF("outcomes", e.target.value)}
              />
            </Field>
            <Field label="Evaluation score (0–5)">
              <input
                type="number"
                min={0}
                max={5}
                step="0.1"
                className={inputCls}
                value={form.evaluation_score}
                onChange={(e) => setF("evaluation_score", e.target.value)}
              />
            </Field>
            <Field label="Evaluation notes">
              <input
                className={inputCls}
                value={form.evaluation_notes}
                onChange={(e) => setF("evaluation_notes", e.target.value)}
              />
            </Field>
            <div className="md:col-span-2">
              <EvidenceUploader
                folder="trainings"
                label="Training materials"
                files={materials}
                onChange={async (next) => setMaterials(next)}
              />
            </div>
            <div className="md:col-span-2 flex justify-end gap-2">
              <SecondaryButton type="button" onClick={() => setShowForm(false)}>
                Cancel
              </SecondaryButton>
              <PrimaryButton type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save training"}
              </PrimaryButton>
            </div>
          </form>
        </SectionCard>
      )}

      <SectionCard title={`Training sessions (${visible.length} of ${ws.trainings.length})`}>
        <input
          className={`${inputCls} mb-4`}
          placeholder="Search title or reference"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <DataTable
          headers={["Reference", "Training", "Category", "Date", "Facilitator", "Attendance", ""]}
          empty="No training sessions recorded yet."
          rows={visible.map((t) => [
            <span className="font-mono text-xs whitespace-nowrap">{t.reference}</span>,
            <div className="min-w-[180px]">
              <div className="font-semibold text-foreground">{t.title}</div>
              <div className="text-xs text-muted-foreground">{programmeName(t.programme_id)}</div>
            </div>,
            t.category,
            fmtDate(t.training_date),
            t.facilitator_name ?? "—",
            attendanceRate(t),
            <SecondaryButton size="sm" onClick={() => setSelectedId(t.id)}>
              {selectedId === t.id ? "Viewing" : "Open"}
            </SecondaryButton>,
          ])}
        />
      </SectionCard>

      {selected && (
        <SectionCard
          title={`${selected.reference} · ${selected.title}`}
          description={`${selected.category} · ${fmtDate(selected.training_date)} · Facilitator: ${selected.facilitator_name ?? "—"}`}
          actions={
            me.isLead ? (
              <SecondaryButton size="sm" disabled={busy} onClick={() => remove(selected)}>
                Delete
              </SecondaryButton>
            ) : undefined
          }
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Detail label="Location" value={selected.location} />
            <Detail label="Programme" value={programmeName(selected.programme_id)} />
            <Detail label="Outcomes" value={selected.outcomes} />
            <Detail
              label="Evaluation score"
              value={selected.evaluation_score != null ? `${selected.evaluation_score} / 5` : null}
            />
            <Detail label="Evaluation notes" value={selected.evaluation_notes} />
          </div>

          <h3 className="mt-5 mb-2 text-sm font-semibold text-foreground">
            Participants ({selected.attendees.length})
          </h3>
          {selected.attendees.length === 0 ? (
            <p className="text-xs text-muted-foreground">No participants recorded.</p>
          ) : (
            <ul className="space-y-1">
              {selected.attendees.map((a, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between rounded-md border border-border px-3 py-1.5 text-sm"
                >
                  <span>{a.name}</span>
                  <span
                    className={`text-xs font-semibold ${a.attended ? "text-emerald-600" : "text-destructive"}`}
                  >
                    {a.attended ? "Present" : "Absent"}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <h3 className="mt-5 mb-2 text-sm font-semibold text-foreground">Training materials</h3>
          <EvidenceList files={selected.materials} empty="No materials attached." />
        </SectionCard>
      )}
    </div>
  );
}

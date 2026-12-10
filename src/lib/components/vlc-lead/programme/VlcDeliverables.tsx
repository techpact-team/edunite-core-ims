/**
 * VlcDeliverables — programme deliverables tracking with evidence.
 *
 * Leads create deliverables and assign owners. Owners upload evidence and
 * submit. Leads verify or reject submissions. Verification and rejection are
 * lead-only (enforced by a database trigger).
 */
import { useMemo, useState } from "react";
import { SectionCard, PrimaryButton, SecondaryButton, StatusBadge } from "../../ui-primitives";
import { fmtDate } from "../vlcShared";
import {
  db,
  labelOf,
  DELIVERABLE_STATUSES,
  type DeliverableStatus,
  type EvidenceFile,
  type VlcDeliverable,
  type VlcProgrammeWorkspace,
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
  description: "",
  due_date: "",
  programme_id: "",
  activity_id: "",
  owner_staff_id: "",
};

export function VlcDeliverables({
  ws,
  reload,
}: {
  ws: VlcProgrammeWorkspace;
  reload: () => Promise<void>;
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [evidence, setEvidence] = useState<EvidenceFile[]>([]);
  const [evidenceNote, setEvidenceNote] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [search, setSearch] = useState("");
  const { busy, flash, run } = useAction(reload);
  const me = ws.me;

  const programmeName = (id: string | null) => ws.programmes.find((p) => p.id === id)?.title ?? "—";
  const activityTitle = (id: string | null) => ws.activities.find((a) => a.id === id)?.title ?? "—";

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ws.deliverables.filter(
      (d) => !q || d.title.toLowerCase().includes(q) || d.reference.toLowerCase().includes(q),
    );
  }, [ws.deliverables, search]);

  const selected = ws.deliverables.find((d) => d.id === selectedId) ?? null;

  const canSubmit = (d: VlcDeliverable) =>
    me.isLead || (me.staffId !== null && d.owner_staff_id === me.staffId);

  const setF = (key: keyof typeof EMPTY_FORM, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const create = () =>
    run(async () => {
      if (!form.title.trim()) throw new Error("Deliverable title is required.");
      const owner = ws.staff.find((s) => s.staff_id === form.owner_staff_id) ?? null;
      const { error } = await db.from("vlc_deliverables").insert({
        title: form.title.trim(),
        description: form.description.trim() || null,
        due_date: form.due_date || null,
        programme_id: form.programme_id || null,
        activity_id: form.activity_id || null,
        owner_staff_id: owner?.staff_id ?? null,
        owner_name: owner?.full_name ?? null,
      });
      if (error) throw error;
      setForm(EMPTY_FORM);
      setShowForm(false);
    }, "Deliverable created.");

  const submitEvidence = (d: VlcDeliverable) =>
    run(async () => {
      const { error } = await db
        .from("vlc_deliverables")
        .update({
          status: "submitted",
          evidence,
          evidence_note: evidenceNote.trim() || null,
          submitted_by_staff_id: me.staffId,
          submitted_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", d.id);
      if (error) throw error;
    }, "Deliverable submitted for verification.");

  const verify = (d: VlcDeliverable, status: DeliverableStatus) =>
    run(
      async () => {
        const { error } = await db
          .from("vlc_deliverables")
          .update({
            status,
            review_comment: reviewComment.trim() || null,
            verified_by: me.userId,
            verified_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", d.id);
        if (error) throw error;
      },
      status === "verified" ? "Deliverable verified." : "Deliverable rejected.",
    );

  const remove = (d: VlcDeliverable) => {
    if (!window.confirm(`Delete deliverable ${d.reference}?`)) return;
    void run(async () => {
      const { error } = await db.from("vlc_deliverables").delete().eq("id", d.id);
      if (error) throw error;
      setSelectedId(null);
    }, "Deliverable deleted.");
  };

  const open = (d: VlcDeliverable) => {
    setSelectedId(d.id);
    setEvidence(d.evidence);
    setEvidenceNote(d.evidence_note ?? "");
    setReviewComment(d.review_comment ?? "");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">Programme Deliverables</h2>
          <p className="text-sm text-muted-foreground">
            Expected deliverables, evidence upload, and lead verification of submissions.
          </p>
        </div>
        {me.isLead && (
          <PrimaryButton size="sm" onClick={() => setShowForm((s) => !s)}>
            {showForm ? "Close form" : "New deliverable"}
          </PrimaryButton>
        )}
      </div>

      {!me.isLead && (
        <Notice tone="info">
          Upload evidence and submit deliverables assigned to you. VLC leads create deliverables and
          verify submissions.
        </Notice>
      )}
      {flash && <Notice tone={flash.tone}>{flash.text}</Notice>}

      {me.isLead && showForm && (
        <SectionCard title="New deliverable">
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              void create();
            }}
          >
            <Field label="Title *" className="md:col-span-2">
              <input
                className={inputCls}
                maxLength={200}
                value={form.title}
                onChange={(e) => setF("title", e.target.value)}
              />
            </Field>
            <Field label="Description" className="md:col-span-2">
              <textarea
                rows={2}
                className={inputCls}
                value={form.description}
                onChange={(e) => setF("description", e.target.value)}
              />
            </Field>
            <Field label="Due date">
              <input
                type="date"
                className={inputCls}
                value={form.due_date}
                onChange={(e) => setF("due_date", e.target.value)}
              />
            </Field>
            <Field label="Owner">
              <select
                className={inputCls}
                value={form.owner_staff_id}
                onChange={(e) => setF("owner_staff_id", e.target.value)}
              >
                <option value="">Unassigned</option>
                {ws.staff.map((s) => (
                  <option key={s.staff_id} value={s.staff_id}>
                    {s.full_name}
                  </option>
                ))}
              </select>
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
            <div className="md:col-span-2 flex justify-end gap-2">
              <SecondaryButton type="button" onClick={() => setShowForm(false)}>
                Cancel
              </SecondaryButton>
              <PrimaryButton type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save deliverable"}
              </PrimaryButton>
            </div>
          </form>
        </SectionCard>
      )}

      <SectionCard title={`Deliverables (${visible.length} of ${ws.deliverables.length})`}>
        <input
          className={`${inputCls} mb-4`}
          placeholder="Search title or reference"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <DataTable
          headers={["Reference", "Deliverable", "Owner", "Due", "Status", "Evidence", ""]}
          empty="No deliverables tracked yet."
          rows={visible.map((d) => [
            <span className="font-mono text-xs whitespace-nowrap">{d.reference}</span>,
            <div className="min-w-[180px]">
              <div className="font-semibold text-foreground">{d.title}</div>
              <div className="text-xs text-muted-foreground">{programmeName(d.programme_id)}</div>
            </div>,
            d.owner_name ?? "—",
            fmtDate(d.due_date),
            <StatusBadge status={labelOf(DELIVERABLE_STATUSES, d.status)} />,
            <span className="text-xs">{d.evidence.length} file(s)</span>,
            <SecondaryButton size="sm" onClick={() => open(d)}>
              {selectedId === d.id ? "Viewing" : "Open"}
            </SecondaryButton>,
          ])}
        />
      </SectionCard>

      {selected && (
        <SectionCard
          title={`${selected.reference} · ${selected.title}`}
          description={`${labelOf(DELIVERABLE_STATUSES, selected.status)} · Owner: ${selected.owner_name ?? "Unassigned"}`}
          actions={
            me.isLead ? (
              <SecondaryButton size="sm" disabled={busy} onClick={() => remove(selected)}>
                Delete
              </SecondaryButton>
            ) : undefined
          }
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Detail label="Description" value={selected.description} />
            <Detail label="Programme" value={programmeName(selected.programme_id)} />
            <Detail label="Activity" value={activityTitle(selected.activity_id)} />
            <Detail
              label="Due date"
              value={selected.due_date ? fmtDate(selected.due_date) : null}
            />
          </div>

          <h3 className="mt-5 mb-2 text-sm font-semibold text-foreground">Evidence on file</h3>
          <EvidenceList files={selected.evidence} />
          {selected.evidence_note && (
            <div className="mt-2">
              <Detail label="Evidence note" value={selected.evidence_note} />
            </div>
          )}

          {canSubmit(selected) && selected.status !== "verified" && (
            <div className="mt-5 space-y-3">
              <h3 className="text-sm font-semibold text-foreground">
                {selected.status === "pending"
                  ? "Upload evidence & submit"
                  : "Update evidence & resubmit"}
              </h3>
              <EvidenceUploader
                folder="deliverables"
                files={evidence}
                onChange={async (next) => setEvidence(next)}
              />
              <Field label="Evidence note">
                <textarea
                  rows={2}
                  className={inputCls}
                  value={evidenceNote}
                  onChange={(e) => setEvidenceNote(e.target.value)}
                />
              </Field>
              <PrimaryButton
                size="sm"
                disabled={busy || evidence.length === 0}
                onClick={() => void submitEvidence(selected)}
              >
                Submit for verification
              </PrimaryButton>
            </div>
          )}

          {me.isLead && selected.status === "submitted" && (
            <div className="mt-5 space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Lead verification</h3>
              <Field label="Review comment">
                <textarea
                  rows={3}
                  className={inputCls}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                />
              </Field>
              <div className="flex flex-wrap gap-2">
                <PrimaryButton
                  size="sm"
                  disabled={busy}
                  onClick={() => void verify(selected, "verified")}
                >
                  Verify
                </PrimaryButton>
                <SecondaryButton
                  size="sm"
                  disabled={busy}
                  onClick={() => void verify(selected, "rejected")}
                >
                  Reject
                </SecondaryButton>
              </div>
            </div>
          )}

          {selected.review_comment && (
            <div className="mt-4">
              <Detail label="Review comment" value={selected.review_comment} />
            </div>
          )}
        </SectionCard>
      )}
    </div>
  );
}

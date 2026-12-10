/**
 * VlcFieldReports — field activity reporting for the VLC department.
 *
 * Employees submit reports on community activities, training sessions,
 * programme implementation, participant engagement, challenges and
 * achievements, with supporting evidence. VLC leads review, return for
 * correction, or mark reports reviewed.
 */
import { useMemo, useState } from "react";
import { SectionCard, PrimaryButton, SecondaryButton, StatusBadge } from "../../ui-primitives";
import { fmtDate, todayISO } from "../vlcShared";
import {
  db,
  labelOf,
  REPORT_TYPES,
  REPORT_STATUSES,
  type ReportType,
  type ReportStatus,
  type VlcFieldReport,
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
  report_type: "community_activity" as ReportType,
  title: "",
  reporting_date: todayISO(),
  location: "",
  programme_id: "",
  activity_id: "",
  summary: "",
  participants_count: "",
  achievements: "",
  challenges: "",
};

export function VlcFieldReports({
  ws,
  reload,
}: {
  ws: VlcProgrammeWorkspace;
  reload: () => Promise<void>;
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [evidence, setEvidence] = useState<import("./vlcProgrammeData").EvidenceFile[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewComment, setReviewComment] = useState("");
  const [search, setSearch] = useState("");
  const { busy, flash, run } = useAction(reload);
  const me = ws.me;

  const programmeName = (id: string | null) => ws.programmes.find((p) => p.id === id)?.title ?? "—";
  const activityTitle = (id: string | null) => ws.activities.find((a) => a.id === id)?.title ?? "—";

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ws.fieldReports.filter(
      (r) => !q || r.title.toLowerCase().includes(q) || r.reference.toLowerCase().includes(q),
    );
  }, [ws.fieldReports, search]);

  const selected = ws.fieldReports.find((r) => r.id === selectedId) ?? null;

  const setF = (key: keyof typeof EMPTY_FORM, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const create = () =>
    run(async () => {
      if (!form.title.trim()) throw new Error("Report title is required.");
      const { error } = await db.from("vlc_field_reports").insert({
        report_type: form.report_type,
        title: form.title.trim(),
        reporting_date: form.reporting_date || todayISO(),
        location: form.location.trim() || null,
        programme_id: form.programme_id || null,
        activity_id: form.activity_id || null,
        summary: form.summary.trim() || null,
        participants_count: form.participants_count ? Number(form.participants_count) : null,
        achievements: form.achievements.trim() || null,
        challenges: form.challenges.trim() || null,
        evidence,
        submitted_by_staff_id: me.staffId,
        submitted_by_name: me.name || null,
      });
      if (error) throw error;
      setForm(EMPTY_FORM);
      setEvidence([]);
      setShowForm(false);
    }, "Field report submitted.");

  const review = (r: VlcFieldReport, status: ReportStatus) =>
    run(
      async () => {
        const { error } = await db
          .from("vlc_field_reports")
          .update({
            status,
            review_comment: reviewComment.trim() || null,
            reviewed_by: me.userId,
            reviewed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", r.id);
        if (error) throw error;
      },
      status === "reviewed" ? "Report marked reviewed." : "Report returned for correction.",
    );

  const open = (r: VlcFieldReport) => {
    setSelectedId(r.id);
    setReviewComment(r.review_comment ?? "");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">Field Activity Reporting</h2>
          <p className="text-sm text-muted-foreground">
            Community activities, training sessions, implementation progress, challenges and
            achievements.
          </p>
        </div>
        <PrimaryButton size="sm" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Close form" : "Submit field report"}
        </PrimaryButton>
      </div>

      {flash && <Notice tone={flash.tone}>{flash.text}</Notice>}

      {showForm && (
        <SectionCard
          title="New field report"
          description="Attach supporting evidence — photographs, attendance sheets, or documents."
        >
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              void create();
            }}
          >
            <Field label="Report type">
              <select
                className={inputCls}
                value={form.report_type}
                onChange={(e) => setF("report_type", e.target.value)}
              >
                {REPORT_TYPES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Title *">
              <input
                className={inputCls}
                maxLength={200}
                value={form.title}
                onChange={(e) => setF("title", e.target.value)}
              />
            </Field>
            <Field label="Reporting date">
              <input
                type="date"
                className={inputCls}
                value={form.reporting_date}
                onChange={(e) => setF("reporting_date", e.target.value)}
              />
            </Field>
            <Field label="Location">
              <input
                className={inputCls}
                value={form.location}
                onChange={(e) => setF("location", e.target.value)}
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
            <Field label="Participants count">
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.participants_count}
                onChange={(e) => setF("participants_count", e.target.value)}
              />
            </Field>
            <Field label="Summary" className="md:col-span-2">
              <textarea
                rows={2}
                className={inputCls}
                value={form.summary}
                onChange={(e) => setF("summary", e.target.value)}
              />
            </Field>
            <Field label="Achievements" className="md:col-span-2">
              <textarea
                rows={2}
                className={inputCls}
                value={form.achievements}
                onChange={(e) => setF("achievements", e.target.value)}
              />
            </Field>
            <Field label="Challenges" className="md:col-span-2">
              <textarea
                rows={2}
                className={inputCls}
                value={form.challenges}
                onChange={(e) => setF("challenges", e.target.value)}
              />
            </Field>
            <div className="md:col-span-2">
              <EvidenceUploader
                folder="field-reports"
                files={evidence}
                onChange={async (next) => setEvidence(next)}
              />
            </div>
            <div className="md:col-span-2 flex justify-end gap-2">
              <SecondaryButton type="button" onClick={() => setShowForm(false)}>
                Cancel
              </SecondaryButton>
              <PrimaryButton type="submit" disabled={busy}>
                {busy ? "Submitting…" : "Submit report"}
              </PrimaryButton>
            </div>
          </form>
        </SectionCard>
      )}

      <SectionCard title={`Field reports (${visible.length} of ${ws.fieldReports.length})`}>
        <input
          className={`${inputCls} mb-4`}
          placeholder="Search title or reference"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <DataTable
          headers={["Reference", "Report", "Type", "Date", "Submitted by", "Status", ""]}
          empty="No field reports submitted yet."
          rows={visible.map((r) => [
            <span className="font-mono text-xs whitespace-nowrap">{r.reference}</span>,
            <div className="min-w-[180px]">
              <div className="font-semibold text-foreground">{r.title}</div>
              <div className="text-xs text-muted-foreground">{programmeName(r.programme_id)}</div>
            </div>,
            labelOf(REPORT_TYPES, r.report_type),
            fmtDate(r.reporting_date),
            r.submitted_by_name ?? "—",
            <StatusBadge status={labelOf(REPORT_STATUSES, r.status)} />,
            <SecondaryButton size="sm" onClick={() => open(r)}>
              {selectedId === r.id ? "Viewing" : "Open"}
            </SecondaryButton>,
          ])}
        />
      </SectionCard>

      {selected && (
        <SectionCard
          title={`${selected.reference} · ${selected.title}`}
          description={`${labelOf(REPORT_TYPES, selected.report_type)} · ${fmtDate(selected.reporting_date)} · ${labelOf(REPORT_STATUSES, selected.status)}`}
          actions={
            <SecondaryButton size="sm" onClick={() => setSelectedId(null)}>
              Close
            </SecondaryButton>
          }
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Detail label="Location" value={selected.location} />
            <Detail label="Programme" value={programmeName(selected.programme_id)} />
            <Detail label="Activity" value={activityTitle(selected.activity_id)} />
            <Detail
              label="Participants"
              value={
                selected.participants_count != null ? String(selected.participants_count) : null
              }
            />
            <Detail label="Summary" value={selected.summary} />
            <Detail label="Achievements" value={selected.achievements} />
            <Detail label="Challenges" value={selected.challenges} />
            <Detail label="Submitted by" value={selected.submitted_by_name} />
          </div>

          <h3 className="mt-5 mb-2 text-sm font-semibold text-foreground">Supporting evidence</h3>
          <EvidenceList files={selected.evidence} />

          {me.isLead && selected.status === "submitted" && (
            <div className="mt-5 space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Lead review</h3>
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
                  onClick={() => void review(selected, "reviewed")}
                >
                  Mark reviewed
                </PrimaryButton>
                <SecondaryButton
                  size="sm"
                  disabled={busy}
                  onClick={() => void review(selected, "returned")}
                >
                  Return for correction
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

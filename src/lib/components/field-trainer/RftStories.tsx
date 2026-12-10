/**
 * Regional Field Trainer — Application 3: Success Stories.
 * Record success stories collected from field projects and communities,
 * with consent tracking and secure evidence storage. Stories are never
 * auto-published; beneficiary information stays restricted (RLS-scoped).
 */
import { useState } from "react";
import { Sparkles, Plus, Eye, Save, Send, ShieldCheck } from "lucide-react";
import {
  Field,
  inputCls,
  insertRecord,
  SubmitDraftButton,
  Modal,
  PageHeader,
  StatusBadge,
  TABLES,
  useRecords,
  formatDate,
  formatDateTime,
  AttachmentsList,
  type FieldTrainerContextValue,
  type SuccessStory,
} from "./RftShared";
import { FileUploader } from "../FileUploader";
import { toast } from "sonner";
import type { FileAttachment } from "@/lib/ims-types";

const STATUS_MAP: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  submitted: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
};
const CONSENT_MAP: Record<string, string> = {
  not_set: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
  granted: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
  denied: "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400",
  anonymous: "bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400",
};

export function RftStories({ ctx }: { ctx: FieldTrainerContextValue }) {
  const { rows, loading, error, reload } = useRecords<SuccessStory>(TABLES.stories);
  const [formOpen, setFormOpen] = useState(false);
  const [detail, setDetail] = useState<SuccessStory | null>(null);
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Success Stories"
        description="Record success stories collected from projects and communities. Beneficiary information is protected and never auto-published."
        icon={Sparkles}
        actions={
          <button
            onClick={() => setFormOpen(true)}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="w-4 h-4" /> Add Success Story
          </button>
        }
      />

      {loading && <p className="text-sm text-muted-foreground">Loading success stories…</p>}
      {error && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      )}
      {!loading && !error && rows.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center space-y-1">
          <Sparkles className="w-8 h-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-semibold text-foreground">No success stories recorded yet</p>
          <p className="text-xs text-muted-foreground">
            Collect and record your first success story.
          </p>
        </div>
      )}

      {!loading && !error && rows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="text-left px-3 py-2 font-semibold">Reference</th>
                <th className="text-left px-3 py-2 font-semibold">Title</th>
                <th className="text-left px-3 py-2 font-semibold">Project / Community</th>
                <th className="text-left px-3 py-2 font-semibold">Collected</th>
                <th className="text-left px-3 py-2 font-semibold">Recorded By</th>
                <th className="text-left px-3 py-2 font-semibold">Consent</th>
                <th className="text-left px-3 py-2 font-semibold">Status</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.record_id} className="hover:bg-muted/20">
                  <td className="px-3 py-2 font-mono text-[11px] text-muted-foreground">
                    {r.reference}
                  </td>
                  <td className="px-3 py-2 font-medium text-foreground">{r.title}</td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {[r.community, r.region].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {formatDate(r.collection_date)}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">{r.recorded_by || "—"}</td>
                  <td className="px-3 py-2">
                    <StatusBadge status={r.consent_status} map={CONSENT_MAP} />
                  </td>
                  <td className="px-3 py-2">
                    <StatusBadge status={r.status} map={STATUS_MAP} />
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-3">
                      {r.status === "draft" && (
                        <SubmitDraftButton
                          table={TABLES.stories}
                          recordId={r.record_id}
                          onDone={() => void reload()}
                        />
                      )}
                      <button
                        onClick={() => setDetail(r)}
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Story
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <StoryForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        ctx={ctx}
        submitting={submitting}
        setSubmitting={setSubmitting}
        onSaved={() => {
          setFormOpen(false);
          void reload();
        }}
      />
      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title="Success Story Details"
        wide
      >
        {detail && <StoryDetail r={detail} />}
      </Modal>
    </div>
  );
}

function StoryForm({
  open,
  onClose,
  ctx,
  submitting,
  setSubmitting,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  ctx: FieldTrainerContextValue;
  submitting: boolean;
  setSubmitting: (b: boolean) => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [region, setRegion] = useState("");
  const [community, setCommunity] = useState("");
  const [programme, setProgramme] = useState("");
  const [background, setBackground] = useState("");
  const [intervention, setIntervention] = useState("");
  const [results, setResults] = useState("");
  const [description, setDescription] = useState("");
  const [outcomes, setOutcomes] = useState("");
  const [consent, setConsent] = useState<"not_set" | "granted" | "denied" | "anonymous">("not_set");
  const [consentNotes, setConsentNotes] = useState("");
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);

  const reset = () => {
    setTitle("");
    setDate("");
    setRegion("");
    setCommunity("");
    setProgramme("");
    setBackground("");
    setIntervention("");
    setResults("");
    setDescription("");
    setOutcomes("");
    setConsent("not_set");
    setConsentNotes("");
    setAttachments([]);
  };

  const buildRow = (status: "draft" | "submitted") => ({
    reference: makeStoryRef(ctx.staffId),
    title: title.trim(),
    collection_date: date || null,
    region: region.trim(),
    community: community.trim(),
    programme: programme.trim(),
    background: background.trim(),
    intervention: intervention.trim(),
    results: results.trim(),
    description: description.trim(),
    outcomes: outcomes.trim(),
    recorded_by: ctx.staffName ?? "",
    consent_status: consent,
    consent_notes: consentNotes.trim(),
    attachments,
    status,
    submitted_at: status === "submitted" ? new Date().toISOString() : null,
  });

  const save = async (status: "draft" | "submitted") => {
    if (!title.trim()) {
      toast.error("Story title is required.");
      return;
    }
    setSubmitting(true);
    try {
      await insertRecord(TABLES.stories, buildRow(status));
      toast.success(
        status === "draft" ? "Success story saved as draft." : "Success story submitted.",
      );
      reset();
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save the success story.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Add Success Story" wide>
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <Field label="Story Title" required>
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
        </div>
        <Field label="Collection Date">
          <input
            type="date"
            className={inputCls}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <Field label="Region / Project">
          <input className={inputCls} value={region} onChange={(e) => setRegion(e.target.value)} />
        </Field>
        <Field label="Community">
          <input
            className={inputCls}
            value={community}
            onChange={(e) => setCommunity(e.target.value)}
          />
        </Field>
        <Field label="Programme">
          <input
            className={inputCls}
            placeholder="e.g. VLC Programme 2026"
            value={programme}
            onChange={(e) => setProgramme(e.target.value)}
          />
        </Field>
        <Field label="Recorded By">
          <input className={inputCls} value={ctx.staffName ?? ""} readOnly />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Story Background / Context">
            <textarea
              className={inputCls}
              rows={2}
              value={background}
              onChange={(e) => setBackground(e.target.value)}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Intervention">
            <textarea
              className={inputCls}
              rows={2}
              value={intervention}
              onChange={(e) => setIntervention(e.target.value)}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Results">
            <textarea
              className={inputCls}
              rows={2}
              value={results}
              onChange={(e) => setResults(e.target.value)}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Story Description">
            <textarea
              className={inputCls}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Changes / Positive Outcomes Observed">
            <textarea
              className={inputCls}
              rows={2}
              value={outcomes}
              onChange={(e) => setOutcomes(e.target.value)}
            />
          </Field>
        </div>
        <Field
          label="Permission / Consent Status"
          hint="Required when personal information or media is involved."
        >
          <select
            className={inputCls}
            value={consent}
            onChange={(e) => setConsent(e.target.value as typeof consent)}
          >
            <option value="not_set">Not set</option>
            <option value="granted">Consent granted</option>
            <option value="denied">Consent denied</option>
            <option value="anonymous">Anonymised / identity omitted</option>
          </select>
        </Field>
        <Field label="Consent Notes">
          <input
            className={inputCls}
            value={consentNotes}
            onChange={(e) => setConsentNotes(e.target.value)}
          />
        </Field>
        <div className="sm:col-span-2">
          <FileUploader
            category="field-story"
            attachments={attachments}
            onUploaded={(att) => setAttachments((prev) => [...prev, att])}
            onRemoved={(id) => setAttachments((prev) => prev.filter((a) => a.id !== id))}
            label="Supporting Evidence / Attachment (optional)"
          />
        </div>
        <div className="sm:col-span-2 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 p-3 flex gap-2">
          <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-[11px] text-amber-800 dark:text-amber-300">
            Success stories may contain personal information about community members. Do not publish
            stories automatically and minimise identity details when appropriate. Access is
            restricted to authorized users.
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2 border-t border-border">
        <button
          onClick={() => save("draft")}
          disabled={submitting}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg border border-border bg-card hover:bg-muted/40"
        >
          <Save className="w-4 h-4" /> Save Draft
        </button>
        <button
          onClick={() => save("submitted")}
          disabled={submitting}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Send className="w-4 h-4" /> Submit Story
        </button>
      </div>
    </Modal>
  );
}

function StoryDetail({ r }: { r: SuccessStory }) {
  return (
    <div className="space-y-3 text-sm">
      <Row label="Reference" value={r.reference} mono />
      <Row label="Title" value={r.title} />
      <Row label="Collection Date" value={formatDate(r.collection_date)} />
      <Row label="Region / Project" value={r.region || "—"} />
      <Row label="Community" value={r.community || "—"} />
      <Row label="Programme" value={r.programme || "—"} />
      <Row label="Recorded By" value={r.recorded_by || "—"} />
      <Row label="Background" value={r.background || "—"} />
      <Row label="Intervention" value={r.intervention || "—"} />
      <Row label="Results" value={r.results || "—"} />
      <Row label="Description" value={r.description || "—"} />
      <Row label="Outcomes" value={r.outcomes || "—"} />
      <Row label="Consent" value={<StatusBadge status={r.consent_status} map={CONSENT_MAP} />} />
      <Row label="Consent Notes" value={r.consent_notes || "—"} />
      <Row label="Status" value={<StatusBadge status={r.status} map={STATUS_MAP} />} />
      <Row label="Submitted At" value={formatDateTime(r.submitted_at)} />
      <Row label="Created" value={formatDateTime(r.created_at)} />
      <div>
        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
          Supporting Photographs / Documents
        </span>
        <div className="mt-1">
          <AttachmentsList attachments={r.attachments} />
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-2 py-1 border-b border-border/60">
      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
        {label}
      </span>
      <span className={`col-span-2 text-foreground ${mono ? "font-mono text-[11px]" : ""}`}>
        {value}
      </span>
    </div>
  );
}

function makeStoryRef(staffId: string | null): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(Math.random() * 1e6)
    .toString(36)
    .toUpperCase()
    .padStart(4, "0");
  return `SS-${staffId ? staffId.replace(/\s+/g, "").slice(0, 6) : "RFT"}-${stamp}-${rand}`;
}

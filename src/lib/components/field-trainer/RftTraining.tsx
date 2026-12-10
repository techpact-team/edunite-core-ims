/**
 * Regional Field Trainer — Application 2: Training Sessions.
 * Record training sessions conducted in the field, with history and a
 * details view. Records persist in Cloud (RLS-scoped to the trainer).
 */
import { useCallback, useMemo, useState } from "react";
import { GraduationCap, Plus, Eye, Save, Send } from "lucide-react";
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
  type FieldTrainerContextValue,
  type TrainingSession,
} from "./RftShared";
import { FileUploader } from "../FileUploader";
import { toast } from "sonner";
import type { FileAttachment } from "@/lib/ims-types";

const STATUS_MAP: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  submitted: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
};

export function RftTraining({ ctx }: { ctx: FieldTrainerContextValue }) {
  const { rows, loading, error, reload } = useRecords<TrainingSession>(TABLES.training);
  const [formOpen, setFormOpen] = useState(false);
  const [detail, setDetail] = useState<TrainingSession | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const openNew = () => {
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Training Sessions"
        description="Record training sessions conducted in your assigned field projects and communities."
        icon={GraduationCap}
        actions={
          <button
            onClick={openNew}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="w-4 h-4" /> Record Training
          </button>
        }
      />

      {loading && <p className="text-sm text-muted-foreground">Loading training sessions…</p>}
      {error && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      )}
      {!loading && !error && rows.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center space-y-1">
          <GraduationCap className="w-8 h-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-semibold text-foreground">No training sessions recorded yet</p>
          <p className="text-xs text-muted-foreground">
            Record your first training session to begin.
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
                <th className="text-left px-3 py-2 font-semibold">Date</th>
                <th className="text-left px-3 py-2 font-semibold">Location</th>
                <th className="text-left px-3 py-2 font-semibold">Category</th>
                <th className="text-left px-3 py-2 font-semibold">Participants</th>
                <th className="text-left px-3 py-2 font-semibold">Attendance</th>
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
                  <td className="px-3 py-2 text-muted-foreground">{formatDate(r.training_date)}</td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {[r.training_location, r.community, r.district, r.region]
                      .filter(Boolean)
                      .join(", ") || "—"}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">{r.category || "—"}</td>
                  <td className="px-3 py-2 text-muted-foreground">{r.participants ?? "—"}</td>
                  <td className="px-3 py-2 text-muted-foreground">{r.attendance ?? "—"}</td>
                  <td className="px-3 py-2">
                    <StatusBadge status={r.status} map={STATUS_MAP} />
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-3">
                      {r.status === "draft" && (
                        <SubmitDraftButton
                          table={TABLES.training}
                          recordId={r.record_id}
                          onDone={() => void reload()}
                        />
                      )}
                      <button
                        onClick={() => setDetail(r)}
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TrainingForm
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
        title="Training Session Details"
        wide
      >
        {detail && <TrainingDetail r={detail} />}
      </Modal>
    </div>
  );
}

function TrainingForm({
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
  const [district, setDistrict] = useState("");
  const [community, setCommunity] = useState("");
  const [trainingLocation, setTrainingLocation] = useState("");
  const [topic, setTopic] = useState("");
  const [category, setCategory] = useState("");
  const [facilitator, setFacilitator] = useState("");
  const [description, setDescription] = useState("");
  const [participants, setParticipants] = useState("");
  const [attendance, setAttendance] = useState("");
  const [outcomes, setOutcomes] = useState("");
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);

  const reset = () => {
    setTitle("");
    setDate("");
    setRegion("");
    setDistrict("");
    setCommunity("");
    setTrainingLocation("");
    setTopic("");
    setCategory("");
    setFacilitator("");
    setDescription("");
    setParticipants("");
    setAttendance("");
    setOutcomes("");
    setAttachments([]);
  };

  const buildRow = (status: "draft" | "submitted") => ({
    reference: makeTrainingRef(ctx.staffId),
    title: title.trim(),
    training_date: date || null,
    region: region.trim(),
    district: district.trim(),
    community: community.trim(),
    training_location: trainingLocation.trim(),
    topic: topic.trim(),
    category: category.trim(),
    facilitator: facilitator.trim(),
    description: description.trim(),
    participants: participants ? Number(participants) : null,
    attendance: attendance ? Number(attendance) : null,
    trainer_name: ctx.staffName ?? "",
    outcomes: outcomes.trim(),
    attachments,
    status,
    submitted_at: status === "submitted" ? new Date().toISOString() : null,
  });

  const save = async (status: "draft" | "submitted") => {
    if (!title.trim()) {
      toast.error("Training title is required.");
      return;
    }
    setSubmitting(true);
    try {
      await insertRecord(TABLES.training, buildRow(status));
      toast.success(
        status === "draft" ? "Training session saved as draft." : "Training session submitted.",
      );
      reset();
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save the training session.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Record Training Session" wide>
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <Field label="Training Session Title" required>
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
        </div>
        <Field label="Training Date">
          <input
            type="date"
            className={inputCls}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <Field label="Region / Assigned Project Area">
          <input className={inputCls} value={region} onChange={(e) => setRegion(e.target.value)} />
        </Field>
        <Field label="District">
          <input
            className={inputCls}
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
          />
        </Field>
        <Field label="Community / Project Location">
          <input
            className={inputCls}
            value={community}
            onChange={(e) => setCommunity(e.target.value)}
          />
        </Field>
        <Field label="Training Location / Venue">
          <input
            className={inputCls}
            value={trainingLocation}
            onChange={(e) => setTrainingLocation(e.target.value)}
          />
        </Field>
        <Field label="Training Topic">
          <input className={inputCls} value={topic} onChange={(e) => setTopic(e.target.value)} />
        </Field>
        <Field label="Training Category">
          <input
            className={inputCls}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
        </Field>
        <Field label="Facilitator">
          <input
            className={inputCls}
            value={facilitator}
            onChange={(e) => setFacilitator(e.target.value)}
          />
        </Field>
        <Field label="Number of Participants" hint="Leave blank if not known.">
          <input
            type="number"
            min="0"
            className={inputCls}
            value={participants}
            onChange={(e) => setParticipants(e.target.value)}
          />
        </Field>
        <Field label="Attendance (actual)" hint="Number who actually attended.">
          <input
            type="number"
            min="0"
            className={inputCls}
            value={attendance}
            onChange={(e) => setAttendance(e.target.value)}
          />
        </Field>
        <Field label="Trainer Name">
          <input className={inputCls} value={ctx.staffName ?? ""} readOnly />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Training Description">
            <textarea
              className={inputCls}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Training Outcomes / Remarks">
            <textarea
              className={inputCls}
              rows={2}
              value={outcomes}
              onChange={(e) => setOutcomes(e.target.value)}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <FileUploader
            category="field-training"
            attachments={attachments}
            onUploaded={(att) => setAttachments((prev) => [...prev, att])}
            onRemoved={(id) => setAttachments((prev) => prev.filter((a) => a.id !== id))}
            label="Supporting Attachment (optional)"
          />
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
          <Send className="w-4 h-4" /> Submit Training Report
        </button>
      </div>
    </Modal>
  );
}

function TrainingDetail({ r }: { r: TrainingSession }) {
  return (
    <div className="space-y-3 text-sm">
      <Row label="Reference" value={r.reference} mono />
      <Row label="Status" value={<StatusBadge status={r.status} map={STATUS_MAP} />} />
      <Row label="Title" value={r.title} />
      <Row label="Training Date" value={formatDate(r.training_date)} />
      <Row label="Region / Project" value={r.region || "—"} />
      <Row label="District" value={r.district || "—"} />
      <Row label="Community" value={r.community || "—"} />
      <Row label="Training Location / Venue" value={r.training_location || "—"} />
      <Row label="Category" value={r.category || "—"} />
      <Row label="Topic" value={r.topic || "—"} />
      <Row label="Facilitator" value={r.facilitator || "—"} />
      <Row label="Participants" value={r.participants != null ? String(r.participants) : "—"} />
      <Row label="Attendance (actual)" value={r.attendance != null ? String(r.attendance) : "—"} />
      <Row label="Trainer" value={r.trainer_name || "—"} />
      <Row label="Description" value={r.description || "—"} />
      <Row label="Outcomes / Remarks" value={r.outcomes || "—"} />
      <Row label="Submitted At" value={formatDateTime(r.submitted_at)} />
      <Row label="Created" value={formatDateTime(r.created_at)} />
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

function makeTrainingRef(staffId: string | null): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(Math.random() * 1e6)
    .toString(36)
    .toUpperCase()
    .padStart(4, "0");
  return `TR-${staffId ? staffId.replace(/\s+/g, "").slice(0, 6) : "RFT"}-${stamp}-${rand}`;
}

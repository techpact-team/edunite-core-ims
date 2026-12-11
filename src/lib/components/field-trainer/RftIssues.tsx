/**
 * Regional Field Trainer — Application 4: Corrected Issues.
 * Document field problems that have been corrected, with a minimal lifecycle
 * (reported → in progress → corrected → verified). "Corrected" is only set
 * when the trainer records the corrective action; "Verified" only when a
 * separately authorized person confirms (status is advanced manually).
 */
import { useState } from "react";
import { Wrench, Plus, Eye, Save } from "lucide-react";
import {
  Field,
  inputCls,
  insertRecord,
  updateRecord,
  Modal,
  PageHeader,
  StatusBadge,
  TABLES,
  useRecords,
  formatDate,
  formatDateTime,
  AttachmentsList,
  type FieldTrainerContextValue,
  type CorrectedIssue,
} from "./RftShared";
import { FileUploader } from "../FileUploader";
import { toast } from "sonner";
import type { FileAttachment } from "@/lib/ims-types";

const STATUS_MAP: Record<string, string> = {
  reported: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
  in_progress: "bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400",
  corrected: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
  verified: "bg-primary/15 text-primary",
};

export function RftIssues({ ctx }: { ctx: FieldTrainerContextValue }) {
  const { rows, loading, error, reload } = useRecords<CorrectedIssue>(TABLES.issues);
  const [formOpen, setFormOpen] = useState(false);
  const [detail, setDetail] = useState<CorrectedIssue | null>(null);
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Corrected Issues"
        description="Record field issues that have been identified and subsequently corrected, with their corrective action and outcome."
        icon={Wrench}
        actions={
          <button
            onClick={() => setFormOpen(true)}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="w-4 h-4" /> Record Corrected Issue
          </button>
        }
      />

      {loading && <p className="text-sm text-muted-foreground">Loading corrected issues…</p>}
      {error && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      )}
      {!loading && !error && rows.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center space-y-1">
          <Wrench className="w-8 h-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-semibold text-foreground">No corrected issues recorded yet</p>
          <p className="text-xs text-muted-foreground">
            Record a field issue and its corrective action.
          </p>
        </div>
      )}

      {!loading && !error && rows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="text-left px-3 py-2 font-semibold">Reference</th>
                <th className="text-left px-3 py-2 font-semibold">Project / Community</th>
                <th className="text-left px-3 py-2 font-semibold">Identified</th>
                <th className="text-left px-3 py-2 font-semibold">Corrected</th>
                <th className="text-left px-3 py-2 font-semibold">Corrective Action</th>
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
                  <td className="px-3 py-2 text-muted-foreground">
                    {[r.community, r.region].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {formatDate(r.date_identified)}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {formatDate(r.date_corrected)}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground max-w-[220px] truncate">
                    {r.corrective_action || "—"}
                  </td>
                  <td className="px-3 py-2">
                    <StatusBadge status={r.status} map={STATUS_MAP} />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      onClick={() => setDetail(r)}
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <IssueForm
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
        title="Corrected Issue Details"
        wide
      >
        {detail && (
          <IssueDetail
            r={detail}
            ctx={ctx}
            onUpdated={(updated) => {
              setDetail(updated);
              void reload();
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function IssueForm({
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
  const [region, setRegion] = useState("");
  const [district, setDistrict] = useState("");
  const [community, setCommunity] = useState("");
  const [dateIdentified, setDateIdentified] = useState("");
  const [issueDesc, setIssueDesc] = useState("");
  const [correctiveAction, setCorrectiveAction] = useState("");
  const [responsiblePerson, setResponsiblePerson] = useState("");
  const [actionDeadline, setActionDeadline] = useState("");
  const [progress, setProgress] = useState("");
  const [dateCorrected, setDateCorrected] = useState("");
  const [correctedBy, setCorrectedBy] = useState("");
  const [outcome, setOutcome] = useState("");
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);

  const reset = () => {
    setTitle("");
    setRegion("");
    setDistrict("");
    setCommunity("");
    setDateIdentified("");
    setIssueDesc("");
    setCorrectiveAction("");
    setResponsiblePerson("");
    setActionDeadline("");
    setProgress("");
    setDateCorrected("");
    setCorrectedBy("");
    setOutcome("");
    setAttachments([]);
  };

  const save = async () => {
    if (!title.trim()) {
      toast.error("Issue title is required.");
      return;
    }
    setSubmitting(true);
    try {
      // "Corrected" status is only set when the trainer records the corrective action.
      const status: CorrectedIssue["status"] = correctiveAction.trim() ? "corrected" : "reported";
      await insertRecord(TABLES.issues, {
        reference: makeIssueRef(ctx.staffId),
        title: title.trim(),
        region: region.trim(),
        district: district.trim(),
        community: community.trim(),
        date_identified: dateIdentified || null,
        issue_description: issueDesc.trim(),
        corrective_action: correctiveAction.trim(),
        responsible_person: responsiblePerson.trim(),
        action_deadline: actionDeadline || null,
        progress: progress.trim(),
        date_corrected: dateCorrected || null,
        corrected_by: correctedBy.trim(),
        outcome: outcome.trim(),
        attachments,
        status,
      });
      toast.success("Corrective action recorded.");
      reset();
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save the corrected issue.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Record Corrected Issue" wide>
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <Field label="Issue Title" required>
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
        </div>
        <Field label="Region">
          <input className={inputCls} value={region} onChange={(e) => setRegion(e.target.value)} />
        </Field>
        <Field label="District">
          <input
            className={inputCls}
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
          />
        </Field>
        <Field label="Project / Community">
          <input
            className={inputCls}
            value={community}
            onChange={(e) => setCommunity(e.target.value)}
          />
        </Field>
        <Field label="Responsible Person">
          <input
            className={inputCls}
            value={responsiblePerson}
            onChange={(e) => setResponsiblePerson(e.target.value)}
          />
        </Field>
        <Field label="Date Identified">
          <input
            type="date"
            className={inputCls}
            value={dateIdentified}
            onChange={(e) => setDateIdentified(e.target.value)}
          />
        </Field>
        <Field label="Action Deadline">
          <input
            type="date"
            className={inputCls}
            value={actionDeadline}
            onChange={(e) => setActionDeadline(e.target.value)}
          />
        </Field>
        <Field label="Date Corrected">
          <input
            type="date"
            className={inputCls}
            value={dateCorrected}
            onChange={(e) => setDateCorrected(e.target.value)}
          />
        </Field>
        <Field label="Corrected By">
          <input
            className={inputCls}
            value={correctedBy}
            onChange={(e) => setCorrectedBy(e.target.value)}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Issue Description">
            <textarea
              className={inputCls}
              rows={2}
              value={issueDesc}
              onChange={(e) => setIssueDesc(e.target.value)}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field
            label="Corrective Action Taken"
            hint="Recording this marks the issue as 'Corrected'."
          >
            <textarea
              className={inputCls}
              rows={2}
              value={correctiveAction}
              onChange={(e) => setCorrectiveAction(e.target.value)}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Progress / Implementation Notes">
            <textarea
              className={inputCls}
              rows={2}
              value={progress}
              onChange={(e) => setProgress(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Recorded By">
          <input className={inputCls} value={ctx.staffName ?? ""} readOnly />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Outcome / Resolution Details">
            <textarea
              className={inputCls}
              rows={2}
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <FileUploader
            category="field-issue"
            attachments={attachments}
            onUploaded={(att) => setAttachments((prev) => [...prev, att])}
            onRemoved={(id) => setAttachments((prev) => prev.filter((a) => a.id !== id))}
            label="Supporting Evidence (optional)"
          />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2 border-t border-border">
        <button
          onClick={save}
          disabled={submitting}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Save className="w-4 h-4" /> Save Record
        </button>
      </div>
    </Modal>
  );
}

function IssueDetail({
  r,
  ctx,
  onUpdated,
}: {
  r: CorrectedIssue;
  ctx: FieldTrainerContextValue;
  onUpdated: (r: CorrectedIssue) => void;
}) {
  const [saving, setSaving] = useState(false);
  const advance = async (next: CorrectedIssue["status"]) => {
    setSaving(true);
    try {
      const patch: Record<string, unknown> = { status: next };
      // Verification identity and timestamp are enforced and stamped by the database.
      const updated = await updateRecord<Record<string, unknown>>(
        TABLES.issues,
        r.record_id,
        patch,
      );
      toast.success(`Status updated to "${next.replace(/_/g, " ")}".`);
      onUpdated(updated as unknown as CorrectedIssue);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="space-y-3 text-sm">
      <Row label="Reference" value={r.reference} mono />
      <Row label="Title" value={r.title} />
      <Row label="Region" value={r.region || "—"} />
      <Row label="District" value={r.district || "—"} />
      <Row label="Project / Community" value={r.community || "—"} />
      <Row label="Responsible Person" value={r.responsible_person || "—"} />
      <Row label="Action Deadline" value={formatDate(r.action_deadline)} />
      <Row label="Date Identified" value={formatDate(r.date_identified)} />
      <Row label="Date Corrected" value={formatDate(r.date_corrected)} />
      <Row label="Issue Description" value={r.issue_description || "—"} />
      <Row label="Corrective Action" value={r.corrective_action || "—"} />
      <Row label="Progress / Notes" value={r.progress || "—"} />
      <Row label="Corrected By" value={r.corrected_by || "—"} />
      <Row label="Verified By" value={r.verified_by || "—"} />
      <Row label="Verified At" value={formatDateTime(r.verified_at)} />
      <Row label="Outcome" value={r.outcome || "—"} />
      <Row label="Status" value={<StatusBadge status={r.status} map={STATUS_MAP} />} />
      <Row label="Created" value={formatDateTime(r.created_at)} />
      <div>
        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
          Supporting Evidence
        </span>
        <div className="mt-1">
          <AttachmentsList attachments={r.attachments} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
        <span className="text-[11px] text-muted-foreground self-center mr-1">Advance status:</span>
        {r.status !== "in_progress" && r.status !== "verified" && (
          <button
            disabled={saving}
            onClick={() => advance("in_progress")}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-muted/40"
          >
            In Progress
          </button>
        )}
        {r.status !== "corrected" && r.status !== "verified" && (
          <button
            disabled={saving}
            onClick={() => advance("corrected")}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
          >
            Mark Corrected
          </button>
        )}
        {ctx.isNationalCoordinator && r.status === "corrected" && (
          <button
            disabled={saving}
            onClick={() => advance("verified")}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
            title="Independent National Coordinator verification required."
          >
            Mark Verified
          </button>
        )}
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

function makeIssueRef(staffId: string | null): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(Math.random() * 1e6)
    .toString(36)
    .toUpperCase()
    .padStart(4, "0");
  return `CI-${staffId ? staffId.replace(/\s+/g, "").slice(0, 6) : "RFT"}-${stamp}-${rand}`;
}

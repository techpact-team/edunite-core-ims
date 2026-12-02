/**
 * ReportingForms — Scope of Work + Operational Report forms for the staff
 * Operational Reporting workspace.
 *
 * Extracted from OperationalReporting.tsx so that each form stays small and
 * focused. Both forms now include a Cloud Storage-backed document upload
 * area so staff can attach supporting evidence to any submission.
 */
import { useState } from "react";
import { Send, Paperclip } from "lucide-react";
import { PrimaryButton, SecondaryButton } from "./ui-primitives";
import { TaskDocumentUploader } from "./staff/TaskDocumentUploader";
import { type TaskAttachment } from "./staff/use-task-attachments";
import {
  type ReportingWorkspace,
  type ScopeOfWork,
  type OperationalReport,
} from "../types/reporting-framework";

async function saveAction(action: string, payload: Record<string, unknown>) {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data, error } = await (supabase.rpc as any)("emis_reporting_save", {
    p_action: action,
    p_data: payload,
  });
  if (error) throw error;
  return data;
}

function errorMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e)
    return String((e as { message: string }).message);
  return "An error occurred.";
}

function attachmentMeta(att: TaskAttachment[]) {
  return (att ?? []).map((a) => ({
    id: a.id,
    name: a.name,
    mimeType: a.mimeType,
    size: a.size,
    storagePath: a.storagePath,
    uploadedAt: a.uploadedAt,
  }));
}

function AttachmentSection({
  attachments,
  onChange,
  folder,
}: {
  attachments: TaskAttachment[];
  onChange: (next: TaskAttachment[]) => void;
  folder: string;
}) {
  return (
    <div className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 space-y-1.5">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900 dark:text-emerald-300">
        <Paperclip className="h-3 w-3" />
        Supporting Documents
      </div>
      <p className="text-[11px] text-muted-foreground">
        Attach any supporting document — any type up to 100 MB. Video is not allowed.
      </p>
      <TaskDocumentUploader
        attachments={attachments}
        onAttachmentsChange={onChange}
        folder={folder}
        compact
      />
    </div>
  );
}

// ── Scope of Work Form ──────────────────────────────────────────────────────

export function SoWForm({
  onDone,
  editing,
}: {
  onDone: () => void | Promise<void>;
  editing?: ScopeOfWork | undefined;
}) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [period, setPeriod] = useState(editing?.period_label ?? "");
  const [responsibilities, setResponsibilities] = useState(editing?.responsibilities ?? "");
  const [activities, setActivities] = useState(editing?.key_activities ?? "");
  const [deliverables, setDeliverables] = useState(editing?.deliverables ?? "");
  const [reportingPeriod, setReportingPeriod] = useState(editing?.reporting_period ?? "");
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const handleSave = async (submit: boolean) => {
    setErr("");
    if (!title.trim() || !responsibilities.trim() || !period.trim()) {
      setErr("Title, period, and responsibilities are required.");
      return;
    }
    setBusy(true);
    try {
      if (editing && editing.status === "returned") {
        await saveAction("sow.resubmit", {
          id: editing.id,
          title,
          responsibilities,
          key_activities: activities,
          deliverables,
          reporting_period: reportingPeriod,
          attachments: attachmentMeta(attachments),
        });
      } else {
        await saveAction(submit ? "sow.submit" : "sow.draft", {
          title,
          period_label: period,
          responsibilities,
          key_activities: activities,
          deliverables,
          reporting_period: reportingPeriod,
          attachments: attachmentMeta(attachments),
        });
      }
      onDone();
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 p-4 border border-border rounded-xl bg-card">
      <p className="text-sm font-semibold text-foreground">
        {editing ? "Revise Scope of Work" : "New Scope of Work"}
      </p>
      {err && <p className="text-sm text-destructive">{err}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Title *</label>
          <input
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Scope of Work — Q4 2026"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Period *</label>
          <input
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            placeholder="e.g. Q4 2026 / Week 47"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">
          Responsibilities & Assigned Duties *
        </label>
        <textarea
          rows={4}
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          value={responsibilities}
          onChange={(e) => setResponsibilities(e.target.value)}
          placeholder="Describe the duties, responsibilities, and expected results for this period..."
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Key Activities</label>
          <textarea
            rows={3}
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            value={activities}
            onChange={(e) => setActivities(e.target.value)}
            placeholder="List planned activities..."
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Deliverables</label>
          <textarea
            rows={3}
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            value={deliverables}
            onChange={(e) => setDeliverables(e.target.value)}
            placeholder="Expected outputs and deliverables..."
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Reporting Cycle</label>
        <input
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          value={reportingPeriod}
          onChange={(e) => setReportingPeriod(e.target.value)}
          placeholder="e.g. Weekly / Monthly"
        />
      </div>

      <AttachmentSection
        attachments={attachments}
        onChange={setAttachments}
        folder="sow"
      />

      <div className="flex gap-2 justify-end flex-wrap">
        <SecondaryButton onClick={onDone} disabled={busy}>
          Cancel
        </SecondaryButton>
        <SecondaryButton onClick={() => handleSave(false)} disabled={busy}>
          Save Draft
        </SecondaryButton>
        <PrimaryButton onClick={() => handleSave(true)} disabled={busy}>
          <Send className="w-4 h-4" />
          Submit to HR
        </PrimaryButton>
      </div>
    </div>
  );
}

// ── Operational Report Form ──────────────────────────────────────────────────

export function OprForm({
  routes,
  onDone,
  editing,
}: {
  routes: ReportingWorkspace["routes"];
  onDone: () => void | Promise<void>;
  editing?: OperationalReport | undefined;
}) {
  const operationalRoutes = routes.filter((r) => r.category === "operational");
  const [recipientId, setRecipientId] = useState(
    editing?.recipient_staff_id ?? operationalRoutes[0]?.recipient_staff_id ?? "",
  );
  const selectedRoute = operationalRoutes.find((r) => r.recipient_staff_id === recipientId);

  const [period, setPeriod] = useState(editing?.period_label ?? "");
  const [category, setCategory] = useState(editing?.report_category ?? "");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [summary, setSummary] = useState(editing?.summary ?? "");
  const [achievements, setAchievements] = useState(editing?.achievements ?? "");
  const [challenges, setChallenges] = useState(editing?.challenges ?? "");
  const [nextSteps, setNextSteps] = useState(editing?.next_steps ?? "");
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (operationalRoutes.length === 0) {
    return (
      <div className="p-4 border border-border rounded-xl bg-card text-sm text-muted-foreground">
        No operational reporting routes have been configured for your account. Contact the Super
        Admin to set up your reporting relationship.
      </div>
    );
  }

  const handleSave = async (submit: boolean) => {
    setErr("");
    if (!title.trim() || !summary.trim() || !period.trim()) {
      setErr("Title, period, and summary are required.");
      return;
    }
    if (!recipientId) {
      setErr("Select a recipient.");
      return;
    }
    setBusy(true);
    try {
      if (editing && editing.status === "changes_requested") {
        await saveAction("opr.resubmit", {
          id: editing.id,
          title,
          summary,
          achievements,
          challenges,
          next_steps: nextSteps,
          attachments: attachmentMeta(attachments),
        });
      } else {
        await saveAction(submit ? "opr.submit" : "opr.draft", {
          recipient_staff_id: recipientId,
          department_code: selectedRoute?.department_code ?? "",
          report_category: category || "General",
          period_label: period,
          title,
          summary,
          achievements,
          challenges,
          next_steps: nextSteps,
          attachments: attachmentMeta(attachments),
        });
      }
      onDone();
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 p-4 border border-border rounded-xl bg-card">
      <p className="text-sm font-semibold text-foreground">
        {editing ? "Revise Operational Report" : "New Operational Report"}
      </p>
      {err && <p className="text-sm text-destructive">{err}</p>}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Submit To *</label>
          <select
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={recipientId}
            onChange={(e) => setRecipientId(e.target.value)}
            disabled={!!editing}
          >
            {operationalRoutes.map((r) => (
              <option key={r.recipient_staff_id} value={r.recipient_staff_id}>
                {r.recipient_name} — {r.recipient_position}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Period *</label>
          <input
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            placeholder="e.g. Week 47, Nov 2026"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Report Category</label>
          <input
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="e.g. Technical, Learner Engagement"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Report Title *</label>
        <input
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. VLC Technical Report — Week 47"
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Summary *</label>
        <textarea
          rows={3}
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Overall summary of activities for this period..."
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Achievements", val: achievements, set: setAchievements },
          { label: "Challenges", val: challenges, set: setChallenges },
          { label: "Next Steps", val: nextSteps, set: setNextSteps },
        ].map(({ label, val, set }) => (
          <div key={label} className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">{label}</label>
            <textarea
              rows={3}
              className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              value={val}
              onChange={(e) => set(e.target.value)}
              placeholder={`${label}...`}
            />
          </div>
        ))}
      </div>

      <AttachmentSection
        attachments={attachments}
        onChange={setAttachments}
        folder="opr"
      />

      <div className="flex gap-2 justify-end flex-wrap">
        <SecondaryButton onClick={onDone} disabled={busy}>
          Cancel
        </SecondaryButton>
        <SecondaryButton onClick={() => handleSave(false)} disabled={busy}>
          Save Draft
        </SecondaryButton>
        <PrimaryButton onClick={() => handleSave(true)} disabled={busy}>
          <Send className="w-4 h-4" />
          Submit Report
        </PrimaryButton>
      </div>
    </div>
  );
}
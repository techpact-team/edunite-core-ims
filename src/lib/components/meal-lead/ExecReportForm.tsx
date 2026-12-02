import { useState } from "react";
import { Send, Paperclip } from "lucide-react";
import { PrimaryButton, SecondaryButton } from "../ui-primitives";
import { type ExecutiveReport, type ReportingWorkspace } from "../../types/reporting-framework";
import { errorMsg, saveAction } from "./MealLeadHelpers";
import { TaskDocumentUploader } from "../staff/TaskDocumentUploader";
import { type TaskAttachment } from "../staff/use-task-attachments";

export function ExecReportForm({
  workspace,
  onDone,
  editing,
}: {
  workspace: ReportingWorkspace;
  onDone: () => void | Promise<void>;
  editing?: ExecutiveReport | undefined;
}) {
  const execRoutes = workspace.routes.filter((r) => r.category === "executive");
  const [recipientId, setRecipientId] = useState(
    editing?.recipient_staff_id ?? execRoutes[0]?.recipient_staff_id ?? "",
  );
  const selectedRoute = execRoutes.find((r) => r.recipient_staff_id === recipientId);

  const [period, setPeriod] = useState(editing?.period_label ?? "");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [summary, setSummary] = useState(editing?.executive_summary ?? "");
  const [achievements, setAchievements] = useState(editing?.key_achievements ?? "");
  const [challenges, setChallenges] = useState(editing?.challenges ?? "");
  const [resourceNeeds, setResourceNeeds] = useState(editing?.resource_needs ?? "");
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (execRoutes.length === 0) {
    return (
      <div className="p-4 border border-border rounded-xl bg-card text-sm text-muted-foreground">
        No executive reporting route has been configured for your account. The Super Admin must
        configure a reporting relationship from you (MEAL Lead) to the Executive Lead before you can
        submit a consolidated MEAL report.
      </div>
    );
  }

  const handleSave = async (submit: boolean) => {
    setErr("");
    if (!title.trim() || !summary.trim() || !period.trim()) {
      setErr("Title, period, and executive summary are required.");
      return;
    }
    if (!recipientId) {
      setErr("Select a recipient.");
      return;
    }
    setBusy(true);
    try {
      const attachmentMeta = (attachments ?? []).map((a) => ({
        id: a.id,
        name: a.name,
        mimeType: a.mimeType,
        size: a.size,
        storagePath: a.storagePath,
        uploadedAt: a.uploadedAt,
      }));
      if (editing && editing.status === "changes_requested") {
        await saveAction("exr.resubmit", {
          id: editing.id,
          title,
          executive_summary: summary,
          key_achievements: achievements,
          challenges,
          resource_needs: resourceNeeds,
          attachments: attachmentMeta,
        });
      } else {
        await saveAction(submit ? "exr.submit" : "exr.draft", {
          recipient_staff_id: recipientId,
          department_code: selectedRoute?.department_code ?? "MEAL",
          period_label: period,
          title,
          executive_summary: summary,
          key_achievements: achievements,
          challenges,
          resource_needs: resourceNeeds,
          source_report_ids: [],
          attachments: attachmentMeta,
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
        {editing ? "Revise Consolidated MEAL Report" : "New Consolidated MEAL Report"}
      </p>
      <p className="text-xs text-muted-foreground">
        Consolidate the achievements, challenges and plans from your MEAL team into a single
        departmental report for the Executive Lead.
      </p>
      {err && <p className="text-sm text-destructive">{err}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Submit To *</label>
          <select
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={recipientId}
            onChange={(e) => setRecipientId(e.target.value)}
            disabled={!!editing}
          >
            {execRoutes.map((r) => (
              <option key={r.recipient_staff_id} value={r.recipient_staff_id}>
                {r.recipient_name} — {r.recipient_position}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Reporting Period *</label>
          <input
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            placeholder="e.g. November 2026"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Report Title *</label>
        <input
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. MEAL Department Report — November 2026"
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Executive Summary *</label>
        <textarea
          rows={3}
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="High-level summary of MEAL department performance this period..."
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Key Achievements</label>
        <textarea
          rows={3}
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          value={achievements}
          onChange={(e) => setAchievements(e.target.value)}
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Challenges</label>
        <textarea
          rows={3}
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          value={challenges}
          onChange={(e) => setChallenges(e.target.value)}
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Resource Needs</label>
        <textarea
          rows={2}
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          value={resourceNeeds}
          onChange={(e) => setResourceNeeds(e.target.value)}
        />
      </div>

      {/* Supporting documents upload area */}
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
          onAttachmentsChange={setAttachments}
          folder="exec-report"
          compact
        />
      </div>

      <div className="flex gap-2 justify-end pt-1">
        <SecondaryButton disabled={busy} onClick={() => handleSave(false)}>
          Save Draft
        </SecondaryButton>
        <PrimaryButton disabled={busy} onClick={() => handleSave(true)}>
          <Send className="w-4 h-4" />
          {editing ? "Resubmit to Executive" : "Submit to Executive"}
        </PrimaryButton>
      </div>
    </div>
  );
}

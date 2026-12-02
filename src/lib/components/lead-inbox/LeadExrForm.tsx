/**
 * LeadExrForm — Executive Report submission form for Department Leads.
 *
 * Extracted from LeadInboxView.tsx so the parent file stays manageable and
 * this form can include the Cloud Storage-backed document upload area that
 * every reporting window now shares.
 */
import { useState } from "react";
import { Send, Paperclip } from "lucide-react";
import { PrimaryButton, SecondaryButton } from "../ui-primitives";
import { TaskDocumentUploader } from "../staff/TaskDocumentUploader";
import { type TaskAttachment } from "../staff/use-task-attachments";
import {
  type ReportingWorkspace,
  type ExecutiveReport,
  type OperationalReport,
} from "../../types/reporting-framework";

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

export function LeadExrForm({
  routes,
  onDone,
  editing,
  sourceReports,
}: {
  routes: ReportingWorkspace["routes"];
  onDone: () => void | Promise<void>;
  editing?: ExecutiveReport | undefined;
  sourceReports?: OperationalReport[];
}) {
  const execRoutes = routes.filter((r) => r.category === "executive");
  const [recipientId, setRecipientId] = useState(
    editing?.recipient_staff_id ?? execRoutes[0]?.recipient_staff_id ?? "",
  );
  const selectedRoute = execRoutes.find((r) => r.recipient_staff_id === recipientId);
  const [period, setPeriod] = useState(editing?.period_label ?? "");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [summary, setSummary] = useState(editing?.executive_summary ?? "");
  const [achievements, setAchievements] = useState(editing?.key_achievements ?? "");
  const [challenges, setChallenges] = useState(editing?.challenges ?? "");
  const [resources, setResources] = useState(editing?.resource_needs ?? "");
  const [selectedSources, setSelectedSources] = useState<string[]>(
    editing?.source_report_ids ?? [],
  );
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (execRoutes.length === 0) {
    return (
      <div className="p-4 border border-border rounded-xl bg-card text-sm text-muted-foreground">
        No executive reporting route configured. Contact the Super Admin.
      </div>
    );
  }

  const handleSave = async (submit: boolean) => {
    setErr("");
    if (!title.trim() || !summary.trim() || !period.trim()) {
      setErr("Title, period, and executive summary are required.");
      return;
    }
    setBusy(true);
    try {
      const atts = attachmentMeta(attachments);
      if (editing && editing.status === "changes_requested") {
        await saveAction("exr.resubmit", {
          id: editing.id,
          title,
          executive_summary: summary,
          key_achievements: achievements,
          challenges,
          resource_needs: resources,
          attachments: atts,
        });
      } else {
        await saveAction(submit ? "exr.submit" : "exr.draft", {
          recipient_staff_id: recipientId,
          department_code: selectedRoute?.department_code ?? "",
          period_label: period,
          title,
          executive_summary: summary,
          key_achievements: achievements,
          challenges,
          resource_needs: resources,
          source_report_ids: selectedSources,
          attachments: atts,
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
      <p className="text-sm font-semibold">
        {editing ? "Revise Executive Report" : "New Executive Report"}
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
            {execRoutes.map((r) => (
              <option key={r.recipient_staff_id} value={r.recipient_staff_id}>
                {r.recipient_name} — {r.recipient_position}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1 sm:col-span-2">
          <label className="text-xs font-medium text-muted-foreground">Period *</label>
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
          placeholder="e.g. VLC Departmental Report — November 2026"
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Executive Summary *</label>
        <textarea
          rows={4}
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Consolidated departmental overview for the Executive Lead..."
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Key Achievements", val: achievements, set: setAchievements },
          { label: "Challenges", val: challenges, set: setChallenges },
          { label: "Resource Needs", val: resources, set: setResources },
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

      {sourceReports && sourceReports.length > 0 && (
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">
            Source Operational Reports (optional — link reports this consolidates)
          </label>
          <div className="space-y-1 max-h-48 overflow-y-auto border border-input rounded-lg p-2">
            {sourceReports
              .filter((r) => r.status === "reviewed")
              .map((r) => (
                <label
                  key={r.id}
                  className="flex items-center gap-2 cursor-pointer p-1.5 rounded hover:bg-muted/40"
                >
                  <input
                    type="checkbox"
                    checked={selectedSources.includes(r.id)}
                    onChange={(e) =>
                      setSelectedSources((prev) =>
                        e.target.checked ? [...prev, r.id] : prev.filter((id) => id !== r.id),
                      )
                    }
                  />
                  <span className="text-sm">{r.title}</span>
                  <span className="text-xs text-muted-foreground ml-auto">{r.reference}</span>
                </label>
              ))}
          </div>
        </div>
      )}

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
          folder="lead-exec-report"
          compact
        />
      </div>

      <div className="flex gap-2 justify-end flex-wrap">
        <SecondaryButton onClick={onDone} disabled={busy}>
          Cancel
        </SecondaryButton>
        <SecondaryButton onClick={() => handleSave(false)} disabled={busy}>
          Save Draft
        </SecondaryButton>
        <PrimaryButton onClick={() => handleSave(true)} disabled={busy}>
          <Send className="w-4 h-4" />
          Submit to Executive
        </PrimaryButton>
      </div>
    </div>
  );
}

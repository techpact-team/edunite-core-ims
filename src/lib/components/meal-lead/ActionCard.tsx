import { useState } from "react";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { PrimaryButton, SecondaryButton } from "../ui-primitives";
import type { ExecutiveAction } from "../../types/reporting-framework";
import { Badge, FieldRow, errorMsg, saveAction } from "./MealLeadHelpers";

export function ActionCard({
  action,
  onAction,
}: {
  action: ExecutiveAction;
  onAction: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState(action.resolution_note ?? "");

  const update = async (status: "in_progress" | "completed" | "closed") => {
    setBusy(true);
    setErr("");
    try {
      await saveAction("action.update", { id: action.id, status, resolution_note: note });
      onAction();
    } catch (e) {
      setErr(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const today = new Date().toISOString().split("T")[0] ?? "";
  const overdue =
    (action.status === "pending" || action.status === "in_progress") &&
    action.due_at !== null &&
    action.due_at < today;

  return (
    <div className="border border-border rounded-xl bg-card p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{action.description}</p>
          {action.report_title && (
            <p className="text-xs text-muted-foreground">From: {action.report_title}</p>
          )}
          <p className="text-xs text-muted-foreground">
            {action.assignee_name ? `Assigned to: ${action.assignee_name}` : ""}
            {action.due_at ? ` · Due: ${action.due_at}` : ""}
          </p>
        </div>
        <Badge status={action.status} />
      </div>
      {overdue && (
        <p className="text-xs text-destructive flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" /> Overdue
        </p>
      )}
      {action.resolution_note && (
        <FieldRow label="Resolution Note" value={action.resolution_note} />
      )}
      {action.status !== "completed" && action.status !== "closed" && (
        <div className="space-y-2 pt-1 border-t border-border">
          <input
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add a progress / resolution note..."
          />
          {err && <p className="text-xs text-destructive">{err}</p>}
          <div className="flex gap-2 flex-wrap">
            {action.status === "pending" && (
              <SecondaryButton disabled={busy} onClick={() => update("in_progress")}>
                Start
              </SecondaryButton>
            )}
            <PrimaryButton disabled={busy} onClick={() => update("completed")}>
              <CheckCircle2 className="w-4 h-4" /> Mark Completed
            </PrimaryButton>
            <SecondaryButton disabled={busy} onClick={() => update("closed")}>
              Close
            </SecondaryButton>
          </div>
        </div>
      )}
    </div>
  );
}

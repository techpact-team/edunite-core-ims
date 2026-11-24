/**
 * Executive Lead Dashboard — Executive Tasks list with status filtering
 * (pending → in progress → completed → closed) and overdue detection.
 */
import { useState, useMemo } from "react";
import { CheckCheck } from "lucide-react";
import { SecondaryButton } from "../ui-primitives";
import type { ExecutiveAction } from "../../types/reporting-framework";
import { Badge, EmptyCard, todayISO } from "./execHelpers";

export function ExecutiveActionsList({
  actions,
  busy,
  onClose,
}: {
  actions: ExecutiveAction[];
  busy: boolean;
  onAssign: () => void;
  onClose: (id: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "overdue" | "pending" | "completed">("all");
  const today = todayISO();

  const filtered = useMemo(() => {
    if (filter === "overdue")
      return actions.filter(
        (a) =>
          (a.status === "pending" || a.status === "in_progress") && a.due_at && a.due_at < today,
      );
    if (filter === "pending")
      return actions.filter((a) => a.status === "pending" || a.status === "in_progress");
    if (filter === "completed")
      return actions.filter((a) => a.status === "completed" || a.status === "closed");
    return actions;
  }, [actions, filter, today]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Executive Follow-Up Actions ({actions.length})
        </h3>
        <div className="flex gap-1.5">
          {(["all", "overdue", "pending", "completed"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${
                filter === f
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyCard text="No actions matching the filter. Tasks you assign during report reviews are tracked here — pending → in progress → completed → closed." />
      ) : (
        <div className="divide-y divide-border border border-border rounded-2xl bg-card overflow-hidden shadow-sm">
          {filtered.map((act) => {
            const isOverdue =
              (act.status === "pending" || act.status === "in_progress") &&
              act.due_at &&
              act.due_at < today;
            return (
              <div key={act.id} className={`p-4 sm:p-5 ${isOverdue ? "bg-rose-500/5" : ""}`}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-foreground">{act.description}</span>
                      <Badge status={act.status} />
                      {isOverdue && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
                          Overdue
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Assigned to:{" "}
                      <strong className="text-foreground">{act.assignee_name ?? "—"}</strong>
                      {act.report_title ? ` · From: "${act.report_title}"` : ""}
                    </p>
                    {act.resolution_note && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                        Resolution: {act.resolution_note}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {act.due_at && (
                      <div className="text-right text-xs">
                        <span className="text-muted-foreground block text-[11px]">Due</span>
                        <span
                          className={`font-semibold ${
                            isOverdue ? "text-rose-600 dark:text-rose-400" : "text-foreground"
                          }`}
                        >
                          {new Date(act.due_at).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                    {act.status !== "closed" && (
                      <SecondaryButton onClick={() => onClose(act.id)} disabled={busy}>
                        <CheckCheck className="w-3.5 h-3.5" />
                        Close
                      </SecondaryButton>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

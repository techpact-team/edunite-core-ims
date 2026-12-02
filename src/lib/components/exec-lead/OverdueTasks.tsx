/**
 * Executive — Overdue Tasks (no progress report) application.
 */
import { useState } from "react";
import { Send, Mail } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { requestProgressReport } from "../../executive.functions";
import type { TaskRow, StaffRow } from "./execShared";
import { EmptyState } from "./execUi";
import { daysOverdue, fmtDate } from "./execShared";
import { PrimaryButton, SecondaryButton } from "../ui-primitives";

export function OverdueTasks({ tasks, staff }: { tasks: TaskRow[]; staff: StaffRow[] }) {
  const requestProgress = useServerFn(requestProgressReport);
  const [messageFor, setMessageFor] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (task: TaskRow) => {
    if (!message.trim() || !task.assigned_to_staff_id) return;
    setBusy(true);
    try {
      const res = (await requestProgress({
        data: {
          taskId: task.task_id,
          recipientStaffId: task.assigned_to_staff_id,
          message: message.trim(),
        },
      })) as any;
      if (res.ok) {
        toast.success("Progress report requested. The Lead has been notified.");
        setMessageFor(null);
        setMessage("");
      } else {
        toast.error(res.error || "Could not send request.");
      }
    } catch (e: any) {
      toast.error(e?.message || "Could not send request.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-base font-bold text-foreground">
        Overdue Tasks Assigned to Leads (No Report)
      </h2>
      {tasks.length === 0 ? (
        <EmptyState text="No overdue tasks without progress reports." />
      ) : (
        <div className="space-y-3">
          {tasks.map((t) => {
            const lead = staff.find((s) => s.staff_id === t.assigned_to_staff_id);
            const overdue = daysOverdue(t.due_date);
            const hasReport =
              (t.comments && t.comments.length > 0) || t.progression === "in_progress";
            return (
              <div
                key={t.task_id}
                className="p-4 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/40 dark:bg-rose-950/20"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-foreground">{t.title}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
                        {overdue} day{overdue === 1 ? "" : "s"} overdue
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Lead: <strong className="text-foreground">{lead?.full_name ?? "—"}</strong>
                      {" · "}Dept: {t.department_code ?? "—"}
                      {" · "}Due: {fmtDate(t.due_date)}
                      {" · "}Status: {t.progression}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Reporting status:{" "}
                      {hasReport ? (
                        <span className="text-amber-600 dark:text-amber-400 font-medium">
                          Progress recorded
                        </span>
                      ) : (
                        <span className="text-rose-600 dark:text-rose-400 font-medium">
                          No report submitted
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="shrink-0">
                    {messageFor === t.task_id ? (
                      <div className="space-y-2 w-full sm:w-72">
                        <textarea
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          rows={2}
                          className="input-base text-xs"
                          placeholder="Request a progress report…"
                        />
                        <div className="flex gap-2">
                          <PrimaryButton onClick={() => send(t)} disabled={busy}>
                            <Send className="w-3.5 h-3.5" /> Send
                          </PrimaryButton>
                          <SecondaryButton
                            onClick={() => {
                              setMessageFor(null);
                              setMessage("");
                            }}
                          >
                            Cancel
                          </SecondaryButton>
                        </div>
                      </div>
                    ) : (
                      <SecondaryButton
                        onClick={() => {
                          setMessageFor(t.task_id);
                          setMessage("");
                        }}
                      >
                        <Mail className="w-3.5 h-3.5" /> Request Progress Report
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

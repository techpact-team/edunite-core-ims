/**
 * HR Leave Requests — inbox of staff leave requests.
 * HR reviews, adds comments, returns for clarification, or forwards complete
 * requests to the authorized Executive approver. Uses emis_hr_save RPC.
 *
 * Workflow: Staff Submits → HR Reviews → HR Forwards to ED → ED Decides →
 * HR + Staff notified. HR review is not final approval. No one may approve
 * their own leave.
 */
import { useState, useMemo, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Send, RotateCcw, CheckCircle2, AlertCircle, Paperclip } from "lucide-react";
import { SubTabs, PrimaryButton, SecondaryButton, StatusBadge, EmptyState } from "../ui-primitives";
import type { HRWorkspaceData, HRLeaveRow, HRStaffRow } from "./hrShared";
import { fmtDate, inputCls, labelCls, HRHeader } from "./hrShared";
import type { HRViewId } from "../hr-apps";

const TABS = [
  { id: "pending", label: "Pending Review" },
  { id: "reviewed", label: "Reviewed / Forwarded" },
  { id: "all", label: "All Requests" },
];

export function HRLeaveRequests({
  data,
  onRefresh,
  refreshing,
}: {
  data: HRWorkspaceData;
  onNavigate: (v: HRViewId) => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [tab, setTab] = useState<string>("pending");
  const [selected, setSelected] = useState<HRLeaveRow | null>(null);

  const staffName = useCallback(
    (id: string | null) => data.staff.find((s) => s.staff_id === id)?.full_name ?? "—",
    [data.staff],
  );
  const staffDept = useCallback(
    (id: string | null) => data.staff.find((s) => s.staff_id === id)?.department_name ?? "—",
    [data.staff],
  );

  const lists = useMemo(() => {
    const pending = data.leaves.filter((l) => l.status === "submitted" || l.status === "pending");
    const reviewed = data.leaves.filter(
      (l) => l.status === "approved" || l.status === "declined" || l.status === "returned",
    );
    return { pending, reviewed, all: data.leaves };
  }, [data.leaves]);

  const current =
    tab === "pending" ? lists.pending : tab === "reviewed" ? lists.reviewed : lists.all;

  if (selected) {
    return (
      <LeaveDetail
        leave={selected}
        data={data}
        staffName={staffName}
        staffDept={staffDept}
        onBack={() => setSelected(null)}
        onRefresh={onRefresh}
      />
    );
  }

  return (
    <div className="space-y-4">
      <HRHeader
        title="Leave Requests"
        description="Review staff leave and forward complete requests to the Executive for approval."
        onRefresh={onRefresh}
        refreshing={refreshing}
      />
      <SubTabs
        tabs={TABS.map((t) => ({
          ...t,
          badge: t.id === "pending" ? lists.pending.length : undefined,
        }))}
        active={tab}
        onChange={setTab}
      />

      {current.length === 0 ? (
        <EmptyState message="No leave requests" hint="New staff submissions will appear here." />
      ) : (
        <div className="border border-border rounded-xl bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="text-left font-semibold px-4 py-3">Staff</th>
                <th className="text-left font-semibold px-4 py-3">Department</th>
                <th className="text-left font-semibold px-4 py-3">Type</th>
                <th className="text-left font-semibold px-4 py-3">Dates</th>
                <th className="text-left font-semibold px-4 py-3">Submitted</th>
                <th className="text-left font-semibold px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {current.map((l) => (
                <tr
                  key={l.leave_id}
                  onClick={() => setSelected(l)}
                  className="cursor-pointer hover:bg-muted/30"
                >
                  <td className="px-4 py-3 font-medium text-foreground">{staffName(l.staff_id)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{staffDept(l.staff_id)}</td>
                  <td className="px-4 py-3">{l.category}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {fmtDate(l.start_date)} – {fmtDate(l.end_date)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{fmtDate(l.created_at)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={l.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function LeaveDetail({
  leave,
  data,
  staffName,
  staffDept,
  onBack,
  onRefresh,
}: {
  leave: HRLeaveRow;
  data: HRWorkspaceData;
  staffName: (id: string | null) => string;
  staffDept: (id: string | null) => string;
  onBack: () => void;
  onRefresh: () => void;
}) {
  const [comment, setComment] = useState("");
  const [approver, setApprover] = useState<string>("");
  const [approvers, setApprovers] = useState<HRStaffRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  // Load authorized approvers for this department.
  useEffect(() => {
    void (async () => {
      const { data: stf } = await supabase
        .from("emis_staff")
        .select("staff_id, full_name, position, department_code, department_name, email, status")
        .eq("status", "active")
        .order("full_name");
      if (stf) {
        // Executive Director + COO + HR Lead can approve; exclude the requester.
        const eligible = (stf as HRStaffRow[]).filter(
          (s) =>
            s.staff_id !== leave.staff_id &&
            (s.position?.toLowerCase().includes("executive") ||
              s.position?.toLowerCase().includes("director") ||
              s.position?.toLowerCase().includes("chief")),
        );
        setApprovers(eligible);
        if (eligible[0]) setApprover(eligible[0].staff_id);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leave.leave_id, leave.staff_id]);

  const rpc = async (action: string, payload: Record<string, unknown>) => {
    const { data: res, error } = await (supabase.rpc as any)("emis_hr_save", {
      p_action: action,
      p_data: payload,
    });
    if (error) throw error;
    return res;
  };

  const handleReturn = async () => {
    setErr(null);
    setMsg(null);
    if (!comment.trim()) {
      setErr("Provide feedback before returning the request.");
      return;
    }
    setBusy(true);
    try {
      await rpc("route", { id: leave.leave_id, feedback: comment.trim() });
      // Then return for clarification via the route action with a return marker:
      await supabase
        .from("emis_leave_requests")
        .update({ status: "returned", feedback: comment.trim() })
        .eq("leave_id", leave.leave_id);
      setMsg("Request returned to the staff member for clarification.");
      onRefresh();
    } catch (e: any) {
      setErr(e?.message ?? "Could not return the request.");
    } finally {
      setBusy(false);
    }
  };

  const handleForward = async () => {
    setErr(null);
    setMsg(null);
    if (!approver) {
      setErr("Select an authorized Executive approver.");
      return;
    }
    setBusy(true);
    try {
      await rpc("route", { id: leave.leave_id, approver, feedback: comment.trim() || undefined });
      setMsg(
        "Leave request forwarded to the Executive for approval. The staff member has been notified.",
      );
      onRefresh();
    } catch (e: any) {
      setErr(e?.message ?? "Could not forward the request.");
    } finally {
      setBusy(false);
    }
  };

  const isPending = leave.status === "submitted" || leave.status === "pending";

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-sm text-muted-foreground hover:text-foreground">
        ← Back to list
      </button>
      <HRHeader
        title={leave.category}
        description={`${staffName(leave.staff_id)} — ${staffDept(leave.staff_id)}`}
      />

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-4 space-y-3">
          <Field label="Staff member" value={staffName(leave.staff_id)} />
          <Field label="Department" value={staffDept(leave.staff_id)} />
          <Field label="Leave type" value={leave.category} />
          <Field
            label="Dates"
            value={`${fmtDate(leave.start_date)} – ${fmtDate(leave.end_date)}`}
          />
          <Field label="Submitted" value={fmtDate(leave.created_at)} />
          <Field label="Reason" value={leave.employee_note || "—"} multiline />
          {leave.feedback && (
            <Field label="HR / Executive feedback" value={leave.feedback} multiline />
          )}
          <div>
            <p className={labelCls}>Attachments</p>
            {(leave.attachments ?? []).length > 0 ? (
              <ul className="text-sm space-y-1">
                {(leave.attachments ?? []).map((a: any, i: number) => (
                  <li key={i} className="flex items-center gap-2 text-foreground">
                    <Paperclip className="w-3.5 h-3.5 text-muted-foreground" />
                    {a.name ?? a.filename ?? "document"}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No attachments.</p>
            )}
          </div>
        </div>

        {isPending && (
          <div className="bg-card border border-border rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-foreground">Review & Forward</h3>
            {err && (
              <p className="text-sm text-destructive flex items-start gap-1.5">
                <AlertCircle className="w-4 h-4 mt-0.5" /> {err}
              </p>
            )}
            {msg && (
              <p className="text-sm text-emerald-700 dark:text-emerald-400 flex items-start gap-1.5">
                <CheckCircle2 className="w-4 h-4 mt-0.5" /> {msg}
              </p>
            )}
            <div>
              <label className={labelCls}>Comment / feedback</label>
              <textarea
                rows={4}
                className={inputCls}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a note for the staff member or Executive approver."
              />
            </div>
            <div>
              <label className={labelCls}>Forward to Executive approver</label>
              <select
                className={inputCls}
                value={approver}
                onChange={(e) => setApprover(e.target.value)}
              >
                {approvers.length === 0 && <option value="">No eligible approver</option>}
                {approvers.map((s) => (
                  <option key={s.staff_id} value={s.staff_id}>
                    {s.full_name} — {s.position}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <SecondaryButton onClick={handleReturn} disabled={busy}>
                <RotateCcw className="w-4 h-4" /> Return for Clarification
              </SecondaryButton>
              <PrimaryButton onClick={handleForward} disabled={busy || approvers.length === 0}>
                <Send className="w-4 h-4" /> Forward to Executive
              </PrimaryButton>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Forwarding routes the request to the authorized approver. HR review is not final
              approval.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) {
  if (!value || value === "—") return null;
  return (
    <div className="space-y-0.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className={`text-sm text-foreground ${multiline ? "whitespace-pre-wrap" : ""}`}>{value}</p>
    </div>
  );
}

import { useState } from "react";
import { SectionCard, PrimaryButton, SecondaryButton, EmptyState } from "../ui-primitives";
import { field, row, type PanelProps, type Leave } from "./workspace";
function Application({ request, save }: { request?: Leave; save: PanelProps["save"] }) {
  const [key, setKey] = useState(() => crypto.randomUUID());
  return (
    <form
      className={row}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget,
          v = new FormData(form);
        const start = String(v.get("start")),
          end = String(v.get("end"));
        if (
          await save(request ? "resubmit" : "submit", {
            key,
            id: request?.leave_id ?? "",
            category: String(v.get("category")),
            start,
            end,
            note: String(v.get("note")),
          })
        ) {
          form.reset();
          setKey(crypto.randomUUID());
        }
      }}
    >
      <label>
        Leave category
        <input
          className={field}
          list="hr-leave-categories"
          name="category"
          required
          defaultValue={request?.category ?? "Annual"}
          maxLength={100}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          First day
          <input
            className={field}
            type="date"
            name="start"
            defaultValue={request?.start_date}
            required
          />
        </label>
        <label>
          Last day
          <input
            className={field}
            type="date"
            name="end"
            defaultValue={request?.end_date}
            required
          />
        </label>
      </div>
      <label>
        Note for HR
        <textarea
          className={field}
          name="note"
          defaultValue={request?.employee_note}
          maxLength={2000}
        />
      </label>
      <PrimaryButton>
        {request ? "Resubmit corrected request" : "Submit leave application"}
      </PrimaryButton>
    </form>
  );
}
export function LeavePanel({ data, save }: PanelProps) {
  const [editing, setEditing] = useState(""),
    [show, setShow] = useState(false);
  return (
    <SectionCard title="Leave requests" bodyClassName="space-y-4">
      <datalist id="hr-leave-categories">
        {Array.from(
          new Set(["Annual", "Sick", "Compassionate", ...data.balances.map((b) => b.category)]),
        ).map((c) => (
          <option key={c}>{c}</option>
        ))}
      </datalist>
      {data.submitLeave && (
        <SecondaryButton onClick={() => setShow(!show)}>
          {show ? "Close application" : "Apply for leave"}
        </SecondaryButton>
      )}
      {show && <Application save={save} />}
      {!data.leaves.length && <EmptyState message="No leave requests in your queue." />}
      {data.leaves.map((l) => {
        const balance = data.balances.find(
          (b) => b.staff_id === l.staff_id && b.category === l.category,
        );
        const approvers = data.approvers.filter(
          (a) =>
            a.department_code === l.department && ![data.actor, l.staff_id].includes(a.staff_id),
        );
        const routed = !!l.approver;
        const canRoute =
          data.staff.some((s) => s.id === l.staff_id && s.managed) &&
          l.staff_id !== data.actor &&
          l.status === "submitted" &&
          (!routed ||
            !data.approvers.some(
              (a) => a.staff_id === l.approver && a.department_code === l.department,
            ));
        return (
          <article key={l.leave_id} className={row}>
            <strong>
              {l.name} · {l.category}
            </strong>
            <p>
              {l.start_date} – {l.end_date}
            </p>
            <p>
              {l.status === "submitted"
                ? routed
                  ? "Awaiting assigned approver"
                  : "Awaiting HR review"
                : l.status}
            </p>
            {l.employee_note && <p>{l.employee_note}</p>}
            {l.feedback && <p>Feedback · {l.feedback}</p>}
            {l.history.length > 0 && (
              <details>
                <summary className="cursor-pointer">Request history</summary>
                <ol className="space-y-1 p-2 text-sm">
                  {l.history.map((h) => (
                    <li key={h.event_id}>
                      {new Date(h.created_at).toLocaleString()} · {h.action} · {h.actor}
                      {h.feedback && " — " + h.feedback}
                    </li>
                  ))}
                </ol>
              </details>
            )}
            {canRoute && (
              <p>
                {balance
                  ? "Remaining balance · " + balance.remaining + " calendar days"
                  : "No balance configured for this category."}
              </p>
            )}
            {(canRoute || (l.canDecide && l.status === "submitted")) && (
              <form
                className="space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = new FormData(e.currentTarget);
                  const action = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)
                    .value;
                  void save(action, {
                    id: l.leave_id,
                    approver: String(v.get("approver") ?? ""),
                    feedback: String(v.get("feedback") ?? ""),
                  });
                }}
              >
                {canRoute && (
                  <label>
                    Authorized approver
                    <select name="approver" className={field}>
                      {!approvers.length && <option value="">No eligible approver assigned</option>}
                      {approvers.map((a) => (
                        <option key={a.staff_id} value={a.staff_id}>
                          {a.full_name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  Feedback to applicant
                  <textarea name="feedback" className={field} maxLength={2000} />
                </label>
                <div className="flex flex-wrap gap-2">
                  {canRoute ? (
                    <PrimaryButton value="route" disabled={!approvers.length}>
                      Send for decision
                    </PrimaryButton>
                  ) : (
                    <>
                      <PrimaryButton value="approve">Approve</PrimaryButton>
                      <SecondaryButton value="decline">Decline</SecondaryButton>
                    </>
                  )}
                  <SecondaryButton value="return">Return for correction</SecondaryButton>
                </div>
              </form>
            )}
            {l.staff_id === data.actor && l.status === "returned" && (
              <>
                <SecondaryButton
                  onClick={() => setEditing(editing === l.leave_id ? "" : l.leave_id)}
                >
                  Edit application
                </SecondaryButton>
                {editing === l.leave_id && <Application save={save} request={l} />}
              </>
            )}
          </article>
        );
      })}
    </SectionCard>
  );
}

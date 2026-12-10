import { Send, Plus, MessageSquareWarning } from "lucide-react";
import { toast } from "sonner";
import { SectionCard, Field, PrimaryButton, RefChip, StatusBadge } from "../../ui-primitives";
import {
  insertRow,
  updateRow,
  fmtDate,
  todayISO,
  type MealProgrammeData,
} from "../MealProgrammeData";
import {
  inputCls,
  FEEDBACK_STATUSES,
  nextRef,
  DataTable,
  type AfterFn,
} from "../MealProgrammeShared";

export function MealAccountability({ data, after }: { data: MealProgrammeData; after: AfterFn }) {
  return (
    <div className="space-y-5">
      <SectionCard title="Log feedback / complaint" icon={Plus} bodyClassName="space-y-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target as HTMLFormElement);
            const category = fd.get("category") as string;
            const date_received = fd.get("date_received") as string;
            if (!category || !date_received) {
              toast.error("Category and date received are required.");
              return;
            }
            await after(
              await insertRow("meal_feedback", {
                reference: nextRef("MEAL-FB"),
                category,
                date_received,
                programme: (fd.get("programme") as string) || null,
                department_code: (fd.get("department_code") as string) || null,
                assigned_officer: (fd.get("assigned_officer") as string) || null,
                resolution_status: "open",
                resolution_notes: (fd.get("resolution_notes") as string) || null,
              }),
              "Feedback logged.",
            );
            (e.target as HTMLFormElement).reset();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <Field label="Category" required>
            <select name="category" className={inputCls} defaultValue="Complaint">
              <option>Complaint</option>
              <option>Feedback</option>
              <option>Suggestion</option>
              <option>Query</option>
              <option>Safeguarding</option>
            </select>
          </Field>
          <Field label="Date received" required>
            <input
              name="date_received"
              type="date"
              className={inputCls}
              defaultValue={todayISO()}
            />
          </Field>
          <Field label="Programme / project">
            <input name="programme" className={inputCls} />
          </Field>
          <Field label="Department code">
            <input name="department_code" className={inputCls} />
          </Field>
          <Field label="Assigned officer">
            <input name="assigned_officer" className={inputCls} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Resolution notes">
              <textarea name="resolution_notes" rows={2} className={inputCls} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <PrimaryButton type="submit">
              <Send className="w-4 h-4" /> Log feedback
            </PrimaryButton>
          </div>
        </form>
      </SectionCard>

      <SectionCard
        title="Feedback & complaints"
        description={`${data.feedback.length} records`}
        icon={MessageSquareWarning}
      >
        <DataTable
          empty="No feedback logged yet."
          headers={["Reference", "Category", "Received", "Programme", "Officer", "Status", ""]}
          rows={data.feedback.map((f) => [
            <RefChip>{f.reference}</RefChip>,
            <span className="font-medium text-foreground">{f.category}</span>,
            <span className="text-muted-foreground">{fmtDate(f.date_received)}</span>,
            <span>{f.programme ?? "—"}</span>,
            <span>{f.assigned_officer ?? "—"}</span>,
            <StatusBadge status={f.resolution_status} />,
            <select
              value={f.resolution_status}
              onChange={async (e) =>
                after(
                  await updateRow("meal_feedback", f.id, {
                    resolution_status: e.target.value,
                    ...(e.target.value === "closed" ? { closure_date: todayISO() } : {}),
                  }),
                  "Feedback updated.",
                )
              }
              className="text-xs p-1 rounded border border-input bg-background"
            >
              {FEEDBACK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ")}
                </option>
              ))}
            </select>,
          ])}
        />
      </SectionCard>
    </div>
  );
}

import { Send, Plus, PieChart } from "lucide-react";
import { toast } from "sonner";
import {
  SectionCard,
  Field,
  PrimaryButton,
  SecondaryButton,
  RefChip,
  StatusBadge,
} from "../../ui-primitives";
import {
  insertRow,
  updateRow,
  fmtDate,
  todayISO,
  type MealProgrammeData,
  type MealEvaluationType,
} from "../MealProgrammeData";
import { inputCls, EVAL_TYPES, nextRef, DataTable, type AfterFn } from "../MealProgrammeShared";

export function MealEvaluations({ data, after }: { data: MealProgrammeData; after: AfterFn }) {
  return (
    <div className="space-y-5">
      <SectionCard title="Create evaluation" icon={Plus} bodyClassName="space-y-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target as HTMLFormElement);
            const evaluation_type = fd.get("evaluation_type") as MealEvaluationType;
            const evaluation_date = fd.get("evaluation_date") as string;
            if (!evaluation_date) {
              toast.error("Evaluation date is required.");
              return;
            }
            await after(
              await insertRow("meal_evaluations", {
                reference: nextRef("MEAL-EVAL"),
                evaluation_type,
                project_code: (fd.get("project_code") as string) || null,
                evaluation_date,
                methodology: (fd.get("methodology") as string) || null,
                target_summary: (fd.get("target_summary") as string) || null,
                actual_summary: (fd.get("actual_summary") as string) || null,
                findings: (fd.get("findings") as string) || null,
                recommendations: (fd.get("recommendations") as string) || null,
                status: "draft",
              }),
              "Evaluation created.",
            );
            (e.target as HTMLFormElement).reset();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <Field label="Evaluation type" required>
            <select name="evaluation_type" className={inputCls} defaultValue="baseline">
              {EVAL_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Evaluation date" required>
            <input
              name="evaluation_date"
              type="date"
              className={inputCls}
              defaultValue={todayISO()}
            />
          </Field>
          <Field label="Project / grant code">
            <input name="project_code" className={inputCls} />
          </Field>
          <Field label="Methodology">
            <input name="methodology" className={inputCls} />
          </Field>
          <Field label="Target summary">
            <textarea name="target_summary" rows={2} className={inputCls} />
          </Field>
          <Field label="Actual summary">
            <textarea name="actual_summary" rows={2} className={inputCls} />
          </Field>
          <Field label="Findings">
            <textarea name="findings" rows={2} className={inputCls} />
          </Field>
          <Field label="Recommendations">
            <textarea name="recommendations" rows={2} className={inputCls} />
          </Field>
          <div className="sm:col-span-2">
            <PrimaryButton type="submit">
              <Send className="w-4 h-4" /> Create evaluation
            </PrimaryButton>
          </div>
        </form>
      </SectionCard>

      <SectionCard
        title="Evaluations"
        description={`${data.evaluations.length} records`}
        icon={PieChart}
      >
        <DataTable
          empty="No evaluations yet."
          headers={["Reference", "Type", "Date", "Project", "Status", ""]}
          rows={data.evaluations.map((ev) => [
            <RefChip>{ev.reference}</RefChip>,
            <span className="font-medium text-foreground capitalize">{ev.evaluation_type}</span>,
            <span className="text-muted-foreground">{fmtDate(ev.evaluation_date)}</span>,
            <span>{ev.project_code ?? "—"}</span>,
            <StatusBadge status={ev.status} />,
            ev.status === "draft" ? (
              <SecondaryButton
                size="sm"
                onClick={async () =>
                  after(
                    await updateRow("meal_evaluations", ev.id, { status: "approved" }),
                    "Evaluation approved.",
                  )
                }
              >
                Approve
              </SecondaryButton>
            ) : (
              <span className="text-muted-foreground">—</span>
            ),
          ])}
        />
      </SectionCard>
    </div>
  );
}

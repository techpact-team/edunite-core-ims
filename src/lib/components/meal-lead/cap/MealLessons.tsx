import { Send, Plus, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { SectionCard, Field, PrimaryButton, RefChip, StatusBadge } from "../../ui-primitives";
import { insertRow, updateRow, type MealProgrammeData } from "../MealProgrammeData";
import {
  inputCls,
  LESSON_STATUSES,
  nextRef,
  DataTable,
  type AfterFn,
} from "../MealProgrammeShared";

export function MealLessons({ data, after }: { data: MealProgrammeData; after: AfterFn }) {
  return (
    <div className="space-y-5">
      <SectionCard title="Document lesson learned" icon={Plus} bodyClassName="space-y-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target as HTMLFormElement);
            const title = fd.get("title") as string;
            if (!title) {
              toast.error("Title is required.");
              return;
            }
            await after(
              await insertRow("meal_lessons", {
                reference: nextRef("MEAL-LL"),
                title,
                project_code: (fd.get("project_code") as string) || null,
                successful_approaches: (fd.get("successful_approaches") as string) || null,
                implementation_challenges: (fd.get("implementation_challenges") as string) || null,
                lessons_learned: (fd.get("lessons_learned") as string) || null,
                recommendations: (fd.get("recommendations") as string) || null,
                replicable_practices: (fd.get("replicable_practices") as string) || null,
                status: "draft",
              }),
              "Lesson documented.",
            );
            (e.target as HTMLFormElement).reset();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <Field label="Title" required>
            <input name="title" className={inputCls} required />
          </Field>
          <Field label="Project / grant code">
            <input name="project_code" className={inputCls} />
          </Field>
          <Field label="Successful approaches">
            <textarea name="successful_approaches" rows={2} className={inputCls} />
          </Field>
          <Field label="Implementation challenges">
            <textarea name="implementation_challenges" rows={2} className={inputCls} />
          </Field>
          <Field label="Lessons learned">
            <textarea name="lessons_learned" rows={2} className={inputCls} />
          </Field>
          <Field label="Recommendations">
            <textarea name="recommendations" rows={2} className={inputCls} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Replicable practices">
              <textarea name="replicable_practices" rows={2} className={inputCls} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <PrimaryButton type="submit">
              <Send className="w-4 h-4" /> Document lesson
            </PrimaryButton>
          </div>
        </form>
      </SectionCard>

      <SectionCard
        title="Lessons learned"
        description={`${data.lessons.length} records`}
        icon={Lightbulb}
      >
        <DataTable
          empty="No lessons documented yet."
          headers={["Reference", "Title", "Project", "Status", ""]}
          rows={data.lessons.map((l) => [
            <RefChip>{l.reference}</RefChip>,
            <span className="font-medium text-foreground">{l.title}</span>,
            <span className="text-muted-foreground">{l.project_code ?? "—"}</span>,
            <StatusBadge status={l.status} />,
            <select
              value={l.status}
              onChange={async (e) =>
                after(
                  await updateRow("meal_lessons", l.id, { status: e.target.value }),
                  "Lesson updated.",
                )
              }
              className="text-xs p-1 rounded border border-input bg-background"
            >
              {LESSON_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>,
          ])}
        />
      </SectionCard>
    </div>
  );
}

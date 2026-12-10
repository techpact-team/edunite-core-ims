import { Send, Plus, Target } from "lucide-react";
import { toast } from "sonner";
import { SectionCard, Field, PrimaryButton, RefChip } from "../../ui-primitives";
import {
  insertRow,
  fmtDate,
  type MealProgrammeData,
  type MealResultsItem,
} from "../MealProgrammeData";
import { inputCls, LEVEL_LABELS, DataTable, type AfterFn } from "../MealProgrammeShared";

export function MealResultsFramework({ data, after }: { data: MealProgrammeData; after: AfterFn }) {
  const levels: MealResultsItem["level"][] = ["goal", "objective", "outcome", "output", "activity"];
  return (
    <div className="space-y-5">
      <SectionCard title="Create results framework item" icon={Plus} bodyClassName="space-y-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target as HTMLFormElement);
            const level = fd.get("level") as MealResultsItem["level"];
            const code = fd.get("code") as string;
            const title = fd.get("title") as string;
            if (!code || !title) {
              toast.error("Code and title are required.");
              return;
            }
            await after(
              await insertRow("meal_results_items", {
                level,
                code,
                title,
                description: (fd.get("description") as string) || null,
                parent_id: (fd.get("parent_id") as string) || null,
                department_code: (fd.get("department_code") as string) || null,
                project_code: (fd.get("project_code") as string) || null,
              }),
              "Results framework item created.",
            );
            (e.target as HTMLFormElement).reset();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
        >
          <Field label="Level" required>
            <select name="level" className={inputCls} defaultValue="goal">
              {levels.map((l) => (
                <option key={l} value={l}>
                  {LEVEL_LABELS[l]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Code" required>
            <input name="code" className={inputCls} placeholder="e.g. G-01" required />
          </Field>
          <Field label="Title" required>
            <input name="title" className={inputCls} required />
          </Field>
          <Field label="Parent item">
            <select name="parent_id" className={inputCls} defaultValue="">
              <option value="">— None —</option>
              {data.resultsItems.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} · {r.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Department code">
            <input name="department_code" className={inputCls} />
          </Field>
          <Field label="Project / grant code">
            <input name="project_code" className={inputCls} />
          </Field>
          <div className="sm:col-span-2 lg:col-span-3">
            <Field label="Description">
              <textarea name="description" rows={2} className={inputCls} />
            </Field>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <PrimaryButton type="submit">
              <Send className="w-4 h-4" /> Add item
            </PrimaryButton>
          </div>
        </form>
      </SectionCard>

      <SectionCard
        title="Results framework"
        description={`${data.resultsItems.length} items`}
        icon={Target}
      >
        <DataTable
          empty="No results framework items yet."
          headers={["Level", "Code", "Title", "Project", "Created"]}
          rows={data.resultsItems.map((r) => [
            <span className="font-medium text-foreground">{LEVEL_LABELS[r.level]}</span>,
            <RefChip>{r.code}</RefChip>,
            <span>{r.title}</span>,
            <span className="text-muted-foreground">{r.project_code ?? "—"}</span>,
            <span className="text-muted-foreground">{fmtDate(r.created_at)}</span>,
          ])}
        />
      </SectionCard>
    </div>
  );
}

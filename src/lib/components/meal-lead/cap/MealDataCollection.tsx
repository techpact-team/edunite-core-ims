import { useState } from "react";
import { Send, Plus, Trash2, ClipboardList } from "lucide-react";
import { toast } from "sonner";
import {
  SectionCard,
  Field,
  PrimaryButton,
  SecondaryButton,
  EmptyState,
  RefChip,
  StatusBadge,
} from "../../ui-primitives";
import {
  insertRow,
  updateRow,
  fmtDate,
  type MealProgrammeData,
  type MealFormQuestion,
} from "../MealProgrammeData";
import { inputCls, nextRef, DataTable, type AfterFn } from "../MealProgrammeShared";

export function MealDataCollection({ data, after }: { data: MealProgrammeData; after: AfterFn }) {
  const [questions, setQuestions] = useState<MealFormQuestion[]>([]);
  const [showForm, setShowForm] = useState(false);

  const addQ = (type: MealFormQuestion["type"]) =>
    setQuestions((p) => [
      ...p,
      {
        id: `q-${Date.now()}`,
        type,
        title: "",
        required: false,
        ...(type === "select" ? { options: ["Option 1"] } : {}),
      },
    ]);

  return (
    <div className="space-y-5">
      <SectionCard
        title="Data collection forms"
        description={`${data.dataForms.length} forms · ${data.dataResponses.length} responses`}
        icon={ClipboardList}
        actions={
          <PrimaryButton size="sm" onClick={() => setShowForm((s) => !s)}>
            <Plus className="w-4 h-4" /> New form
          </PrimaryButton>
        }
      >
        {data.dataForms.length === 0 ? (
          <EmptyState message="No data collection forms yet." hint="Create a configurable form." />
        ) : (
          <DataTable
            empty="No forms."
            headers={["Reference", "Title", "Questions", "Status", "Responses"]}
            rows={data.dataForms.map((f) => [
              <RefChip>{f.reference}</RefChip>,
              <span className="font-medium text-foreground">{f.title}</span>,
              <span>{f.questions.length}</span>,
              <StatusBadge status={f.status} />,
              <span>{data.dataResponses.filter((r) => r.form_id === f.id).length}</span>,
            ])}
          />
        )}
      </SectionCard>

      {showForm && (
        <SectionCard title="Create data collection form" icon={Plus} bodyClassName="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData(e.target as HTMLFormElement);
              const title = fd.get("title") as string;
              if (!title || questions.length === 0) {
                toast.error("Title and at least one question are required.");
                return;
              }
              await after(
                await insertRow("meal_data_forms", {
                  reference: nextRef("MEAL-FORM"),
                  title,
                  description: (fd.get("description") as string) || null,
                  questions: questions as unknown as Record<string, unknown>,
                  status: "draft",
                }),
                "Data collection form created.",
              );
              setQuestions([]);
              setShowForm(false);
              (e.target as HTMLFormElement).reset();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Form title" required>
                <input name="title" className={inputCls} required />
              </Field>
              <Field label="Description">
                <input name="description" className={inputCls} />
              </Field>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-sm font-semibold text-foreground">Questions</span>
                <div className="flex gap-1 flex-wrap">
                  {(
                    [
                      "short_answer",
                      "paragraph",
                      "number",
                      "date",
                      "select",
                      "file_upload",
                    ] as const
                  ).map((t) => (
                    <SecondaryButton key={t} size="sm" onClick={() => addQ(t)} title={t}>
                      <Plus className="w-3 h-3" /> {t.replace("_", " ")}
                    </SecondaryButton>
                  ))}
                </div>
              </div>
              {questions.length === 0 && (
                <p className="text-xs text-muted-foreground">Add at least one question.</p>
              )}
              {questions.map((q, i) => (
                <div
                  key={q.id}
                  className="border border-border rounded-lg p-3 space-y-2 bg-background"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase text-muted-foreground">
                      {i + 1}. {q.type.replace("_", " ")}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuestions((p) => p.filter((x) => x.id !== q.id))}
                      className="p-1 text-destructive hover:bg-destructive/10 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    value={q.title}
                    onChange={(e) =>
                      setQuestions((p) =>
                        p.map((x) => (x.id === q.id ? { ...x, title: e.target.value } : x)),
                      )
                    }
                    className={inputCls}
                    placeholder="Question text"
                  />
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={!!q.required}
                      onChange={() =>
                        setQuestions((p) =>
                          p.map((x) => (x.id === q.id ? { ...x, required: !x.required } : x)),
                        )
                      }
                    />
                    Required
                  </label>
                </div>
              ))}
            </div>

            <PrimaryButton type="submit">
              <Send className="w-4 h-4" /> Save form
            </PrimaryButton>
          </form>
        </SectionCard>
      )}

      <SectionCard title="Submitted field data" icon={ClipboardList}>
        {data.dataResponses.length === 0 ? (
          <EmptyState message="No submitted data yet." hint="Responses appear here for review." />
        ) : (
          <DataTable
            empty="No responses."
            headers={["Form", "Collector", "Collected", "Status", ""]}
            rows={data.dataResponses.map((r) => [
              <RefChip>{r.form_reference ?? "—"}</RefChip>,
              <span>{r.collector_name ?? "—"}</span>,
              <span className="text-muted-foreground">{fmtDate(r.collection_date)}</span>,
              <StatusBadge status={r.review_status} />,
              r.review_status === "submitted" ? (
                <SecondaryButton
                  size="sm"
                  onClick={async () =>
                    after(
                      await updateRow("meal_data_responses", r.id, { review_status: "approved" }),
                      "Response approved.",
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
        )}
      </SectionCard>
    </div>
  );
}

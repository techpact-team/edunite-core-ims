import { Send, Plus, Trash2, BarChart3 } from "lucide-react";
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
  deleteRow,
  indicatorAchievement,
  fmtDate,
  type MealProgrammeData,
} from "../MealProgrammeData";
import { inputCls, DataTable, type AfterFn } from "../MealProgrammeShared";

export function MealIndicators({ data, after }: { data: MealProgrammeData; after: AfterFn }) {
  return (
    <div className="space-y-5">
      <SectionCard title="Create indicator" icon={Plus} bodyClassName="space-y-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target as HTMLFormElement);
            const code = fd.get("code") as string;
            const name = fd.get("name") as string;
            if (!code || !name) {
              toast.error("Code and name are required.");
              return;
            }
            const num = (v: string) => (v === "" ? null : Number(v));
            await after(
              await insertRow("meal_indicators", {
                code,
                name,
                description: (fd.get("description") as string) || null,
                results_item_id: (fd.get("results_item_id") as string) || null,
                project_code: (fd.get("project_code") as string) || null,
                responsible_department: (fd.get("responsible_department") as string) || null,
                baseline: num(fd.get("baseline") as string),
                target: num(fd.get("target") as string),
                actual: num(fd.get("actual") as string),
                unit: (fd.get("unit") as string) || null,
                reporting_period: (fd.get("reporting_period") as string) || null,
                data_source: (fd.get("data_source") as string) || null,
                measurement_method: (fd.get("measurement_method") as string) || null,
                reporting_frequency: (fd.get("reporting_frequency") as string) || null,
                verification_status: "pending",
              }),
              "Indicator created.",
            );
            (e.target as HTMLFormElement).reset();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
        >
          <Field label="Code" required>
            <input name="code" className={inputCls} placeholder="MEAL-IND-001" required />
          </Field>
          <Field label="Indicator name" required>
            <input name="name" className={inputCls} required />
          </Field>
          <Field label="Related results item">
            <select name="results_item_id" className={inputCls} defaultValue="">
              <option value="">— None —</option>
              {data.resultsItems.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} · {r.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Project / grant code">
            <input name="project_code" className={inputCls} />
          </Field>
          <Field label="Responsible department">
            <input name="responsible_department" className={inputCls} />
          </Field>
          <Field label="Reporting period">
            <input name="reporting_period" className={inputCls} placeholder="e.g. Q1 2026" />
          </Field>
          <Field label="Baseline">
            <input name="baseline" type="number" step="any" className={inputCls} />
          </Field>
          <Field label="Target">
            <input name="target" type="number" step="any" className={inputCls} />
          </Field>
          <Field label="Actual achievement">
            <input name="actual" type="number" step="any" className={inputCls} />
          </Field>
          <Field label="Unit">
            <input name="unit" className={inputCls} placeholder="%, count, ratio" />
          </Field>
          <Field label="Data source">
            <input name="data_source" className={inputCls} />
          </Field>
          <Field label="Measurement method">
            <input name="measurement_method" className={inputCls} />
          </Field>
          <Field label="Reporting frequency">
            <select name="reporting_frequency" className={inputCls} defaultValue="Monthly">
              <option>Monthly</option>
              <option>Quarterly</option>
              <option>Annually</option>
              <option>Per Activity</option>
            </select>
          </Field>
          <div className="sm:col-span-2 lg:col-span-3">
            <Field label="Description">
              <textarea name="description" rows={2} className={inputCls} />
            </Field>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <PrimaryButton type="submit">
              <Send className="w-4 h-4" /> Create indicator
            </PrimaryButton>
          </div>
        </form>
      </SectionCard>

      <SectionCard
        title="Indicators"
        description={`${data.indicators.length} tracked`}
        icon={BarChart3}
      >
        <DataTable
          empty="No indicators yet."
          headers={[
            "Code",
            "Indicator",
            "Baseline",
            "Target",
            "Actual",
            "Achievement",
            "Verification",
            "",
          ]}
          rows={data.indicators.map((ind) => {
            const pct = indicatorAchievement(ind);
            return [
              <RefChip>{ind.code}</RefChip>,
              <span className="font-medium text-foreground">{ind.name}</span>,
              <span>{ind.baseline ?? "—"}</span>,
              <span>{ind.target ?? "—"}</span>,
              <span>{ind.actual ?? "—"}</span>,
              <span
                className={
                  pct == null
                    ? "text-muted-foreground"
                    : pct >= 100
                      ? "text-emerald-600 font-semibold"
                      : pct >= 50
                        ? "text-amber-600 font-semibold"
                        : "text-rose-600 font-semibold"
                }
              >
                {pct == null ? "—" : `${pct}%`}
              </span>,
              <StatusBadge status={ind.verification_status} />,
              <div className="flex gap-1">
                {ind.verification_status !== "verified" && (
                  <SecondaryButton
                    size="sm"
                    onClick={async () =>
                      after(
                        await updateRow("meal_indicators", ind.id, {
                          verification_status: "verified",
                        }),
                        "Indicator verified.",
                      )
                    }
                  >
                    Verify
                  </SecondaryButton>
                )}
                <button
                  onClick={async () =>
                    after(await deleteRow("meal_indicators", ind.id), "Indicator deleted.")
                  }
                  className="p-1.5 text-destructive hover:bg-destructive/10 rounded"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>,
            ];
          })}
        />
      </SectionCard>
    </div>
  );
}

import { Send, Plus, MapPin } from "lucide-react";
import { toast } from "sonner";
import { SectionCard, Field, PrimaryButton, RefChip, StatusBadge } from "../../ui-primitives";
import { insertRow, fmtDate, todayISO, type MealProgrammeData } from "../MealProgrammeData";
import { inputCls, nextRef, DataTable, type AfterFn } from "../MealProgrammeShared";

export function MealFieldMonitoring({ data, after }: { data: MealProgrammeData; after: AfterFn }) {
  return (
    <div className="space-y-5">
      <SectionCard title="Record monitoring visit" icon={Plus} bodyClassName="space-y-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target as HTMLFormElement);
            const activity = fd.get("activity") as string;
            if (!activity) {
              toast.error("Activity is required.");
              return;
            }
            await after(
              await insertRow("meal_field_visits", {
                reference: nextRef("MEAL-FV"),
                activity,
                project_code: (fd.get("project_code") as string) || null,
                visit_date: (fd.get("visit_date") as string) || todayISO(),
                observer_name: (fd.get("observer_name") as string) || null,
                implementation_progress: (fd.get("implementation_progress") as string) || null,
                observations: (fd.get("observations") as string) || null,
                challenges: (fd.get("challenges") as string) || null,
                recommendations: (fd.get("recommendations") as string) || null,
                corrective_actions: (fd.get("corrective_actions") as string) || null,
                status: "submitted",
              }),
              "Monitoring visit recorded.",
            );
            (e.target as HTMLFormElement).reset();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <Field label="Activity" required>
            <input name="activity" className={inputCls} required />
          </Field>
          <Field label="Project / grant code">
            <input name="project_code" className={inputCls} />
          </Field>
          <Field label="Visit date">
            <input name="visit_date" type="date" className={inputCls} defaultValue={todayISO()} />
          </Field>
          <Field label="Observer name">
            <input name="observer_name" className={inputCls} />
          </Field>
          <Field label="Implementation progress">
            <input name="implementation_progress" className={inputCls} />
          </Field>
          <Field label="Observations">
            <textarea name="observations" rows={2} className={inputCls} />
          </Field>
          <Field label="Challenges">
            <textarea name="challenges" rows={2} className={inputCls} />
          </Field>
          <Field label="Recommendations">
            <textarea name="recommendations" rows={2} className={inputCls} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Corrective actions">
              <textarea name="corrective_actions" rows={2} className={inputCls} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <PrimaryButton type="submit">
              <Send className="w-4 h-4" /> Record visit
            </PrimaryButton>
          </div>
        </form>
      </SectionCard>

      <SectionCard
        title="Field monitoring visits"
        description={`${data.fieldVisits.length} visits`}
        icon={MapPin}
      >
        <DataTable
          empty="No monitoring visits recorded yet."
          headers={["Reference", "Activity", "Date", "Observer", "Status"]}
          rows={data.fieldVisits.map((v) => [
            <RefChip>{v.reference}</RefChip>,
            <span className="font-medium text-foreground">{v.activity}</span>,
            <span className="text-muted-foreground">{fmtDate(v.visit_date)}</span>,
            <span>{v.observer_name ?? "—"}</span>,
            <StatusBadge status={v.status} />,
          ])}
        />
      </SectionCard>
    </div>
  );
}

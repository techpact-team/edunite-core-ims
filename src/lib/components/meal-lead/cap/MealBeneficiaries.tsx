import { Send, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { SectionCard, Field, PrimaryButton, RefChip, StatusBadge } from "../../ui-primitives";
import { insertRow, fmtDate, todayISO, type MealProgrammeData } from "../MealProgrammeData";
import { inputCls, nextRef, DataTable, type AfterFn } from "../MealProgrammeShared";

export function MealBeneficiaries({ data, after }: { data: MealProgrammeData; after: AfterFn }) {
  return (
    <div className="space-y-5">
      <SectionCard title="Register beneficiary" icon={Plus} bodyClassName="space-y-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target as HTMLFormElement);
            const full_name = fd.get("full_name") as string;
            if (!full_name) {
              toast.error("Beneficiary name is required.");
              return;
            }
            await after(
              await insertRow("meal_beneficiaries", {
                reference: nextRef("MEAL-BEN"),
                full_name,
                project_code: (fd.get("project_code") as string) || null,
                location: (fd.get("location") as string) || null,
                registration_date: (fd.get("registration_date") as string) || todayISO(),
                participation_status: (fd.get("participation_status") as string) || "Active",
                services_received: (fd.get("services_received") as string) || null,
                training_participation: (fd.get("training_participation") as string) || null,
                follow_up_notes: (fd.get("follow_up_notes") as string) || null,
              }),
              "Beneficiary registered.",
            );
            (e.target as HTMLFormElement).reset();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
        >
          <Field label="Beneficiary name" required>
            <input name="full_name" className={inputCls} required />
          </Field>
          <Field label="Programme / project code">
            <input name="project_code" className={inputCls} />
          </Field>
          <Field label="Location">
            <input name="location" className={inputCls} />
          </Field>
          <Field label="Registration date">
            <input
              name="registration_date"
              type="date"
              className={inputCls}
              defaultValue={todayISO()}
            />
          </Field>
          <Field label="Participation status">
            <select name="participation_status" className={inputCls} defaultValue="Active">
              <option>Active</option>
              <option>Completed</option>
              <option>Withdrawn</option>
              <option>Suspended</option>
            </select>
          </Field>
          <Field label="Services received">
            <input name="services_received" className={inputCls} />
          </Field>
          <Field label="Training participation">
            <input name="training_participation" className={inputCls} />
          </Field>
          <div className="sm:col-span-2 lg:col-span-3">
            <Field label="Follow-up notes">
              <textarea name="follow_up_notes" rows={2} className={inputCls} />
            </Field>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <PrimaryButton type="submit">
              <Send className="w-4 h-4" /> Register
            </PrimaryButton>
          </div>
        </form>
      </SectionCard>

      <SectionCard
        title="Beneficiaries"
        description={`${data.beneficiaries.length} records`}
        icon={Users}
      >
        <DataTable
          empty="No beneficiaries registered yet."
          headers={["Reference", "Name", "Project", "Location", "Registered", "Status"]}
          rows={data.beneficiaries.map((b) => [
            <RefChip>{b.reference}</RefChip>,
            <span className="font-medium text-foreground">{b.full_name}</span>,
            <span className="text-muted-foreground">{b.project_code ?? "—"}</span>,
            <span>{b.location ?? "—"}</span>,
            <span className="text-muted-foreground">{fmtDate(b.registration_date)}</span>,
            <StatusBadge status={b.participation_status} />,
          ])}
        />
      </SectionCard>
    </div>
  );
}

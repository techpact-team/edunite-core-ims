import { Send, Plus, FileText, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  SectionCard,
  Field,
  PrimaryButton,
  SecondaryButton,
  RefChip,
  StatusBadge,
  InfoCallout,
} from "../../ui-primitives";
import { insertRow, updateRow, fmtDate, type MealProgrammeData } from "../MealProgrammeData";
import { inputCls, nextRef, DataTable, type AfterFn } from "../MealProgrammeShared";

export function MealReporting({ data, after }: { data: MealProgrammeData; after: AfterFn }) {
  return (
    <div className="space-y-5">
      <SectionCard title="Generate MEAL report" icon={Plus} bodyClassName="space-y-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target as HTMLFormElement);
            const title = fd.get("title") as string;
            const report_type = fd.get("report_type") as string;
            if (!title || !report_type) {
              toast.error("Title and report type are required.");
              return;
            }
            await after(
              await insertRow("meal_programme_reports", {
                reference: nextRef("MEAL-RPT"),
                title,
                report_type,
                period_start: (fd.get("period_start") as string) || null,
                period_end: (fd.get("period_end") as string) || null,
                summary: (fd.get("summary") as string) || null,
                status: "draft",
              }),
              "Report generated.",
            );
            (e.target as HTMLFormElement).reset();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <Field label="Report title" required>
            <input name="title" className={inputCls} required />
          </Field>
          <Field label="Report type" required>
            <select name="report_type" className={inputCls} defaultValue="Programme performance">
              <option>Programme performance</option>
              <option>Indicator achievement</option>
              <option>Beneficiary</option>
              <option>Field monitoring</option>
              <option>Evaluation</option>
              <option>Organisational impact</option>
            </select>
          </Field>
          <Field label="Period start">
            <input name="period_start" type="date" className={inputCls} />
          </Field>
          <Field label="Period end">
            <input name="period_end" type="date" className={inputCls} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Summary">
              <textarea name="summary" rows={3} className={inputCls} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <PrimaryButton type="submit">
              <Send className="w-4 h-4" /> Generate report
            </PrimaryButton>
          </div>
        </form>
      </SectionCard>

      <SectionCard
        title="MEAL reports"
        description={`${data.reports.length} reports`}
        icon={FileText}
      >
        <DataTable
          empty="No reports generated yet."
          headers={["Reference", "Title", "Type", "Period", "Status", ""]}
          rows={data.reports.map((r) => [
            <RefChip>{r.reference}</RefChip>,
            <span className="font-medium text-foreground">{r.title}</span>,
            <span>{r.report_type}</span>,
            <span className="text-muted-foreground">
              {fmtDate(r.period_start)} → {fmtDate(r.period_end)}
            </span>,
            <StatusBadge status={r.status} />,
            <div className="flex gap-1">
              {r.status === "draft" && (
                <SecondaryButton
                  size="sm"
                  onClick={async () =>
                    after(
                      await updateRow("meal_programme_reports", r.id, { status: "submitted" }),
                      "Report submitted.",
                    )
                  }
                >
                  Submit
                </SecondaryButton>
              )}
              {r.status === "submitted" && (
                <SecondaryButton
                  size="sm"
                  onClick={async () =>
                    after(
                      await updateRow("meal_programme_reports", r.id, { status: "approved" }),
                      "Report approved.",
                    )
                  }
                >
                  Approve
                </SecondaryButton>
              )}
              {r.status === "approved" && (
                <SecondaryButton
                  size="sm"
                  onClick={async () =>
                    after(
                      await updateRow("meal_programme_reports", r.id, { status: "published" }),
                      "Report published.",
                    )
                  }
                >
                  Publish
                </SecondaryButton>
              )}
            </div>,
          ])}
        />
      </SectionCard>

      <InfoCallout tone="info" icon={CheckCircle2}>
        Consolidated MEAL reports can be submitted to the Executive Lead through the Executive
        Reports application, feeding Executive Management reporting.
      </InfoCallout>
    </div>
  );
}

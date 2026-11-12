import { useState, useMemo } from "react";
import { CheckCircle2, Hash, KeyRound } from "lucide-react";
import { useIMS } from "../../ims-context";
import { SectionCard, Field, PrimaryButton, RefChip, InfoCallout } from "../ui-primitives";
import type { EmployeeIdConfig } from "../../ims-types";

export function EmployeeIdPanel() {
  const { state, updateEmployeeIdConfig } = useIMS();
  const [form, setForm] = useState<EmployeeIdConfig>(state.employeeIdConfig);

  const preview = useMemo(() => {
    const padded = String(form.nextSequence).padStart(form.digits, "0");
    return `${form.prefix}${form.useDeptPrefix ? "-HR" : ""}-${padded}`;
  }, [form]);

  return (
    <SectionCard
      title="Employee ID Generation"
      description="Every employee receives a unique, permanent Staff ID. IDs are never reused after departure."
      icon={Hash}
      actions={
        <PrimaryButton onClick={() => updateEmployeeIdConfig(form)}>
          <CheckCircle2 className="w-4 h-4" /> Save Format
        </PrimaryButton>
      }
      bodyClassName="space-y-5"
    >
      <InfoCallout tone="info" icon={KeyRound}>
        Changing a department or job title never changes an employee's permanent Staff ID. IDs
        remain linked to all historical records.
      </InfoCallout>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="ID prefix" required hint='e.g. "E2S"'>
          <input
            className="ims-input"
            value={form.prefix}
            onChange={(e) => setForm((f) => ({ ...f, prefix: e.target.value }))}
          />
        </Field>
        <Field label="Number of digits" required hint="Zero-padded sequence length">
          <input
            type="number"
            min={2}
            max={8}
            className="ims-input"
            value={form.digits}
            onChange={(e) => setForm((f) => ({ ...f, digits: Number(e.target.value) }))}
          />
        </Field>
        <Field label="Starting sequence" required>
          <input
            type="number"
            min={1}
            className="ims-input"
            value={form.nextSequence}
            onChange={(e) => setForm((f) => ({ ...f, nextSequence: Number(e.target.value) }))}
          />
        </Field>
        <Field label="Department-specific prefix">
          <label className="flex items-center gap-2.5 mt-2.5">
            <input
              type="checkbox"
              checked={form.useDeptPrefix}
              onChange={(e) => setForm((f) => ({ ...f, useDeptPrefix: e.target.checked }))}
              className="w-4 h-4"
            />
            <span className="text-[15px] text-foreground">
              Insert department code segment (e.g. E2S-HR-0001)
            </span>
          </label>
        </Field>
      </div>
      <div className="flex items-center gap-2.5">
        <input
          type="checkbox"
          id="reuse"
          checked={form.reuseAfterDeparture}
          onChange={(e) => setForm((f) => ({ ...f, reuseAfterDeparture: e.target.checked }))}
          className="w-4 h-4"
        />
        <label htmlFor="reuse" className="text-[15px] text-foreground">
          Allow ID reuse after an employee leaves (not recommended — IDs should be permanent)
        </label>
      </div>
      <div className="rounded-lg border border-border bg-muted/40 p-4">
        <span className="text-[14px] text-muted-foreground">Next generated ID preview:</span>
        <div className="mt-1">
          <RefChip>{preview}</RefChip>
        </div>
      </div>
    </SectionCard>
  );
}

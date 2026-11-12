import { useState } from "react";
import { CheckCircle2, Power, Network } from "lucide-react";
import { useIMS } from "../../ims-context";
import {
  SectionCard,
  Field,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
  RefChip,
} from "../ui-primitives";

export function DepartmentPanel() {
  const { state, updateDepartment } = useIMS();
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <SectionCard
      title="Departments"
      description="Create, edit, activate and deactivate organisational departments."
      icon={Network}
      bodyClassName="space-y-3"
    >
      <div className="overflow-x-auto -mx-5 px-5">
        <table className="w-full text-[15px]">
          <thead>
            <tr className="text-left text-[13px] text-muted-foreground uppercase tracking-wide border-b border-border">
              <th className="py-2.5 pr-4 font-semibold">Code</th>
              <th className="py-2.5 pr-4 font-semibold">Name</th>
              <th className="py-2.5 pr-4 font-semibold">Head</th>
              <th className="py-2.5 pr-4 font-semibold">Staff</th>
              <th className="py-2.5 pr-4 font-semibold">Status</th>
              <th className="py-2.5 pr-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {state.departments.map((d) => {
              const head = state.users.find((u) => u.id === d.headEmployeeId);
              const isEditing = editing === d.id;
              return (
                <tr key={d.id} className="border-b border-border/60">
                  <td className="py-2.5 pr-4">
                    <RefChip>{d.code}</RefChip>
                  </td>
                  <td className="py-2.5 pr-4 font-medium text-foreground">{d.name}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground">{head?.name ?? d.headName}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground">{d.employeeCount}</td>
                  <td className="py-2.5 pr-4">
                    <StatusBadge status={d.active ? "Active" : "Deactivated"} />
                  </td>
                  <td className="py-2.5 pr-4 text-right">
                    <SecondaryButton onClick={() => setEditing(isEditing ? null : d.id)}>
                      {isEditing ? "Close" : "Edit"}
                    </SecondaryButton>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {editing && (
        <EditDepartmentForm
          deptId={editing}
          onSave={(patch) => {
            updateDepartment(editing, patch);
            setEditing(null);
          }}
          onCancel={() => setEditing(null)}
        />
      )}
    </SectionCard>
  );
}

function EditDepartmentForm({
  deptId,
  onSave,
  onCancel,
}: {
  deptId: string;
  onSave: (patch: {
    name: string;
    description: string;
    headEmployeeId: string;
    active: boolean;
  }) => void;
  onCancel: () => void;
}) {
  const { state } = useIMS();
  const dept = state.departments.find((d) => d.id === deptId)!;
  const [name, setName] = useState(dept.name);
  const [description, setDescription] = useState(dept.description);
  const [headEmployeeId, setHeadEmployeeId] = useState(dept.headEmployeeId);
  const [active, setActive] = useState(dept.active);

  return (
    <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-4">
      <h4 className="font-bold text-[16px] text-foreground">Edit department — {dept.name}</h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Name" required>
          <input className="ims-input" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Department head">
          <select
            className="ims-input"
            value={headEmployeeId}
            onChange={(e) => setHeadEmployeeId(e.target.value)}
          >
            {state.users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} — {u.position ?? u.jobTitle}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Description">
        <textarea
          className="ims-input min-h-[70px]"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
      <label className="flex items-center gap-2.5">
        <input
          type="checkbox"
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
          className="w-4 h-4"
        />
        <span className="text-[15px] text-foreground">Department is active</span>
      </label>
      <div className="flex items-center gap-2">
        <PrimaryButton onClick={() => onSave({ name, description, headEmployeeId, active })}>
          <CheckCircle2 className="w-4 h-4" /> Save Department
        </PrimaryButton>
        <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>
      </div>
      <p className="text-[12px] text-muted-foreground flex items-center gap-1.5">
        <Power className="w-3.5 h-3.5" /> Activating/deactivating a department does not delete
        records.
      </p>
    </div>
  );
}

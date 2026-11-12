import { useState } from "react";
import { CheckCircle2, Power, ShieldCheck } from "lucide-react";
import { useIMS } from "../../ims-context";
import { SectionCard, Field, PrimaryButton, SecondaryButton, StatusBadge } from "../ui-primitives";
import { IconAction } from "./shared";
import type { RoleDefinition } from "../../ims-types";

export function RolesPanel() {
  const { state, saveRole, toggleRoleActive } = useIMS();
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <SectionCard
      title="Roles & Permissions"
      description="Configure module, workflow and data access per role. Critical system permissions are protected."
      icon={ShieldCheck}
      bodyClassName="space-y-3"
    >
      <div className="overflow-x-auto -mx-5 px-5">
        <table className="w-full text-[15px]">
          <thead>
            <tr className="text-left text-[13px] text-muted-foreground uppercase tracking-wide border-b border-border">
              <th className="py-2.5 pr-4 font-semibold">Role</th>
              <th className="py-2.5 pr-4 font-semibold">Users</th>
              <th className="py-2.5 pr-4 font-semibold">Module access</th>
              <th className="py-2.5 pr-4 font-semibold">Workflow</th>
              <th className="py-2.5 pr-4 font-semibold">Data access</th>
              <th className="py-2.5 pr-4 font-semibold">Status</th>
              <th className="py-2.5 pr-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {state.roleDefinitions.map((r) => (
              <tr key={r.id} className="border-b border-border/60 align-top">
                <td className="py-2.5 pr-4">
                  <div className="font-semibold text-foreground uppercase">
                    {r.name.replace(/_/g, " ")}
                  </div>
                  <div className="text-[13px] text-muted-foreground max-w-xs">{r.description}</div>
                </td>
                <td className="py-2.5 pr-4 text-muted-foreground">{r.userCount}</td>
                <td className="py-2.5 pr-4">
                  <div className="flex flex-wrap gap-1">
                    {r.moduleAccess.slice(0, 4).map((m) => (
                      <span
                        key={m}
                        className="text-[12px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono"
                      >
                        {m}
                      </span>
                    ))}
                    {r.moduleAccess.length > 4 && (
                      <span className="text-[12px] text-muted-foreground">
                        +{r.moduleAccess.length - 4}
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-2.5 pr-4">
                  <div className="flex flex-wrap gap-1">
                    {r.workflowAccess.length === 0 ? (
                      <span className="text-[13px] text-muted-foreground">—</span>
                    ) : (
                      r.workflowAccess.map((w) => (
                        <span
                          key={w}
                          className="text-[12px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-mono"
                        >
                          {w}
                        </span>
                      ))
                    )}
                  </div>
                </td>
                <td className="py-2.5 pr-4">
                  <div className="flex flex-wrap gap-1">
                    {r.dataAccess.map((d) => (
                      <span
                        key={d}
                        className="text-[12px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="py-2.5 pr-4">
                  <StatusBadge status={r.active ? "Active" : "Deactivated"} />
                </td>
                <td className="py-2.5 pr-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <SecondaryButton onClick={() => setEditing(editing === r.id ? null : r.id)}>
                      {editing === r.id ? "Close" : "Edit"}
                    </SecondaryButton>
                    <IconAction
                      title={r.active ? "Deactivate" : "Activate"}
                      icon={Power}
                      onClick={() => toggleRoleActive(r.id)}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <EditRoleForm
          roleId={editing}
          onSave={(role) => {
            saveRole(role);
            setEditing(null);
          }}
          onCancel={() => setEditing(null)}
        />
      )}
    </SectionCard>
  );
}

function EditRoleForm({
  roleId,
  onSave,
  onCancel,
}: {
  roleId: string;
  onSave: (r: RoleDefinition) => void;
  onCancel: () => void;
}) {
  const { state } = useIMS();
  const role = state.roleDefinitions.find((r) => r.id === roleId)!;
  const [description, setDescription] = useState(role.description);
  const [moduleAccess, setModuleAccess] = useState(role.moduleAccess.join(", "));
  const [workflowAccess, setWorkflowAccess] = useState(role.workflowAccess.join(", "));
  const [dataAccess, setDataAccess] = useState(role.dataAccess.join(", "));

  return (
    <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-4">
      <h4 className="font-bold text-[16px] text-foreground uppercase">
        Edit role — {role.name.replace(/_/g, " ")}
      </h4>
      <Field label="Description">
        <textarea
          className="ims-input min-h-[60px]"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Field label="Module access" hint="Comma-separated, e.g. hr:view, finance:approve">
          <input
            className="ims-input"
            value={moduleAccess}
            onChange={(e) => setModuleAccess(e.target.value)}
          />
        </Field>
        <Field label="Workflow access" hint="e.g. submit, review, approve">
          <input
            className="ims-input"
            value={workflowAccess}
            onChange={(e) => setWorkflowAccess(e.target.value)}
          />
        </Field>
        <Field label="Data access" hint="e.g. own, department, organisation-wide">
          <input
            className="ims-input"
            value={dataAccess}
            onChange={(e) => setDataAccess(e.target.value)}
          />
        </Field>
      </div>
      <div className="flex items-center gap-2">
        <PrimaryButton
          onClick={() =>
            onSave({
              ...role,
              description,
              moduleAccess: moduleAccess
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
              workflowAccess: workflowAccess
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
              dataAccess: dataAccess
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
        >
          <CheckCircle2 className="w-4 h-4" /> Save Role
        </PrimaryButton>
        <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>
      </div>
    </div>
  );
}

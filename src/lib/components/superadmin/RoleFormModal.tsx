import React from "react";
import { X, AlertCircle, Sparkles } from "lucide-react";
import {
  PERMITTED_APPS_LIST,
  ALLOWED_ACTIONS_LIST,
  type EmisDepartmentItem,
  type EmisOrgRoleItem,
} from "@/lib/superadmin-org.functions";
import { OPERATIONAL_DASHBOARDS } from "@/lib/operational-dashboards";
import { ROLE_PRESETS } from "@/lib/role-presets";

export interface RoleFormState {
  roleName: string;
  description: string;
  departmentCode: string;
  permittedApps: string[];
  allowedActions: string[];
  dashboardKey: string;
  status: "active" | "inactive" | "archived";
}

interface RoleFormModalProps {
  open: boolean;
  editingRole: EmisOrgRoleItem | null;
  roleForm: RoleFormState;
  setRoleForm: React.Dispatch<React.SetStateAction<RoleFormState>>;
  departments: EmisDepartmentItem[];
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export function RoleFormModal({
  open,
  editingRole,
  roleForm,
  setRoleForm,
  departments,
  submitting,
  onSubmit,
  onClose,
}: RoleFormModalProps) {
  if (!open) return null;

  const applyPreset = (presetId: string) => {
    const preset = ROLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setRoleForm((f) => ({
      ...f,
      roleName: preset.roleName,
      description: preset.roleDescription,
      permittedApps: preset.permittedApps,
      allowedActions: preset.allowedActions,
      dashboardKey: preset.dashboardKey,
    }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-card border border-border rounded-2xl shadow-xl max-w-lg w-full p-6 space-y-4 my-8">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">
            {editingRole ? "Edit Staff Role" : "Add Staff Role"}
          </h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {/* Role Preset Selector */}
          <div className="p-3 rounded-lg border border-primary/20 bg-primary/5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span>Quick Role Preset</span>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Select a pre-configured role template to auto-fill the name, permitted applications,
              allowed actions and dashboard. You can still adjust any field afterwards.
            </p>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) applyPreset(e.target.value);
              }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
            >
              <option value="">-- Choose a preset to auto-fill (optional) --</option>
              {ROLE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Role Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Finance Officer, Field Coordinator"
              value={roleForm.roleName}
              onChange={(e) => setRoleForm({ ...roleForm, roleName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Associated Department *
            </label>
            <select
              required
              value={roleForm.departmentCode}
              onChange={(e) => setRoleForm({ ...roleForm, departmentCode: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
            >
              <option value="">Select a Department…</option>
              {departments.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Description</label>
            <textarea
              rows={2}
              placeholder="Responsibilities and purpose of this staff role"
              value={roleForm.description}
              onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Working Dashboard Selection */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Assigned Operational Dashboard *
            </label>
            <select
              value={roleForm.dashboardKey}
              onChange={(e) => setRoleForm({ ...roleForm, dashboardKey: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
            >
              <option value="">-- No Dashboard Configured --</option>
              {OPERATIONAL_DASHBOARDS.map((dash) => (
                <option key={dash.key} value={dash.key}>
                  {dash.name}
                </option>
              ))}
            </select>
            {!roleForm.dashboardKey && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                This role needs a dashboard before staff can be invited to use it.
              </p>
            )}
          </div>

          {/* Permitted Applications */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Permitted Applications
            </label>
            <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg border border-border bg-muted/20">
              {PERMITTED_APPS_LIST.map((app) => {
                const checked = roleForm.permittedApps.includes(app.id);
                return (
                  <label
                    key={app.id}
                    className="flex items-center gap-2 text-xs cursor-pointer"
                    title={app.description}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setRoleForm({
                            ...roleForm,
                            permittedApps: [...roleForm.permittedApps, app.id],
                          });
                        } else {
                          setRoleForm({
                            ...roleForm,
                            permittedApps: roleForm.permittedApps.filter((id) => id !== app.id),
                          });
                        }
                      }}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>{app.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Allowed Actions */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Allowed Actions
            </label>
            <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg border border-border bg-muted/20">
              {ALLOWED_ACTIONS_LIST.map((act) => {
                const checked = roleForm.allowedActions.includes(act.id);
                return (
                  <label
                    key={act.id}
                    className="flex items-center gap-2 text-xs cursor-pointer"
                    title={act.description}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setRoleForm({
                            ...roleForm,
                            allowedActions: [...roleForm.allowedActions, act.id],
                          });
                        } else {
                          setRoleForm({
                            ...roleForm,
                            allowedActions: roleForm.allowedActions.filter((id) => id !== act.id),
                          });
                        }
                      }}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>{act.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {submitting ? "Saving…" : editingRole ? "Save Changes" : "Create Role"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

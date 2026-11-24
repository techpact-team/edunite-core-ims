import { memo } from "react";
import { X } from "lucide-react";
import type { EmisOrgRoleItem, SuperAdminStaffItem } from "./types";

interface AssignRoleModalProps {
  roleTarget: EmisOrgRoleItem;
  staffList: SuperAdminStaffItem[];
  selectedStaffId: string;
  submitting: boolean;
  onSelectStaff: (staffId: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const AssignRoleModal = memo(function AssignRoleModal({
  roleTarget,
  staffList,
  selectedStaffId,
  submitting,
  onSelectStaff,
  onSubmit,
  onClose,
}: AssignRoleModalProps) {
  const enrolledStaff = staffList.filter((s) => s.departmentCode === roleTarget.departmentCode);
  const otherStaff = staffList.filter((s) => s.departmentCode !== roleTarget.departmentCode);

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">Assign Role to Staff</h3>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 rounded-lg border border-border bg-muted/30 text-xs space-y-1">
          <div>
            Role: <strong>{roleTarget.roleName}</strong>
          </div>
          <div>
            Department: <strong>{roleTarget.departmentCode}</strong>
          </div>
          <div>
            Configured Dashboard: <strong>{roleTarget.dashboardName || "None"}</strong>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Select Staff Member (Any staff member in directory)
            </label>
            {staffList.length === 0 ? (
              <p className="text-xs text-amber-600 dark:text-amber-400 p-2 border border-amber-200 dark:border-amber-800 rounded bg-amber-50 dark:bg-amber-950/20">
                No staff members currently in the directory. Please add staff first in User Management.
              </p>
            ) : (
              <select
                required
                value={selectedStaffId}
                onChange={(e) => onSelectStaff(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
              >
                <option value="">Select staff member…</option>
                {enrolledStaff.length > 0 && (
                  <optgroup label={`Enrolled in ${roleTarget.departmentCode}`}>
                    {enrolledStaff.map((s) => (
                      <option key={s.staffId} value={s.staffId}>
                        {s.fullName} ({s.staffId}) - {s.position || "Staff"}
                      </option>
                    ))}
                  </optgroup>
                )}
                {otherStaff.length > 0 && (
                  <optgroup label="Other Staff (Will be transferred/enrolled)">
                    {otherStaff.map((s) => (
                      <option key={s.staffId} value={s.staffId}>
                        {s.fullName} ({s.staffId}) - {s.position || "Staff"} (
                        {s.departmentName || s.departmentCode || "Unassigned"})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            )}
            <p className="text-[11px] text-muted-foreground mt-1.5">
              Any registered staff member can be assigned this role and its configured dashboard.
            </p>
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
              disabled={submitting || !selectedStaffId || staffList.length === 0}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {submitting ? "Assigning…" : "Confirm Role Assignment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
});

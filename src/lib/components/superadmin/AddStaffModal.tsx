import React, { useState, useMemo } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { X, Lock, Loader2 } from "lucide-react";
import type { SuperAdminStaffItem } from "@/lib/superadmin.functions";
import {
  addStaffFn,
  type EmisDepartmentItem,
  type EmisOrgRoleItem,
} from "@/lib/superadmin-org.functions";

export interface AddStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  staffList: SuperAdminStaffItem[];
  departments: EmisDepartmentItem[];
  roles: EmisOrgRoleItem[];
  onStaffAdded: (
    createdStaffId: string,
    createdDeptCode?: string | null,
    staffName?: string,
  ) => void;
  onRefresh: () => void;
}

// Explicit result shape so the success/error branches narrow cleanly.
type AddStaffResult = {
  ok: boolean;
  error?: string;
  message?: string;
  staffId?: string;
  departmentCode?: string | null;
};

export function AddStaffModal({
  isOpen,
  onClose,
  staffList,
  departments,
  onStaffAdded,
  onRefresh,
}: AddStaffModalProps) {
  const addStaff = useServerFn(addStaffFn);

  // System auto-generated Staff ID derived from highest sequential existing ID.
  // Display only: the server generates the authoritative ID on save.
  const nextGeneratedStaffId = useMemo(() => {
    let maxNumber = 0;
    for (const s of staffList ?? []) {
      const match = (s.staffId || "").match(/^(?:STF|D)-?(\d+)$/i);
      if (match && match[1]) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxNumber) maxNumber = num;
      }
    }
    return `STF-${String(maxNumber + 1).padStart(3, "0")}`;
  }, [staffList]);

  const [form, setForm] = useState({
    fullName: "",
    position: "Staff Member",
    departmentCode: "",
    email: "",
    phone: "",
    status: "active" as "active" | "inactive",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      toast.error("Full name is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      // Staff ID is intentionally not sent: the system generates it on the server.
      const res = (await addStaff({
        data: {
          fullName: form.fullName.trim(),
          email: form.email.trim() || undefined,
          phone: form.phone.trim() || undefined,
          position: form.position.trim(),
          departmentCode: form.departmentCode.trim() || undefined,
          status: form.status,
        },
      })) as AddStaffResult;

      if (res.ok) {
        const createdId = res.staffId || nextGeneratedStaffId;
        toast.success(res.message || `Staff member registered with ID ${createdId}.`);
        onClose();
        setForm({
          fullName: "",
          position: "Staff Member",
          departmentCode: "",
          email: "",
          phone: "",
          status: "active",
        });
        onRefresh();
        onStaffAdded(createdId, res.departmentCode, form.fullName.trim());
      } else {
        toast.error(res.error || "Failed to add staff member.");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred while adding staff member.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">Add Staff Member</h3>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-muted-foreground">
          Register a staff member in the central Staff Directory. They will not be automatically
          enrolled in a department or sent an invitation.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Full Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Jane Phiri"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-foreground">Staff ID</label>
              <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                <Lock className="w-3 h-3" /> Auto-generated by system
              </span>
            </div>
            <input
              type="text"
              readOnly
              disabled
              value={nextGeneratedStaffId}
              aria-readonly="true"
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-muted/60 text-foreground font-mono font-semibold cursor-not-allowed select-all focus:outline-none"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Assigned automatically by the system to maintain unique sequence. Uneditable.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Official Position
            </label>
            <input
              type="text"
              placeholder="e.g. Finance Officer, Programme Lead"
              value={form.position}
              onChange={(e) => setForm({ ...form, position: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Department (Optional — enroll now or leave unassigned)
            </label>
            <select
              value={form.departmentCode}
              onChange={(e) => setForm({ ...form, departmentCode: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
            >
              <option value="">Leave Unassigned (Assign later)</option>
              {departments.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Email Address (Optional until invitation)
            </label>
            <input
              type="email"
              placeholder="staff@edunite2serve.org"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Phone Number</label>
            <input
              type="tel"
              placeholder="+265 99 123 4567"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Staff Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as any })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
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
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Saving…
                </>
              ) : (
                "Save Staff Member"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { X, Loader2, Pencil } from "lucide-react";
import type { SuperAdminStaffItem } from "@/lib/superadmin.functions";
import { updateStaffFn } from "@/lib/superadmin-org.functions";

interface EditStaffModalProps {
  staff: SuperAdminStaffItem | null;
  onClose: () => void;
  onSaved: () => void;
}

export function EditStaffModal({ staff, onClose, onSaved }: EditStaffModalProps) {
  const updateStaff = useServerFn(updateStaffFn);
  const [form, setForm] = useState({
    fullName: "",
    position: "",
    email: "",
    phone: "",
    status: "active" as "active" | "inactive",
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (staff) {
      setForm({
        fullName: staff.fullName || "",
        position: staff.position || "",
        email: staff.email || "",
        phone: staff.phone || "",
        status: (staff.status as "active" | "inactive") || "active",
      });
    }
  }, [staff]);

  if (!staff) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!staff) return;
    if (!form.fullName.trim()) {
      toast.error("Full name is required.");
      return;
    }
    setBusy(true);
    try {
      const res = await updateStaff({
        data: {
          staffId: staff.staffId,
          fullName: form.fullName.trim(),
          position: form.position.trim(),
          email: form.email.trim() || null,
          phone: form.phone.trim() || null,
          status: form.status,
        },
      });
      if (res.ok) {
        toast.success(res.message || "Staff details updated successfully.");
        onSaved();
        onClose();
      } else {
        toast.error(res.error || "Failed to update staff details.");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred while updating.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Pencil className="w-5 h-5 text-primary" />
            <span>Edit Staff Details</span>
          </h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 rounded-lg border border-border bg-muted/30 text-xs">
          <div>
            Staff ID: <strong className="font-mono">{staff.staffId}</strong>
          </div>
          <div>
            Department:{" "}
            <strong>{staff.departmentName || staff.departmentCode || "Unassigned"}</strong>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Official Position
            </label>
            <input
              type="text"
              value={form.position}
              onChange={(e) => setForm({ ...form, position: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Phone Number</label>
            <input
              type="tel"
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
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {busy ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <Pencil className="w-3.5 h-3.5" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

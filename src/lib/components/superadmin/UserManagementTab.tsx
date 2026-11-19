import React, { useState, useEffect, useMemo } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Shield,
  KeyRound,
  Send,
  Ban,
  UserCheck,
  RefreshCw,
  Users,
  Building2,
  Plus,
  Briefcase,
  AlertCircle,
  X,
  Loader2,
  ArrowRight,
} from "lucide-react";
import type { SuperAdminStaffItem } from "@/lib/superadmin.functions";
import {
  getEmisDepartmentsFn,
  addStaffFn,
  updateStaffFn,
  enrollStaffInDepartmentFn,
  getOrgRolesFn,
  assignRoleToStaffFn,
  validateStaffForInvitationFn,
  type EmisDepartmentItem,
  type EmisOrgRoleItem,
} from "@/lib/superadmin-org.functions";

interface UserManagementTabProps {
  staffList: SuperAdminStaffItem[];
  onRefresh: () => void;
  onSendInvitation: (staffId: string, email: string) => Promise<any>;
  onToggleStatus: (staffId: string, currentActive: boolean) => Promise<any>;
  onResetPassword: (email: string) => Promise<any>;
}

export function UserManagementTab({
  staffList,
  onRefresh,
  onSendInvitation,
  onToggleStatus,
  onResetPassword,
}: UserManagementTabProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Departments and Roles from database
  const [departments, setDepartments] = useState<EmisDepartmentItem[]>([]);
  const [roles, setRoles] = useState<EmisOrgRoleItem[]>([]);

  // Modals state
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [staffForm, setStaffForm] = useState({
    fullName: "",
    staffId: "",
    email: "",
    phone: "",
    position: "Staff Member",
    status: "active" as "active" | "inactive",
  });

  const [assignDeptStaff, setAssignDeptStaff] = useState<SuperAdminStaffItem | null>(null);
  const [deptAssignmentForm, setDeptAssignmentForm] = useState({
    departmentCode: "",
    effectiveDate: new Date().toISOString().split("T")[0],
  });

  const [assignRoleStaff, setAssignRoleStaff] = useState<SuperAdminStaffItem | null>(null);
  const [selectedRoleId, setSelectedRoleId] = useState("");

  const [invitationSummary, setInvitationSummary] = useState<{
    staffId: string;
    fullName: string;
    email: string;
    departmentName: string;
    roleName: string;
    dashboardName: string;
  } | null>(null);

  // Server functions
  const getDepartments = useServerFn(getEmisDepartmentsFn);
  const getRoles = useServerFn(getOrgRolesFn);
  const addStaff = useServerFn(addStaffFn);
  const enrollDept = useServerFn(enrollStaffInDepartmentFn);
  const assignRole = useServerFn(assignRoleToStaffFn);
  const validateInvite = useServerFn(validateStaffForInvitationFn);

  useEffect(() => {
    let active = true;
    Promise.all([getDepartments(), getRoles({ data: {} })]).then(([dRes, rRes]) => {
      if (!active) return;
      if (dRes?.ok) setDepartments(dRes.departments);
      if (rRes?.ok) setRoles(rRes.roles);
    });
    return () => {
      active = false;
    };
  }, [getDepartments, getRoles]);

  // Filter staff list
  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      const matchesSearch =
        s.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.staffId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.position && s.position.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (s.email && s.email.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesDept =
        departmentFilter === "ALL" ||
        (departmentFilter === "UNASSIGNED" && !s.departmentCode) ||
        s.departmentCode === departmentFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && s.isActive && s.authUserId) ||
        (statusFilter === "SUSPENDED" && !s.isActive && s.authUserId) ||
        (statusFilter === "PENDING" && !s.authUserId);

      return matchesSearch && matchesDept && matchesStatus;
    });
  }, [staffList, searchTerm, departmentFilter, statusFilter]);

  // Handle Add Staff submission
  const handleAddStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffForm.fullName.trim()) {
      toast.error("Full name is required.");
      return;
    }

    setIsSubmitting(true);
    setActionMessage(null);
    try {
      const res = await addStaff({
        data: {
          fullName: staffForm.fullName.trim(),
          staffId: staffForm.staffId.trim() || undefined,
          email: staffForm.email.trim() || undefined,
          phone: staffForm.phone.trim() || undefined,
          position: staffForm.position.trim(),
          status: staffForm.status,
        },
      });

      if (res.ok) {
        setActionMessage({
          type: "success",
          text:
            res.message ||
            "Staff member added successfully. You can now assign them to a department.",
        });
        toast.success(res.message || "Staff member added successfully.");
        setShowAddStaffModal(false);
        setStaffForm({
          fullName: "",
          staffId: "",
          email: "",
          phone: "",
          position: "Staff Member",
          status: "active",
        });
        onRefresh();
      } else {
        setActionMessage({ type: "error", text: res.error || "Failed to add staff member." });
        toast.error(res.error || "Failed to add staff member.");
      }
    } catch (err: any) {
      setActionMessage({ type: "error", text: err.message || "An error occurred." });
      toast.error(err.message || "An error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Department Assignment submission
  const handleAssignDeptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignDeptStaff || !deptAssignmentForm.departmentCode) {
      toast.error("Please select a department.");
      return;
    }

    setIsSubmitting(true);
    setActionMessage(null);
    try {
      const res = await enrollDept({
        data: {
          staffId: assignDeptStaff.staffId,
          departmentCode: deptAssignmentForm.departmentCode,
          effectiveDate: deptAssignmentForm.effectiveDate,
        },
      });

      if (res.ok) {
        setActionMessage({
          type: "success",
          text: res.message || "Staff member assigned to department successfully.",
        });
        toast.success(res.message || "Staff member assigned to department successfully.");
        setAssignDeptStaff(null);
        onRefresh();
      } else {
        setActionMessage({ type: "error", text: res.error || "Failed to assign department." });
        toast.error(res.error || "Failed to assign department.");
      }
    } catch (err: any) {
      setActionMessage({ type: "error", text: err.message || "An error occurred." });
      toast.error(err.message || "An error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Role Assignment submission
  const handleAssignRoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignRoleStaff || !selectedRoleId) {
      toast.error("Please select a role.");
      return;
    }

    setIsSubmitting(true);
    setActionMessage(null);
    try {
      const res = await assignRole({
        data: {
          staffId: assignRoleStaff.staffId,
          roleId: selectedRoleId,
        },
      });

      if (res.ok) {
        setActionMessage({
          type: "success",
          text: res.message || "Role assigned successfully.",
        });
        toast.success(res.message || "Role assigned successfully.");
        setAssignRoleStaff(null);
        setSelectedRoleId("");
        onRefresh();
      } else {
        setActionMessage({ type: "error", text: res.error || "Failed to assign role." });
        toast.error(res.error || "Failed to assign role.");
      }
    } catch (err: any) {
      setActionMessage({ type: "error", text: err.message || "An error occurred." });
      toast.error(err.message || "An error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Initiate Invite Staff with pre-flight check
  const handleStartInvite = async (staff: SuperAdminStaffItem) => {
    setIsSubmitting(true);
    setActionMessage(null);
    try {
      const res = await validateInvite({ data: { staffId: staff.staffId } });
      if (res.ok && res.canInvite && res.summary) {
        setInvitationSummary({
          staffId: res.summary.staffId,
          fullName: res.summary.fullName,
          email: res.summary.email || staff.email || "",
          departmentName: res.summary.departmentName || "Unassigned",
          roleName: res.summary.roleName,
          dashboardName: res.summary.dashboardName || "None",
        });
      } else {
        toast.error(res.error || "This staff member is not yet eligible for an invitation.");
      }
    } catch (err: any) {
      toast.error(err.message || "Pre-flight validation failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Confirm Invite Send
  const handleConfirmInvite = async () => {
    if (!invitationSummary) return;
    setIsSubmitting(true);
    try {
      const res = await onSendInvitation(invitationSummary.staffId, invitationSummary.email);
      if (res?.success) {
        setActionMessage({
          type: "success",
          text: `Invitation successfully sent to ${invitationSummary.email}.`,
        });
        setInvitationSummary(null);
        onRefresh();
      } else {
        setActionMessage({
          type: "error",
          text: res?.error || "Failed to dispatch invitation.",
        });
      }
    } catch (err: any) {
      setActionMessage({ type: "error", text: err.message || "Invitation failed." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-foreground text-base flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            <span>Staff Directory &amp; User Accounts</span>
          </h3>
          <p className="text-sm text-muted-foreground mt-0.5">
            Register staff members into the central directory, enroll them in departments, assign
            roles, and manage authentication accounts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setStaffForm({
                fullName: "",
                staffId: "",
                email: "",
                phone: "",
                position: "Staff Member",
                status: "active",
              });
              setShowAddStaffModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 shadow transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Staff
          </button>
        </div>
      </div>

      {/* Banner / Feedback */}
      {actionMessage && (
        <div
          className={`p-3.5 rounded-lg text-sm border flex items-center justify-between ${
            actionMessage.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200"
              : "bg-destructive/10 text-destructive border-destructive/20"
          }`}
        >
          <span>{actionMessage.text}</span>
          <button
            onClick={() => setActionMessage(null)}
            className="text-xs font-semibold underline ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-xl border border-border bg-card">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by Staff ID (e.g. STF-001), name, position, or email…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Filter className="w-3.5 h-3.5" />
            <span>Dept:</span>
          </div>
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="text-xs rounded-lg border border-border bg-background px-2.5 py-2 font-medium focus:ring-2 focus:ring-primary"
          >
            <option value="ALL">All Staff ({staffList.length})</option>
            <option value="UNASSIGNED">
              Unassigned ({staffList.filter((s) => !s.departmentCode).length})
            </option>
            {departments.map((d) => {
              const count = staffList.filter((s) => s.departmentCode === d.code).length;
              return (
                <option key={d.code} value={d.code}>
                  {d.name} ({count})
                </option>
              );
            })}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs rounded-lg border border-border bg-background px-2.5 py-2 font-medium focus:ring-2 focus:ring-primary"
          >
            <option value="ALL">All Account Statuses</option>
            <option value="ACTIVE">Active Account</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="PENDING">Pending Setup</option>
          </select>

          <button
            onClick={onRefresh}
            title="Reload table data"
            className="p-2 rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Staff Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <th className="py-3 px-4">Staff ID</th>
                <th className="py-3 px-4">Full Name &amp; Position</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Assigned Dashboard</th>
                <th className="py-3 px-4">Verified Email</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground text-sm">
                    {staffList.length === 0 ? (
                      <div className="space-y-2">
                        <Users className="w-8 h-8 mx-auto text-muted-foreground" />
                        <p className="font-semibold text-foreground">
                          Staff Directory is initially empty
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Click &quot;Add Staff&quot; above to create the first staff record.
                        </p>
                      </div>
                    ) : (
                      "No staff records match the current filter or search criteria."
                    )}
                  </td>
                </tr>
              ) : (
                filteredStaff.map((s) => {
                  const hasDept = Boolean(s.departmentCode);
                  const hasDashboard = Boolean(s.dashboardKey);

                  return (
                    <tr key={s.staffId} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-xs text-primary">
                        {s.staffId}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-foreground">{s.fullName}</div>
                        <div className="text-xs text-muted-foreground">
                          {s.position || "Staff Member"}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {hasDept ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-muted text-foreground border border-border/60">
                            <Building2 className="w-3 h-3 text-muted-foreground" />
                            {s.departmentName || s.departmentCode}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                            <AlertCircle className="w-3 h-3" /> Awaiting Department
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono">
                        {hasDashboard ? (
                          <span className="text-foreground">{s.dashboardName}</span>
                        ) : (
                          <span className="text-muted-foreground italic">
                            {hasDept ? "Awaiting Role / Dashboard" : "—"}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono">
                        {s.email ? (
                          <span className="text-foreground">{s.email}</span>
                        ) : (
                          <span className="text-muted-foreground italic">No email</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {s.authUserId && s.isActive && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                            <CheckCircle2 className="w-3 h-3" /> Active
                          </span>
                        )}
                        {s.authUserId && !s.isActive && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300">
                            <XCircle className="w-3 h-3" /> Suspended
                          </span>
                        )}
                        {!s.authUserId && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                            <Clock className="w-3 h-3" /> Not Invited
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* 1. Assign / Transfer Department */}
                          <button
                            onClick={() => {
                              setAssignDeptStaff(s);
                              setDeptAssignmentForm({
                                departmentCode: s.departmentCode || departments[0]?.code || "",
                                effectiveDate: new Date().toISOString().split("T")[0],
                              });
                            }}
                            title={hasDept ? "Transfer Department" : "Assign Department"}
                            className="p-1.5 rounded border border-border text-xs font-medium hover:bg-muted text-foreground"
                          >
                            <Building2 className="w-3.5 h-3.5" />
                          </button>

                          {/* 2. Assign Role (only if enrolled in department) */}
                          {hasDept && (
                            <button
                              onClick={() => {
                                setAssignRoleStaff(s);
                                const deptRoles = roles.filter(
                                  (r) => r.departmentCode === s.departmentCode,
                                );
                                setSelectedRoleId(deptRoles[0]?.roleId || "");
                              }}
                              title="Assign Role &amp; Dashboard"
                              className="p-1.5 rounded border border-border text-xs font-medium hover:bg-muted text-foreground"
                            >
                              <Briefcase className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* 3. Send Invitation (if not already active) */}
                          {!s.authUserId ? (
                            <button
                              onClick={() => handleStartInvite(s)}
                              disabled={isSubmitting}
                              title="Send Invitation"
                              className="px-2 py-1 text-xs rounded border border-primary/40 text-primary hover:bg-primary/10 font-medium inline-flex items-center gap-1"
                            >
                              <Send className="w-3 h-3" /> Invite
                            </button>
                          ) : (
                            <>
                              {/* Suspend / Activate toggle */}
                              <button
                                onClick={() => onToggleStatus(s.staffId, s.isActive)}
                                disabled={isSubmitting}
                                title={s.isActive ? "Suspend account" : "Reactivate account"}
                                className={`p-1.5 rounded border text-xs font-medium transition-colors ${
                                  s.isActive
                                    ? "border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300"
                                    : "border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300"
                                }`}
                              >
                                {s.isActive ? (
                                  <Ban className="w-3.5 h-3.5" />
                                ) : (
                                  <UserCheck className="w-3.5 h-3.5" />
                                )}
                              </button>

                              {/* Password Reset */}
                              {s.email && (
                                <button
                                  onClick={() => onResetPassword(s.email!)}
                                  disabled={isSubmitting}
                                  title="Send Password Reset Email"
                                  className="p-1.5 rounded border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                                >
                                  <KeyRound className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: ADD STAFF */}
      {showAddStaffModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">Add Staff Member</h3>
              <button
                onClick={() => setShowAddStaffModal(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground">
              Register a staff member in the central Staff Directory. They will not be automatically
              enrolled in a department or sent an invitation.
            </p>

            <form onSubmit={handleAddStaffSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jane Phiri"
                  value={staffForm.fullName}
                  onChange={(e) => setStaffForm({ ...staffForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Staff ID (Optional — auto-generated if left blank)
                </label>
                <input
                  type="text"
                  placeholder="e.g. STF-001 (auto-assigned if empty)"
                  value={staffForm.staffId}
                  onChange={(e) =>
                    setStaffForm({ ...staffForm, staffId: e.target.value.toUpperCase() })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background font-mono focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Official Position
                </label>
                <input
                  type="text"
                  placeholder="e.g. Finance Officer, Programme Lead"
                  value={staffForm.position}
                  onChange={(e) => setStaffForm({ ...staffForm, position: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Email Address (Optional until invitation)
                </label>
                <input
                  type="email"
                  placeholder="staff@edunite2serve.org"
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  placeholder="+265 99 123 4567"
                  value={staffForm.phone}
                  onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Staff Status
                </label>
                <select
                  value={staffForm.status}
                  onChange={(e) => setStaffForm({ ...staffForm, status: e.target.value as any })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddStaffModal(false)}
                  className="px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {isSubmitting ? "Saving…" : "Save Staff Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ASSIGN DEPARTMENT */}
      {assignDeptStaff && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">Assign Department</h3>
              <button
                onClick={() => setAssignDeptStaff(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-lg border border-border bg-muted/30 text-xs">
              <div>
                Staff Member: <strong>{assignDeptStaff.fullName}</strong> ({assignDeptStaff.staffId}
                )
              </div>
              <div>
                Current Department:{" "}
                <strong>{assignDeptStaff.departmentName || "None (Unassigned)"}</strong>
              </div>
            </div>

            <form onSubmit={handleAssignDeptSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Select Department *
                </label>
                {departments.length === 0 ? (
                  <p className="text-xs text-rose-600 p-2 border border-rose-200 rounded">
                    No departments created yet. Please create a department in Departments &amp;
                    Roles first.
                  </p>
                ) : (
                  <select
                    required
                    value={deptAssignmentForm.departmentCode}
                    onChange={(e) =>
                      setDeptAssignmentForm({
                        ...deptAssignmentForm,
                        departmentCode: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Select department…</option>
                    {departments.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Effective Date
                </label>
                <input
                  type="date"
                  value={deptAssignmentForm.effectiveDate}
                  onChange={(e) =>
                    setDeptAssignmentForm({
                      ...deptAssignmentForm,
                      effectiveDate: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAssignDeptStaff(null)}
                  className="px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !deptAssignmentForm.departmentCode}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {isSubmitting ? "Assigning…" : "Save Department Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ASSIGN ROLE TO STAFF */}
      {assignRoleStaff && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">Assign Staff Role</h3>
              <button
                onClick={() => setAssignRoleStaff(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-lg border border-border bg-muted/30 text-xs">
              <div>
                Staff: <strong>{assignRoleStaff.fullName}</strong> ({assignRoleStaff.staffId})
              </div>
              <div>
                Department:{" "}
                <strong>{assignRoleStaff.departmentName || assignRoleStaff.departmentCode}</strong>
              </div>
            </div>

            <form onSubmit={handleAssignRoleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Select Role for {assignRoleStaff.departmentCode}
                </label>
                {roles.filter((r) => r.departmentCode === assignRoleStaff.departmentCode).length ===
                0 ? (
                  <p className="text-xs text-amber-600 p-2 border border-amber-200 rounded">
                    No roles created for department {assignRoleStaff.departmentCode}. Please create
                    a role in Departments &amp; Roles → Staff Roles first.
                  </p>
                ) : (
                  <select
                    required
                    value={selectedRoleId}
                    onChange={(e) => setSelectedRoleId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Select a role…</option>
                    {roles
                      .filter((r) => r.departmentCode === assignRoleStaff.departmentCode)
                      .map((r) => (
                        <option key={r.roleId} value={r.roleId}>
                          {r.roleName} — Dashboard: {r.dashboardName || "None"}
                        </option>
                      ))}
                  </select>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAssignRoleStaff(null)}
                  className="px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !selectedRoleId}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {isSubmitting ? "Assigning…" : "Save Role Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: INVITATION CONFIRMATION SUMMARY */}
      {invitationSummary && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Send className="w-5 h-5 text-primary" />
                <span>Confirm Staff Invitation</span>
              </h3>
              <button
                onClick={() => setInvitationSummary(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground">
              Please verify the account configuration before dispatching the invitation email. The
              staff member will use this link to set their password.
            </p>

            <div className="p-3.5 rounded-lg border border-border bg-muted/30 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Staff Name:</span>
                <span className="font-semibold text-foreground">{invitationSummary.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Email Address:</span>
                <span className="font-semibold text-foreground font-mono">
                  {invitationSummary.email}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Department:</span>
                <span className="font-semibold text-foreground">
                  {invitationSummary.departmentName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Assigned Role:</span>
                <span className="font-semibold text-foreground">{invitationSummary.roleName}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <span className="text-muted-foreground">Assigned Dashboard:</span>
                <span className="font-semibold text-primary">
                  {invitationSummary.dashboardName}
                </span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setInvitationSummary(null)}
                className="px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmInvite}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Sending…
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    Send Invitation
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

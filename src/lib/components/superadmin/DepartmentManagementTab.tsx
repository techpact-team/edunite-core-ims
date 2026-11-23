import React, { useState, useEffect, useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Building2,
  Plus,
  Edit2,
  Archive,
  LayoutDashboard,
  ChevronDown,
  ChevronRight,
  Shield,
  Briefcase,
  Users,
  AlertCircle,
  CheckCircle2,
  X,
  Loader2,
  Sparkles,
  Trash2,
  UserPlus,
  UserMinus,
  Send,
} from "lucide-react";
import {
  getEmisDepartmentsFn,
  saveDepartmentFn,
  archiveDepartmentFn,
  deleteDepartmentFn,
  getOrgRolesFn,
  saveOrgRoleFn,
  assignRoleToStaffFn,
  enrollStaffInDepartmentFn,
  unenrollStaffFromDepartmentFn,
  deleteStaffFn,
  OPERATIONAL_DASHBOARDS,
  PERMITTED_APPS_LIST,
  ALLOWED_ACTIONS_LIST,
  type EmisDepartmentItem,
  type EmisOrgRoleItem,
} from "@/lib/superadmin-org.functions";
import type { SuperAdminStaffItem } from "@/lib/superadmin.functions";

interface DepartmentManagementTabProps {
  staffList: SuperAdminStaffItem[];
  onRefresh?: () => void;
  onSendInvitation?: (staffId: string, email: string) => Promise<any>;
}

export function DepartmentManagementTab({
  staffList,
  onRefresh,
  onSendInvitation,
}: DepartmentManagementTabProps) {
  const [subTab, setSubTab] = useState<"departments" | "roles">("departments");
  const [departments, setDepartments] = useState<EmisDepartmentItem[]>([]);
  const [roles, setRoles] = useState<EmisOrgRoleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedDept, setExpandedDept] = useState<string | null>(null);

  // Modal states
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [editingDept, setEditingDept] = useState<EmisDepartmentItem | null>(null);
  const [deptForm, setDeptForm] = useState({
    code: "",
    name: "",
    description: "",
    status: "active" as "active" | "inactive" | "archived",
  });

  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState<EmisOrgRoleItem | null>(null);
  const [roleForm, setRoleForm] = useState({
    roleName: "",
    description: "",
    departmentCode: "",
    permittedApps: [] as string[],
    allowedActions: ["view"] as string[],
    dashboardKey: "",
    status: "active" as "active" | "inactive" | "archived",
  });

  const [assignRoleTarget, setAssignRoleTarget] = useState<EmisOrgRoleItem | null>(null);
  const [selectedStaffForRole, setSelectedStaffForRole] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // New deletion & enrollment states
  const [deptToDelete, setDeptToDelete] = useState<EmisDepartmentItem | null>(null);
  const [unenrollStaffOnDeleteDept, setUnenrollStaffOnDeleteDept] = useState(false);
  const [enrollStaffTargetDept, setEnrollStaffTargetDept] = useState<EmisDepartmentItem | null>(
    null,
  );
  const [selectedStaffToEnroll, setSelectedStaffToEnroll] = useState("");
  const [staffToDelete, setStaffToDelete] = useState<SuperAdminStaffItem | null>(null);

  // Server functions
  const getDepartments = useServerFn(getEmisDepartmentsFn);
  const saveDepartment = useServerFn(saveDepartmentFn);
  const archiveDepartment = useServerFn(archiveDepartmentFn);
  const deleteDept = useServerFn(deleteDepartmentFn);
  const getRoles = useServerFn(getOrgRolesFn);
  const saveRole = useServerFn(saveOrgRoleFn);
  const assignRole = useServerFn(assignRoleToStaffFn);
  const enrollStaff = useServerFn(enrollStaffInDepartmentFn);
  const unenrollStaff = useServerFn(unenrollStaffFromDepartmentFn);
  const deleteStaff = useServerFn(deleteStaffFn);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [deptRes, roleRes] = await Promise.all([getDepartments(), getRoles({ data: {} })]);
      if (deptRes?.ok) {
        setDepartments(deptRes.departments);
        if (deptRes.departments.length > 0 && !expandedDept && deptRes.departments[0]) {
          setExpandedDept(deptRes.departments[0].code);
        }
      }
      if (roleRes?.ok) {
        setRoles(roleRes.roles);
      }
    } catch (err: any) {
      toast.error("Failed to load departments or roles.");
    } finally {
      setLoading(false);
    }
  }, [getDepartments, getRoles, expandedDept]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Department save
  const handleSaveDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptForm.name.trim() || !deptForm.code.trim()) {
      toast.error("Department name and code are required.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await saveDepartment({
        data: {
          code: deptForm.code.trim().toUpperCase(),
          name: deptForm.name.trim(),
          description: deptForm.description.trim(),
          status: deptForm.status,
          isNew: !editingDept,
        },
      });

      if (res.ok) {
        toast.success(
          editingDept
            ? `Department ${deptForm.name} updated.`
            : `Department ${deptForm.name} added successfully.`,
        );
        setShowDeptModal(false);
        setEditingDept(null);
        setDeptForm({ code: "", name: "", description: "", status: "active" });
        await loadData();
        onRefresh?.();
      } else {
        toast.error(res.error || "Failed to save department.");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred.");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Department Archive
  const handleArchiveDepartment = async (code: string) => {
    if (!confirm(`Are you sure you want to archive department ${code}?`)) return;

    setSubmitting(true);
    try {
      const res = await archiveDepartment({ data: { code } });
      if (res.ok) {
        toast.success(`Department ${code} archived.`);
        await loadData();
        onRefresh?.();
      } else {
        toast.error(res.error || "Cannot archive department.");
      }
    } catch (err: any) {
      toast.error(err.message || "Archive failed.");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Role save
  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleForm.roleName.trim() || !roleForm.departmentCode) {
      toast.error("Role name and department are required.");
      return;
    }

    setSubmitting(true);
    try {
      const selectedDash = OPERATIONAL_DASHBOARDS.find((d) => d.key === roleForm.dashboardKey);
      const res = await saveRole({
        data: {
          roleId: editingRole?.roleId,
          roleName: roleForm.roleName.trim(),
          description: roleForm.description.trim(),
          departmentCode: roleForm.departmentCode,
          permittedApps: roleForm.permittedApps,
          allowedActions: roleForm.allowedActions,
          dashboardKey: roleForm.dashboardKey || null,
          dashboardName: selectedDash?.name || null,
          status: roleForm.status,
        },
      });

      if (res.ok) {
        toast.success(res.message || "Staff role saved successfully.");
        setShowRoleModal(false);
        setEditingRole(null);
        setRoleForm({
          roleName: "",
          description: "",
          departmentCode: departments[0]?.code || "",
          permittedApps: [],
          allowedActions: ["view"],
          dashboardKey: "",
          status: "active",
        });
        await loadData();
        onRefresh?.();
      } else {
        toast.error(res.error || "Failed to save staff role.");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred.");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Assign Role to Staff
  const handleAssignRoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignRoleTarget || !selectedStaffForRole) {
      toast.error("Please select a staff member.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await assignRole({
        data: {
          staffId: selectedStaffForRole,
          roleId: assignRoleTarget.roleId,
        },
      });

      if (res.ok) {
        toast.success(res.message || "Role assigned successfully.");
        const assignedStaffId = selectedStaffForRole;
        setAssignRoleTarget(null);
        setSelectedStaffForRole("");
        await loadData();
        onRefresh?.();

        // Prompt invitation if staff is not active yet
        const targetStaff = staffList.find((s) => s.staffId === assignedStaffId);
        if (targetStaff && targetStaff.email && !targetStaff.authUserId && onSendInvitation) {
          toast.info(
            `Role assigned! Click "Send Invitation" on ${targetStaff.fullName}'s card to dispatch credentials.`,
          );
        }
      } else {
        toast.error(res.error || "Failed to assign role.");
      }
    } catch (err: any) {
      toast.error(err.message || "Assignment failed.");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Delete Department
  const handleDeleteDepartment = async () => {
    if (!deptToDelete) return;
    setSubmitting(true);
    try {
      const res = await deleteDept({
        data: {
          code: deptToDelete.code,
          unenrollStaff: unenrollStaffOnDeleteDept,
        },
      });

      if (res.ok) {
        toast.success(res.message || `Department ${deptToDelete.name} deleted.`);
        setDeptToDelete(null);
        setUnenrollStaffOnDeleteDept(false);
        await loadData();
        onRefresh?.();
      } else {
        toast.error(res.error || "Cannot delete department.");
      }
    } catch (err: any) {
      toast.error(err.message || "Delete failed.");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Enroll Staff into Department
  const handleEnrollStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollStaffTargetDept || !selectedStaffToEnroll) {
      toast.error("Please select a staff member.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await enrollStaff({
        data: {
          staffId: selectedStaffToEnroll,
          departmentCode: enrollStaffTargetDept.code,
        },
      });

      if (res.ok) {
        toast.success(res.message || "Staff enrolled in department successfully.");
        const enrolledStaffId = selectedStaffToEnroll;
        const targetDept = enrollStaffTargetDept;
        setEnrollStaffTargetDept(null);
        setSelectedStaffToEnroll("");
        await loadData();
        onRefresh?.();

        // Prompt to assign role in this department next
        const deptRoles = roles.filter((r) => r.departmentCode === targetDept.code);
        if (deptRoles.length > 0 && deptRoles[0]) {
          setAssignRoleTarget(deptRoles[0]);
          setSelectedStaffForRole(enrolledStaffId);
          toast.info(`Next step: Assign a role for this staff member in ${targetDept.name}.`);
        }
      } else {
        toast.error(res.error || "Failed to enroll staff member.");
      }
    } catch (err: any) {
      toast.error(err.message || "Enrollment failed.");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Unenroll Staff
  const handleUnenrollStaff = async (staffId: string) => {
    if (!confirm(`Are you sure you want to un-enroll staff ${staffId} from this department?`))
      return;
    setSubmitting(true);
    try {
      const res = await unenrollStaff({ data: { staffId } });
      if (res.ok) {
        toast.success(res.message || "Staff un-enrolled from department.");
        await loadData();
        onRefresh?.();
      } else {
        toast.error(res.error || "Failed to un-enroll staff.");
      }
    } catch (err: any) {
      toast.error(err.message || "Un-enrollment failed.");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Delete Staff
  const handleDeleteStaff = async () => {
    if (!staffToDelete) return;
    setSubmitting(true);
    try {
      const res = await deleteStaff({ data: { staffId: staffToDelete.staffId } });
      if (res.ok) {
        toast.success(res.message || "Staff member deleted.");
        setStaffToDelete(null);
        await loadData();
        onRefresh?.();
      } else {
        toast.error(res.error || "Failed to delete staff member.");
      }
    } catch (err: any) {
      toast.error(err.message || "Delete failed.");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Send Invitation
  const handleSendInvite = async (staffId: string, email?: string | null) => {
    if (!email) {
      toast.error("Staff member does not have an email address on file.");
      return;
    }
    if (!onSendInvitation) {
      toast.info("Please use the User Management tab to dispatch invitations.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await onSendInvitation(staffId, email);
      if (res?.success) {
        toast.success(`Invitation dispatched to ${email}.`);
        await loadData();
        onRefresh?.();
      } else {
        toast.error(res?.error || "Failed to dispatch invitation.");
      }
    } catch (err: any) {
      toast.error(err.message || "Invitation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Sub-tab Navigation */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-foreground text-lg flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              <span>Departments & Staff Roles</span>
            </h3>
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
              Super Admin Configured
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Create departments, define staff roles, and assign operational dashboards. Initialized
            and maintained explicitly by the Super Admin.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {subTab === "departments" ? (
            <button
              onClick={() => {
                setEditingDept(null);
                setDeptForm({ code: "", name: "", description: "", status: "active" });
                setShowDeptModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 shadow transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Department
            </button>
          ) : (
            <button
              onClick={() => {
                setEditingRole(null);
                setRoleForm({
                  roleName: "",
                  description: "",
                  departmentCode: departments[0]?.code || "",
                  permittedApps: ["workflows"],
                  allowedActions: ["view", "create"],
                  dashboardKey: "emis-workflows",
                  status: "active",
                });
                setShowRoleModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 shadow transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Role
            </button>
          )}
        </div>
      </div>

      {/* Sub-tab Switcher */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setSubTab("departments")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            subTab === "departments"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Departments ({departments.length})</span>
        </button>
        <button
          onClick={() => setSubTab("roles")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            subTab === "roles"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Staff Roles ({roles.length})</span>
        </button>
      </div>

      {/* SUB-TAB 1: DEPARTMENTS */}
      {subTab === "departments" && (
        <div className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Loading departments…
            </div>
          ) : departments.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-border rounded-xl space-y-3 bg-card">
              <Building2 className="w-10 h-10 text-muted-foreground mx-auto" />
              <div>
                <h4 className="font-semibold text-foreground text-base">No departments found</h4>
                <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                  EMIS has no default organizational seeding. Click &quot;Add Department&quot; to
                  establish your first department.
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingDept(null);
                  setDeptForm({ code: "", name: "", description: "", status: "active" });
                  setShowDeptModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 shadow transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add First Department
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {departments.map((dept) => {
                const deptStaff = staffList.filter((s) => s.departmentCode === dept.code);
                const activeCount = deptStaff.filter((s) => s.authUserId && s.isActive).length;
                const isExpanded = expandedDept === dept.code;

                return (
                  <div
                    key={dept.code}
                    className="rounded-xl border border-border bg-card overflow-hidden shadow-sm transition-all"
                  >
                    <div className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                      <div
                        onClick={() => setExpandedDept(isExpanded ? null : dept.code)}
                        className="flex-1 flex items-center gap-3 cursor-pointer"
                      >
                        <div className="p-2 rounded-lg bg-primary/10 text-primary border border-primary/20">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-foreground text-base">
                              {dept.name}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-mono font-bold">
                              {dept.code}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                                dept.status === "active"
                                  ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300"
                                  : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {dept.status}
                            </span>
                          </div>
                          {dept.description && (
                            <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                              {dept.description}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="hidden sm:flex items-center gap-3 text-xs">
                          <span className="text-muted-foreground">
                            Enrolled:{" "}
                            <strong className="text-foreground">{deptStaff.length}</strong>
                          </span>
                          <span className="text-muted-foreground">
                            Active Accounts:{" "}
                            <strong className="text-emerald-600 dark:text-emerald-400">
                              {activeCount}
                            </strong>
                          </span>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setEditingDept(dept);
                              setDeptForm({
                                code: dept.code,
                                name: dept.name,
                                description: dept.description,
                                status: dept.status,
                              });
                              setShowDeptModal(true);
                            }}
                            title="Edit Department"
                            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {dept.status !== "archived" && (
                            <button
                              onClick={() => handleArchiveDepartment(dept.code)}
                              title="Archive Department"
                              className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setDeptToDelete(dept);
                              setUnenrollStaffOnDeleteDept(false);
                            }}
                            title="Delete Department"
                            className="p-1.5 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setExpandedDept(isExpanded ? null : dept.code)}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-border/60 bg-muted/10 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Enrolled Staff Members ({deptStaff.length})
                          </div>
                          <button
                            onClick={() => {
                              setEnrollStaffTargetDept(dept);
                              setSelectedStaffToEnroll("");
                            }}
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground inline-flex items-center gap-1 shadow-xs transition-all active:scale-95"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Enroll Staff Member</span>
                          </button>
                        </div>

                        {deptStaff.length === 0 ? (
                          <div className="p-4 text-center text-xs text-muted-foreground border border-dashed border-border rounded-lg bg-card">
                            No staff enrolled in this department yet. Click &quot;Enroll Staff
                            Member&quot; above to assign staff to this department.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {deptStaff.map((staff) => {
                              return (
                                <div
                                  key={staff.staffId}
                                  className="p-3 rounded-lg border border-border/60 bg-card flex items-start justify-between gap-2"
                                >
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-mono text-xs font-bold text-primary">
                                        {staff.staffId}
                                      </span>
                                      <span className="font-semibold text-foreground text-sm">
                                        {staff.fullName}
                                      </span>
                                    </div>
                                    <div className="text-xs text-muted-foreground mt-0.5">
                                      {staff.position || "Staff Member"}
                                    </div>
                                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-1.5">
                                      <LayoutDashboard className="w-3 h-3 text-muted-foreground" />
                                      <span>Dashboard: </span>
                                      <span className="font-medium text-foreground">
                                        {staff.dashboardName || "None (Awaiting Role)"}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="text-right flex flex-col items-end gap-1.5">
                                    <span
                                      className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                                        staff.authUserId && staff.isActive
                                          ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300"
                                          : staff.authUserId && !staff.isActive
                                            ? "bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300"
                                            : "bg-muted text-muted-foreground"
                                      }`}
                                    >
                                      {staff.authUserId && staff.isActive
                                        ? "Active Account"
                                        : staff.authUserId && !staff.isActive
                                          ? "Suspended"
                                          : "Pending Setup"}
                                    </span>

                                    <div className="flex items-center gap-1 mt-1">
                                      {/* Assign / Change Role */}
                                      <button
                                        onClick={() => {
                                          const deptRoles = roles.filter(
                                            (r) => r.departmentCode === dept.code,
                                          );
                                          if (deptRoles.length > 0 && deptRoles[0]) {
                                            setAssignRoleTarget(deptRoles[0]);
                                            setSelectedStaffForRole(staff.staffId);
                                          } else {
                                            toast.error(
                                              `No roles created for ${dept.name}. Please create a role in Staff Roles sub-tab first.`,
                                            );
                                          }
                                        }}
                                        title={
                                          staff.dashboardKey
                                            ? "Change Role & Dashboard"
                                            : "Assign Role & Dashboard"
                                        }
                                        className="p-1 rounded border border-border text-foreground hover:bg-muted text-[11px]"
                                      >
                                        <Briefcase className="w-3.5 h-3.5 text-[#006384]" />
                                      </button>

                                      {/* Send invitation if pending setup */}
                                      {!staff.authUserId && staff.email && (
                                        <button
                                          onClick={() =>
                                            handleSendInvite(staff.staffId, staff.email)
                                          }
                                          disabled={submitting}
                                          title="Send Invitation Email"
                                          className="p-1 rounded bg-primary text-primary-foreground hover:bg-primary/90 text-[11px]"
                                        >
                                          <Send className="w-3.5 h-3.5" />
                                        </button>
                                      )}

                                      {/* Un-enroll from department */}
                                      <button
                                        onClick={() => handleUnenrollStaff(staff.staffId)}
                                        disabled={submitting}
                                        title="Un-enroll from this department"
                                        className="p-1 rounded border border-border text-muted-foreground hover:text-amber-600 hover:bg-amber-50 text-[11px]"
                                      >
                                        <UserMinus className="w-3.5 h-3.5" />
                                      </button>

                                      {/* Permanently delete staff */}
                                      <button
                                        onClick={() => setStaffToDelete(staff)}
                                        disabled={submitting}
                                        title="Permanently delete staff record"
                                        className="p-1 rounded border border-destructive/30 text-destructive hover:bg-destructive/10 text-[11px]"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: STAFF ROLES */}
      {subTab === "roles" && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-lg border border-primary/20 bg-primary/5 text-xs text-muted-foreground flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold text-foreground">
                Staff Roles &amp; Dashboard Design Rule
              </p>
              <p className="mt-0.5">
                Staff roles are distinguished from dashboard designs. Multiple roles may share the
                same working dashboard (e.g. Finance Processing or EMIS Workflows) while retaining
                specific permissions. Dashboard access is granted to staff through their assigned
                role.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Loading staff roles…
            </div>
          ) : roles.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-border rounded-xl space-y-3 bg-card">
              <Briefcase className="w-10 h-10 text-muted-foreground mx-auto" />
              <div>
                <h4 className="font-semibold text-foreground text-base">
                  No staff roles configured
                </h4>
                <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                  Create roles for your departments to configure permitted applications and assign
                  working operational dashboards.
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingRole(null);
                  setRoleForm({
                    roleName: "",
                    description: "",
                    departmentCode: departments[0]?.code || "",
                    permittedApps: ["workflows"],
                    allowedActions: ["view", "create"],
                    dashboardKey: "emis-workflows",
                    status: "active",
                  });
                  setShowRoleModal(true);
                }}
                disabled={departments.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 shadow transition-colors disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                Add First Staff Role
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {roles.map((role) => {
                const hasDashboard = Boolean(role.dashboardKey);
                return (
                  <div
                    key={role.roleId}
                    className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-foreground text-base">
                              {role.roleName}
                            </h4>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
                              {role.departmentCode}
                            </span>
                          </div>
                          {role.description && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                              {role.description}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => {
                            setEditingRole(role);
                            setRoleForm({
                              roleName: role.roleName,
                              description: role.description,
                              departmentCode: role.departmentCode,
                              permittedApps: role.permittedApps,
                              allowedActions: role.allowedActions,
                              dashboardKey: role.dashboardKey || "",
                              status: role.status,
                            });
                            setShowRoleModal(true);
                          }}
                          className="p-1 rounded-md text-muted-foreground hover:text-foreground"
                          title="Edit Role"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Dashboard Status */}
                      <div className="pt-1">
                        {hasDashboard ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs">
                            <LayoutDashboard className="w-3.5 h-3.5 text-emerald-600" />
                            <span>
                              Dashboard: <strong>{role.dashboardName}</strong>
                            </span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs">
                            <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                            <span>
                              This role needs a dashboard before staff can be invited to use it.
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Permitted Applications */}
                      <div className="space-y-1">
                        <span className="text-[11px] font-semibold text-muted-foreground uppercase">
                          Permitted Applications:
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {role.permittedApps.length === 0 ? (
                            <span className="text-xs text-muted-foreground italic">
                              None configured
                            </span>
                          ) : (
                            role.permittedApps.map((app) => (
                              <span
                                key={app}
                                className="px-2 py-0.5 rounded text-[10px] font-medium bg-muted text-foreground border border-border/60"
                              >
                                {app}
                              </span>
                            ))
                          )}
                        </div>
                      </div>

                      {/* Allowed Actions */}
                      <div className="space-y-1">
                        <span className="text-[11px] font-semibold text-muted-foreground uppercase">
                          Allowed Actions:
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {role.allowedActions.map((act) => (
                            <span
                              key={act}
                              className="px-2 py-0.5 rounded text-[10px] font-medium bg-primary/5 text-primary border border-primary/20"
                            >
                              {act}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Footer with Staff Assignment Button */}
                    <div className="pt-3 border-t border-border flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        Assigned Staff: <strong>{role.assignedStaffCount ?? 0}</strong>
                      </span>
                      <button
                        onClick={() => {
                          setAssignRoleTarget(role);
                          setSelectedStaffForRole("");
                        }}
                        className="px-3 py-1.5 rounded-lg border border-primary text-primary hover:bg-primary/10 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <Users className="w-3 h-3" />
                        Assign to Staff
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: ADD / EDIT DEPARTMENT */}
      {showDeptModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">
                {editingDept ? "Edit Department" : "Add Department"}
              </h3>
              <button
                onClick={() => setShowDeptModal(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDepartment} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Department Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Finance &amp; Accounts"
                  value={deptForm.name}
                  onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Department Code * (Unique, uppercase letters and underscores)
                </label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingDept)}
                  placeholder="e.g. FINANCE, ADMIN, FARM_STEW"
                  value={deptForm.code}
                  onChange={(e) =>
                    setDeptForm({
                      ...deptForm,
                      code: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""),
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background font-mono focus:ring-2 focus:ring-primary disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Brief description of department operational scope"
                  value={deptForm.description}
                  onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Status</label>
                <select
                  value={deptForm.status}
                  onChange={(e) => setDeptForm({ ...deptForm, status: e.target.value as any })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  {editingDept && <option value="archived">Archived</option>}
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDeptModal(false)}
                  className="px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {submitting ? "Saving…" : editingDept ? "Save Changes" : "Create Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD / EDIT ROLE */}
      {showRoleModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-card border border-border rounded-2xl shadow-xl max-w-lg w-full p-6 space-y-4 my-8">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">
                {editingRole ? "Edit Staff Role" : "Add Staff Role"}
              </h3>
              <button
                onClick={() => setShowRoleModal(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRole} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Role Name *
                </label>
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
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Description
                </label>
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
                                allowedActions: roleForm.allowedActions.filter(
                                  (id) => id !== act.id,
                                ),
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
                  onClick={() => setShowRoleModal(false)}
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
      )}

      {/* MODAL 3: ASSIGN ROLE TO ENROLLED STAFF */}
      {assignRoleTarget && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">Assign Role to Staff</h3>
              <button
                onClick={() => setAssignRoleTarget(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-lg border border-border bg-muted/30 text-xs space-y-1">
              <div>
                Role: <strong>{assignRoleTarget.roleName}</strong>
              </div>
              <div>
                Department: <strong>{assignRoleTarget.departmentCode}</strong>
              </div>
              <div>
                Configured Dashboard: <strong>{assignRoleTarget.dashboardName || "None"}</strong>
              </div>
            </div>

            <form onSubmit={handleAssignRoleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Select Staff Member Enrolled in {assignRoleTarget.departmentCode}
                </label>
                {staffList.filter((s) => s.departmentCode === assignRoleTarget.departmentCode)
                  .length === 0 ? (
                  <p className="text-xs text-amber-600 dark:text-amber-400 p-2 border border-amber-200 dark:border-amber-800 rounded bg-amber-50 dark:bg-amber-950/20">
                    No staff members are currently enrolled in {assignRoleTarget.departmentCode}.
                    Please enroll staff into this department first.
                  </p>
                ) : (
                  <select
                    required
                    value={selectedStaffForRole}
                    onChange={(e) => setSelectedStaffForRole(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Select staff member…</option>
                    {staffList
                      .filter((s) => s.departmentCode === assignRoleTarget.departmentCode)
                      .map((s) => (
                        <option key={s.staffId} value={s.staffId}>
                          {s.fullName} ({s.staffId}) - {s.position || "Staff"}
                        </option>
                      ))}
                  </select>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAssignRoleTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    submitting ||
                    !selectedStaffForRole ||
                    staffList.filter((s) => s.departmentCode === assignRoleTarget.departmentCode)
                      .length === 0
                  }
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {submitting ? "Assigning…" : "Confirm Role Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: DELETE DEPARTMENT CONFIRMATION */}
      {deptToDelete && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-destructive flex items-center gap-2">
                <Trash2 className="w-5 h-5" />
                <span>Delete Department</span>
              </h3>
              <button
                onClick={() => setDeptToDelete(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-lg border border-destructive/20 bg-destructive/5 text-xs text-foreground space-y-2">
              <p>
                Are you sure you want to permanently delete department{" "}
                <strong className="text-destructive font-semibold">{deptToDelete.name}</strong> (
                <span className="font-mono">{deptToDelete.code}</span>)?
              </p>
              {staffList.filter((s) => s.departmentCode === deptToDelete.code).length > 0 && (
                <div className="pt-2 border-t border-destructive/20 space-y-2">
                  <p className="font-semibold text-destructive">
                    Warning:{" "}
                    {staffList.filter((s) => s.departmentCode === deptToDelete.code).length} staff
                    member(s) are currently enrolled in this department.
                  </p>
                  <label className="flex items-center gap-2 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={unenrollStaffOnDeleteDept}
                      onChange={(e) => setUnenrollStaffOnDeleteDept(e.target.checked)}
                      className="rounded border-border text-primary focus:ring-primary"
                    />
                    <span>Un-enroll all staff and delete department anyway</span>
                  </label>
                </div>
              )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeptToDelete(null)}
                className="px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteDepartment}
                disabled={
                  submitting ||
                  (staffList.filter((s) => s.departmentCode === deptToDelete.code).length > 0 &&
                    !unenrollStaffOnDeleteDept)
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Deleting…
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    Permanently Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: ENROLL STAFF INTO DEPARTMENT */}
      {enrollStaffTargetDept && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-primary" />
                <span>Enroll Staff Member</span>
              </h3>
              <button
                onClick={() => setEnrollStaffTargetDept(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground">
              Select a staff member to enroll into{" "}
              <strong className="text-foreground">{enrollStaffTargetDept.name}</strong> (
              <span className="font-mono">{enrollStaffTargetDept.code}</span>). You will be prompted
              to configure their role next.
            </p>

            <form onSubmit={handleEnrollStaff} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Select Staff Member *
                </label>
                {staffList.filter((s) => s.departmentCode !== enrollStaffTargetDept.code).length ===
                0 ? (
                  <p className="text-xs text-amber-600 p-2 border border-amber-200 rounded">
                    No available staff members to enroll. Please add staff in the Staff Directory
                    first.
                  </p>
                ) : (
                  <select
                    required
                    value={selectedStaffToEnroll}
                    onChange={(e) => setSelectedStaffToEnroll(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Choose staff member to enroll…</option>
                    <optgroup label="Unassigned Staff (Awaiting Department)">
                      {staffList
                        .filter((s) => !s.departmentCode)
                        .map((s) => (
                          <option key={s.staffId} value={s.staffId}>
                            {s.fullName} ({s.staffId}) — {s.position || "Staff"}
                          </option>
                        ))}
                    </optgroup>
                    <optgroup label="Transfer from Another Department">
                      {staffList
                        .filter(
                          (s) =>
                            s.departmentCode && s.departmentCode !== enrollStaffTargetDept.code,
                        )
                        .map((s) => (
                          <option key={s.staffId} value={s.staffId}>
                            {s.fullName} ({s.staffId}) — currently{" "}
                            {s.departmentName || s.departmentCode}
                          </option>
                        ))}
                    </optgroup>
                  </select>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEnrollStaffTargetDept(null)}
                  className="px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !selectedStaffToEnroll}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Enrolling…
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      Enroll &amp; Next Step
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: DELETE STAFF CONFIRMATION */}
      {staffToDelete && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-destructive flex items-center gap-2">
                <Trash2 className="w-5 h-5" />
                <span>Delete Staff Member</span>
              </h3>
              <button
                onClick={() => setStaffToDelete(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-lg border border-destructive/20 bg-destructive/5 text-xs text-foreground space-y-2">
              <p>
                Are you sure you want to permanently delete{" "}
                <strong className="text-destructive font-semibold">{staffToDelete.fullName}</strong>{" "}
                (<span className="font-mono">{staffToDelete.staffId}</span>)?
              </p>
              <p className="text-muted-foreground text-[11px]">
                This will permanently remove their central directory record, department enrollments,
                assigned roles, and login credentials.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setStaffToDelete(null)}
                className="px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteStaff}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Deleting…
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    Permanently Delete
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

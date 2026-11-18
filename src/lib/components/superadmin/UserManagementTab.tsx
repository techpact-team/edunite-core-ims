import React, { useState, useMemo } from "react";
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
} from "lucide-react";
import type { SuperAdminStaffItem } from "@/lib/superadmin.functions";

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
  const [invitingStaffId, setInvitingStaffId] = useState<string | null>(null);
  const [inviteEmailInput, setInviteEmailInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const departments = useMemo(() => {
    const map = new Map<string, { code: string; name: string; count: number }>();
    for (const s of staffList) {
      const existing = map.get(s.departmentCode);
      if (existing) {
        existing.count++;
      } else {
        map.set(s.departmentCode, {
          code: s.departmentCode,
          name: s.departmentName,
          count: 1,
        });
      }
    }
    return Array.from(map.values());
  }, [staffList]);

  const filteredStaff = staffList.filter((s) => {
    const matchesSearch =
      s.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.staffId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.email && s.email.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDept = departmentFilter === "ALL" || s.departmentCode === departmentFilter;

    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && s.isActive && s.authUserId) ||
      (statusFilter === "SUSPENDED" && !s.isActive && s.authUserId) ||
      (statusFilter === "PENDING" && !s.authUserId);

    return matchesSearch && matchesDept && matchesStatus;
  });

  const handleInviteSubmit = async (staffId: string) => {
    if (!inviteEmailInput.trim()) return;
    setIsSubmitting(true);
    setActionMessage(null);
    try {
      const res = await onSendInvitation(staffId, inviteEmailInput.trim());
      if (res && res.success) {
        setActionMessage({
          type: "success",
          text: `Invitation successfully created for ${inviteEmailInput}`,
        });
        setInvitingStaffId(null);
        setInviteEmailInput("");
        onRefresh();
      } else {
        setActionMessage({
          type: "error",
          text: res?.error || "Failed to issue invitation",
        });
      }
    } catch (e: any) {
      setActionMessage({
        type: "error",
        text: e.message || "An unexpected error occurred",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (staffId: string, current: boolean) => {
    setIsSubmitting(true);
    setActionMessage(null);
    try {
      const res = await onToggleStatus(staffId, current);
      if (res?.success) {
        setActionMessage({
          type: "success",
          text: `Account status updated to ${!current ? "Active" : "Suspended"}`,
        });
        onRefresh();
      } else {
        setActionMessage({
          type: "error",
          text: res?.error || "Failed to update account status",
        });
      }
    } catch (e: any) {
      setActionMessage({
        type: "error",
        text: e.message || "An unexpected error occurred",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTriggerReset = async (email: string) => {
    if (!email) return;
    setIsSubmitting(true);
    setActionMessage(null);
    try {
      const res = await onResetPassword(email);
      if (res?.success) {
        setActionMessage({
          type: "success",
          text: `Password reset email dispatched to ${email}`,
        });
      } else {
        setActionMessage({
          type: "error",
          text: res?.error || "Failed to send reset email",
        });
      }
    } catch (e: any) {
      setActionMessage({
        type: "error",
        text: e.message || "An error occurred",
      });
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
            <Users className="w-4 h-4 text-emerald-500" />
            Staff Directory & User Management
          </h3>
          <p className="text-sm text-muted-foreground mt-0.5">
            The official 33-staff register across 8 departments. Staff records are separate from
            authentication accounts — accounts bind to a permanent Staff ID.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
            {staffList.length} Staff Records
          </span>
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
            {departments.length} Departments
          </span>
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

      {/* Department summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {departments.map((d) => (
          <button
            key={d.code}
            onClick={() => setDepartmentFilter(departmentFilter === d.code ? "ALL" : d.code)}
            className={`p-2.5 rounded-lg border text-left transition-all ${
              departmentFilter === d.code
                ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200"
                : "border-border bg-card text-muted-foreground hover:border-emerald-400 hover:text-foreground"
            }`}
          >
            <div className="text-[11px] font-bold uppercase truncate">{d.code}</div>
            <div className="text-lg font-bold text-foreground mt-0.5">{d.count}</div>
            <div className="text-[10px] text-muted-foreground truncate">{d.name}</div>
          </button>
        ))}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-xl border border-border bg-card">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by Staff ID (e.g. D01), name, position, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
            className="text-xs rounded-lg border border-border bg-background px-2.5 py-2 font-medium focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Departments ({departments.length})</option>
            {departments.map((d) => (
              <option key={d.code} value={d.code}>
                {d.name} ({d.count})
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs rounded-lg border border-border bg-background px-2.5 py-2 font-medium focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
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

      {/* Staff User Management Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <th className="py-3 px-4">Staff ID</th>
                <th className="py-3 px-4">Full Name & Position</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Assigned Dashboard</th>
                <th className="py-3 px-4">Verified Email</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4">2FA</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-muted-foreground text-sm">
                    No staff records match the current filter or search criteria.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((s) => (
                  <tr key={s.staffId} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400">
                      {s.staffId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-foreground">{s.fullName}</div>
                      <div className="text-xs text-muted-foreground">{s.position}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-muted text-foreground border border-border/60">
                        <Building2 className="w-3 h-3 text-muted-foreground" />
                        {s.departmentName}
                      </span>
                      {s.region && (
                        <span className="ml-1.5 text-xs text-muted-foreground">({s.region})</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-muted-foreground">
                      {s.dashboardName}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono">
                      {s.email ? (
                        <span className="text-foreground">{s.email}</span>
                      ) : (
                        <span className="text-muted-foreground italic">Pending setup</span>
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
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                          <Clock className="w-3 h-3" /> Not Bound
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {s.twoFactorEnrolled ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                          <Shield className="w-3.5 h-3.5" /> Enrolled
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Not Enrolled</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Invite / Bind Action */}
                        {!s.authUserId ? (
                          invitingStaffId === s.staffId ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="email"
                                placeholder="staff@edunite2serve.org"
                                value={inviteEmailInput}
                                onChange={(e) => setInviteEmailInput(e.target.value)}
                                className="text-xs px-2 py-1 rounded border border-border bg-background w-44"
                              />
                              <button
                                onClick={() => handleInviteSubmit(s.staffId)}
                                disabled={isSubmitting}
                                className="px-2 py-1 bg-emerald-600 text-white rounded text-xs font-medium hover:bg-emerald-700 disabled:opacity-50"
                              >
                                Send
                              </button>
                              <button
                                onClick={() => {
                                  setInvitingStaffId(null);
                                  setInviteEmailInput("");
                                }}
                                className="px-1.5 py-1 text-xs text-muted-foreground hover:text-foreground"
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setInvitingStaffId(s.staffId);
                                setInviteEmailInput(s.email || "");
                              }}
                              className="px-2.5 py-1 text-xs rounded border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 font-medium inline-flex items-center gap-1"
                            >
                              <Send className="w-3 h-3" /> Invite
                            </button>
                          )
                        ) : (
                          <>
                            {/* Suspend / Activate toggle */}
                            <button
                              onClick={() => handleToggleActive(s.staffId, s.isActive)}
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
                                onClick={() => handleTriggerReset(s.email!)}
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Identity policy note */}
      <div className="p-4 rounded-xl border border-border/80 bg-muted/20 text-xs text-muted-foreground space-y-1">
        <p className="font-semibold text-foreground">Staff Identity Policy:</p>
        <p>
          Staff records D01–D33 are immutable references stored in <code>emis_staff</code>. Account
          creation binds an authentication account to a permanent Staff ID via{" "}
          <code>emis_staff_auth_bindings</code>. Permissions and dashboard assignments are linked to
          this permanent ID, so historical work, financial requests, and approvals remain intact
          regardless of position changes.
        </p>
      </div>
    </div>
  );
}

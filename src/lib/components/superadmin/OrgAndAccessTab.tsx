import React, { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ShieldCheck,
  ShieldAlert,
  Shield,
  UserPlus,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Users,
  Building2,
} from "lucide-react";
import type { SuperAdminStaffItem } from "@/lib/superadmin.functions";
import { grantSuperAdminAccessFn, revokeSuperAdminAccessFn } from "@/lib/superadmin.functions";

interface OrgAndAccessTabProps {
  staffList: SuperAdminStaffItem[];
  accessGrants: any[];
  onRefresh?: () => void;
  currentAuthEmail?: string;
}

export function OrgAndAccessTab({
  staffList,
  accessGrants,
  onRefresh,
  currentAuthEmail,
}: OrgAndAccessTabProps) {
  const [selectedStaffId, setSelectedStaffId] = useState<string>(staffList[0]?.staffId ?? "");

  // Modal state for adding a fellow Super Admin
  const [showAddAdminModal, setShowAddAdminModal] = useState(false);
  const [adminModalMode, setAdminModalMode] = useState<"invite" | "promote">("invite");
  const [inviteForm, setInviteForm] = useState({
    fullName: "",
    email: "",
  });
  const [selectedStaffToPromote, setSelectedStaffToPromote] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Revocation confirmation state
  const [confirmRevokeTarget, setConfirmRevokeTarget] = useState<SuperAdminStaffItem | null>(null);

  const grantAdminFn = useServerFn(grantSuperAdminAccessFn);
  const revokeAdminFn = useServerFn(revokeSuperAdminAccessFn);

  const selectedStaff = staffList.find((s) => s.staffId === selectedStaffId) ?? staffList[0];
  const staffGrants = accessGrants.filter((g) => g.staff_id === selectedStaff?.staffId);

  const selfGrants = staffGrants.filter((g) => g.scope_type === "self");
  const deptGrants = staffGrants.filter((g) => g.scope_type === "department");
  const regionGrants = staffGrants.filter((g) => g.scope_type === "region");
  const orgGrants = staffGrants.filter((g) => g.scope_type === "organization");
  const categoryGrants = staffGrants.filter((g) => g.scope_type === "category");

  const isSuperAdminGrant = staffGrants.some((g) => g.permission === "system.super_admin.access");

  // Check if selected staff is the currently logged in user
  const isCurrentUser = Boolean(
    currentAuthEmail &&
    selectedStaff?.email &&
    selectedStaff.email.toLowerCase() === currentAuthEmail.toLowerCase(),
  );

  // Handle granting Super Admin access
  const handleGrantSuperAdmin = async (targetId?: string) => {
    setIsSubmitting(true);
    try {
      if (adminModalMode === "invite") {
        if (!inviteForm.fullName.trim() || !inviteForm.email.trim()) {
          toast.error("Please provide both full name and email address.");
          setIsSubmitting(false);
          return;
        }

        const res = await grantAdminFn({
          data: {
            fullName: inviteForm.fullName.trim(),
            email: inviteForm.email.trim(),
          },
        });

        if (res.ok) {
          toast.success(
            res.invitationSent
              ? `Super Admin created and invitation dispatched to ${inviteForm.email}.`
              : "Super Admin privileges granted successfully.",
          );
          setShowAddAdminModal(false);
          setInviteForm({ fullName: "", email: "" });
          onRefresh?.();
        } else {
          toast.error(res.error || "Failed to grant Super Admin access.");
        }
      } else {
        const idToPromote = targetId || selectedStaffToPromote;
        if (!idToPromote) {
          toast.error("Please select a staff member to promote.");
          setIsSubmitting(false);
          return;
        }

        const res = await grantAdminFn({
          data: {
            targetStaffId: idToPromote,
          },
        });

        if (res.ok) {
          toast.success("Super Admin privileges successfully assigned.");
          setShowAddAdminModal(false);
          setSelectedStaffToPromote("");
          onRefresh?.();
        } else {
          toast.error(res.error || "Failed to grant Super Admin access.");
        }
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle revoking Super Admin access
  const handleRevokeSuperAdmin = async () => {
    if (!confirmRevokeTarget) return;
    setIsSubmitting(true);
    try {
      const res = await revokeAdminFn({
        data: {
          targetStaffId: confirmRevokeTarget.staffId,
        },
      });

      if (res.ok) {
        toast.success(`Super Admin access revoked from ${confirmRevokeTarget.fullName}.`);
        setConfirmRevokeTarget(null);
        onRefresh?.();
      } else {
        toast.error(res.error || "Failed to revoke Super Admin access.");
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-foreground text-base flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              Organisation &amp; Access Control (RBAC)
            </h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              Role-based access grants and administrator privilege control.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => {
                setAdminModalMode("invite");
                setShowAddAdminModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 shadow transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              Add Super Admin
            </button>
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-muted text-foreground border border-border/60">
              {accessGrants.length} Grants
            </span>
          </div>
        </div>
      </div>

      {/* Staff Grant Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Staff Selector */}
        <div className="lg:col-span-1 p-4 rounded-xl border border-border bg-card shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-sm text-foreground">Select Staff Member</h4>
            <span className="text-xs text-muted-foreground">{staffList.length} staff</span>
          </div>

          {staffList.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No staff members registered.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
              {staffList.map((s) => {
                const active = s.staffId === selectedStaff?.staffId;
                const hasSuperAdmin = accessGrants.some(
                  (g) => g.staff_id === s.staffId && g.permission === "system.super_admin.access",
                );
                const isSelf =
                  currentAuthEmail &&
                  s.email &&
                  s.email.toLowerCase() === currentAuthEmail.toLowerCase();

                return (
                  <button
                    key={s.staffId}
                    onClick={() => setSelectedStaffId(s.staffId)}
                    className={`w-full p-2.5 rounded-lg border text-left transition-all ${
                      active
                        ? "border-primary bg-primary/5 shadow-xs"
                        : "border-border/60 hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-primary">
                          {s.staffId}
                        </span>
                        {isSelf && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-muted text-muted-foreground">
                            You
                          </span>
                        )}
                      </div>
                      {hasSuperAdmin && (
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                          Super Admin
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-foreground mt-0.5 truncate">
                      {s.fullName}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {s.position} • {s.departmentName || s.departmentCode || "Global"}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Granted Permissions Inspector */}
        <div className="lg:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm space-y-5">
          {!selectedStaff ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Select a staff member on the left to inspect their permissions.
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-border gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-primary">
                      {selectedStaff.staffId}
                    </span>
                    <h4 className="font-bold text-foreground text-base">
                      {selectedStaff.fullName}
                    </h4>
                    {isSuperAdminGrant && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                        <Shield className="w-3 h-3" />
                        Super Admin
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {selectedStaff.position} •{" "}
                    {selectedStaff.departmentName ||
                      selectedStaff.departmentCode ||
                      "Global Technical Administration"}
                  </p>
                </div>

                {/* Super Admin Privileges Action */}
                <div className="flex items-center gap-2">
                  {isSuperAdminGrant ? (
                    isCurrentUser ? (
                      <span className="text-[11px] font-medium text-muted-foreground bg-muted px-2.5 py-1 rounded-md">
                        Active Session (Protected)
                      </span>
                    ) : (
                      <button
                        onClick={() => setConfirmRevokeTarget(selectedStaff)}
                        className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 transition-colors font-medium"
                      >
                        Revoke Super Admin
                      </button>
                    )
                  ) : (
                    <button
                      onClick={() => handleGrantSuperAdmin(selectedStaff.staffId)}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors font-medium shadow-xs"
                    >
                      <Shield className="w-3 h-3" />
                      Grant Super Admin Access
                    </button>
                  )}
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                    {staffGrants.length} Grants
                  </span>
                </div>
              </div>

              {/* Granular Scope Sections */}
              <div className="space-y-4">
                {/* Self Scoped Grants */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    <span>Self-Scoped Permissions ({selfGrants.length})</span>
                    <span className="text-[10px] text-muted-foreground lowercase">
                      scope: own records
                    </span>
                  </div>
                  {selfGrants.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic">None</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selfGrants.map((g, i) => (
                        <div
                          key={i}
                          className="p-2 rounded-lg border border-border/70 bg-muted/20 text-xs flex items-center justify-between font-mono"
                        >
                          <span className="text-foreground">{g.permission}</span>
                          <span className="text-[10px] text-muted-foreground">self</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Department Scoped Grants */}
                {deptGrants.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-border/60">
                    <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      <span>Department-Scoped Permissions ({deptGrants.length})</span>
                      <span className="text-[10px] text-muted-foreground lowercase">
                        scope: {selectedStaff.departmentCode}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {deptGrants.map((g, i) => (
                        <div
                          key={i}
                          className="p-2 rounded-lg border border-border/70 bg-muted/20 text-xs flex items-center justify-between font-mono"
                        >
                          <span className="text-foreground">{g.permission}</span>
                          <span className="text-[10px] font-semibold text-primary">
                            {g.scope_id || selectedStaff.departmentCode}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Region Scoped Grants */}
                {regionGrants.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-border/60">
                    <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      <span>Region-Scoped Permissions ({regionGrants.length})</span>
                      <span className="text-[10px] text-muted-foreground lowercase">
                        scope: regional operations
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {regionGrants.map((g, i) => (
                        <div
                          key={i}
                          className="p-2 rounded-lg border border-border/70 bg-muted/20 text-xs flex items-center justify-between font-mono"
                        >
                          <span className="text-foreground">{g.permission}</span>
                          <span className="text-[10px] font-semibold text-brand-sky">
                            {g.scope_id}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Organization Scoped Grants */}
                {orgGrants.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-border/60">
                    <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      <span>Organization-Wide Permissions ({orgGrants.length})</span>
                      <span className="text-[10px] text-muted-foreground lowercase">
                        scope: cross-departmental
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {orgGrants.map((g, i) => (
                        <div
                          key={i}
                          className="p-2 rounded-lg border border-primary/20 bg-primary/5 text-xs flex items-center justify-between font-mono"
                        >
                          <span className="text-foreground">{g.permission}</span>
                          <span className="text-[10px] font-semibold text-primary">
                            organization
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Category Grants */}
                {categoryGrants.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-border/60">
                    <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      <span>Category-Scoped Permissions ({categoryGrants.length})</span>
                      <span className="text-[10px] text-muted-foreground lowercase">
                        scope: work category
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {categoryGrants.map((g, i) => (
                        <div
                          key={i}
                          className="p-2 rounded-lg border border-border/70 bg-muted/20 text-xs flex items-center justify-between font-mono"
                        >
                          <span className="text-foreground">{g.permission}</span>
                          <span className="text-[10px] font-semibold text-brand-gold">
                            {g.scope_id}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Add Fellow Super Admin Modal */}
      {showAddAdminModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                <h4 className="font-semibold text-foreground text-sm">Add Super Admin</h4>
              </div>
              <button
                onClick={() => setShowAddAdminModal(false)}
                className="p-1 rounded-md text-muted-foreground hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Tab Selector: Invite new vs Promote existing */}
              <div className="flex border-b border-border text-xs">
                <button
                  type="button"
                  onClick={() => setAdminModalMode("invite")}
                  className={`flex-1 py-2 font-semibold border-b-2 transition-colors ${
                    adminModalMode === "invite"
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Invite New Super Admin
                </button>
                <button
                  type="button"
                  onClick={() => setAdminModalMode("promote")}
                  className={`flex-1 py-2 font-semibold border-b-2 transition-colors ${
                    adminModalMode === "promote"
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Promote Enrolled Staff
                </button>
              </div>

              {adminModalMode === "invite" ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Jane Doe"
                      value={inviteForm.fullName}
                      onChange={(e) => setInviteForm((f) => ({ ...f, fullName: e.target.value }))}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      Official Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="e.g. admin@edunite2serve.org"
                      value={inviteForm.email}
                      onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Will create a Super Admin staff profile, grant{" "}
                    <code>system.super_admin.access</code>, and send an invitation link so they can
                    set their password and log in.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      Select Staff Member
                    </label>
                    <select
                      value={selectedStaffToPromote}
                      onChange={(e) => setSelectedStaffToPromote(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-background focus:ring-2 focus:ring-primary"
                    >
                      <option value="">-- Choose a staff member --</option>
                      {staffList
                        .filter(
                          (s) =>
                            !accessGrants.some(
                              (g) =>
                                g.staff_id === s.staffId &&
                                g.permission === "system.super_admin.access",
                            ),
                        )
                        .map((s) => (
                          <option key={s.staffId} value={s.staffId}>
                            {s.staffId} — {s.fullName} ({s.position})
                          </option>
                        ))}
                    </select>
                  </div>

                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Promoting an enrolled staff member grants them full technical administrator
                    privileges across EMIS.
                  </p>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-border bg-muted/20 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddAdminModal(false)}
                disabled={isSubmitting}
                className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleGrantSuperAdmin()}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Processing…
                  </>
                ) : adminModalMode === "invite" ? (
                  "Send Super Admin Invitation"
                ) : (
                  "Grant Super Admin Access"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revoke Confirmation Modal */}
      {confirmRevokeTarget && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-card border border-border rounded-2xl shadow-xl overflow-hidden">
            <div className="p-4 border-b border-border flex items-center gap-2 text-destructive">
              <ShieldAlert className="w-5 h-5" />
              <h4 className="font-semibold text-sm">Revoke Super Admin Access</h4>
            </div>
            <div className="p-4 space-y-2 text-xs">
              <p className="text-foreground">
                Are you sure you want to revoke Super Admin privileges from{" "}
                <strong>{confirmRevokeTarget.fullName}</strong> ({confirmRevokeTarget.staffId})?
              </p>
              <p className="text-muted-foreground">
                They will immediately lose technical administration access across EMIS.
              </p>
            </div>
            <div className="p-4 border-t border-border bg-muted/20 flex items-center justify-end gap-2">
              <button
                onClick={() => setConfirmRevokeTarget(null)}
                disabled={isSubmitting}
                className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={handleRevokeSuperAdmin}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-destructive text-destructive-foreground text-xs font-semibold hover:bg-destructive/90 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Revoking…
                  </>
                ) : (
                  "Confirm Revocation"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

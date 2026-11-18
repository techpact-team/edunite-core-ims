import React, { useState } from "react";
import { ShieldCheck, ShieldAlert, Info } from "lucide-react";
import type { SuperAdminStaffItem } from "@/lib/superadmin.functions";

interface OrgAndAccessTabProps {
  staffList: SuperAdminStaffItem[];
  accessGrants: any[];
}

export function OrgAndAccessTab({ staffList, accessGrants }: OrgAndAccessTabProps) {
  const [selectedStaffId, setSelectedStaffId] = useState<string>(staffList[0]?.staffId ?? "D01");

  const selectedStaff = staffList.find((s) => s.staffId === selectedStaffId) ?? staffList[0];
  const staffGrants = accessGrants.filter((g) => g.staff_id === selectedStaffId);

  const selfGrants = staffGrants.filter((g) => g.scope_type === "self");
  const deptGrants = staffGrants.filter((g) => g.scope_type === "department");
  const regionGrants = staffGrants.filter((g) => g.scope_type === "region");
  const orgGrants = staffGrants.filter((g) => g.scope_type === "organization");
  const categoryGrants = staffGrants.filter((g) => g.scope_type === "category");

  const isSuperAdminGrant = staffGrants.some((g) => g.permission === "system.super_admin.access");

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-foreground text-base flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" />
              Organisation & Access Control (RBAC)
            </h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              Fine-grained access grants, role scopes, and default-deny security enforcement.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-full font-semibold bg-primary/10 text-primary">
              Default-Deny Enforced
            </span>
            <span className="px-2.5 py-1 rounded-full font-semibold bg-muted text-foreground">
              {accessGrants.length} Total Grants
            </span>
          </div>
        </div>
      </div>

      {/* Separation of duties callout */}
      <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-2">
        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
          <Info className="w-4 h-4 flex-shrink-0 text-primary" />
          <span>Strict Separation of Duties & Anti-Self-Approval</span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          In EMIS, Super Admin provides system-wide technical administration access. It does{" "}
          <strong>not</strong> grant business approval authority for financial requests, procurement
          orders, or confidential HR documents. Financial and workflow approval must be executed by
          designated role authorities via the authority matrix.
        </p>
      </div>

      {/* Staff Grant Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Staff Selector */}
        <div className="lg:col-span-1 p-4 rounded-xl border border-border bg-card shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-sm text-foreground">Select Staff Member</h4>
            <span className="text-xs text-muted-foreground">{staffList.length} staff</span>
          </div>

          <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
            {staffList.map((s) => {
              const active = s.staffId === selectedStaffId;
              const hasSuperAdmin = accessGrants.some(
                (g) => g.staff_id === s.staffId && g.permission === "system.super_admin.access",
              );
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
                    <span className="font-mono text-xs font-bold text-primary">{s.staffId}</span>
                    {hasSuperAdmin && (
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-primary/10 text-primary">
                        Super Admin
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-foreground mt-0.5 truncate">
                    {s.fullName}
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {s.position} • {s.departmentCode}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Granted Permissions Inspector */}
        <div className="lg:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm space-y-5">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-border gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-primary">
                  {selectedStaff?.staffId}
                </span>
                <h4 className="font-bold text-foreground text-base">{selectedStaff?.fullName}</h4>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {selectedStaff?.position} • {selectedStaff?.departmentName}
              </p>
            </div>

            <div className="text-right">
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                {staffGrants.length} Active Grants
              </span>
            </div>
          </div>

          {/* Super Admin status notice */}
          {isSuperAdminGrant && (
            <div className="p-3 rounded-lg border border-primary/30 bg-primary/5 text-xs text-foreground flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0 text-primary" />
              <span>
                <strong>Super Admin Technical Access:</strong> Holds{" "}
                <code>system.super_admin.access</code>. Can administer users, departments, and
                system configuration.
              </span>
            </div>
          )}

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
            </div>

            {/* Department Scoped Grants */}
            {deptGrants.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-border/60">
                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <span>Department-Scoped Permissions ({deptGrants.length})</span>
                  <span className="text-[10px] text-muted-foreground lowercase">
                    scope: {selectedStaff?.departmentCode}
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
                        {g.scope_id || selectedStaff?.departmentCode}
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
                      <span className="text-[10px] font-semibold text-brand-sky">{g.scope_id}</span>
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
                      <span className="text-[10px] font-semibold text-primary">organization</span>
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
        </div>
      </div>
    </div>
  );
}

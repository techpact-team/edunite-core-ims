import React from "react";
import { Shield, AlertTriangle, Users } from "lucide-react";
import type { SuperAdminStaffItem } from "@/lib/superadmin.functions";

interface RolesTabProps {
  staffList: SuperAdminStaffItem[];
}

export function RolesTab({ staffList }: RolesTabProps) {
  const permissionMatrix = [
    {
      category: "Work & Tasks",
      permissions: [
        {
          key: "work.read",
          desc: "View work items within assigned scope (self, department, or region)",
        },
        {
          key: "work.create",
          desc: "Create new work items in own department or assigned category",
        },
        { key: "work.update", desc: "Update progress and notes on assigned work" },
        {
          key: "work.assign",
          desc: "Assign work items to team members (leads and coordinators only)",
        },
        {
          key: "work.review",
          desc: "Review completed work items independently (separation of duties enforced)",
        },
      ],
    },
    {
      category: "Finance & Requests",
      permissions: [
        {
          key: "finance.request.submit",
          desc: "Submit operational financial requests (all staff)",
        },
        {
          key: "financial.process",
          desc: "Check completeness and prepare payment documents (Finance Admin)",
        },
        {
          key: "financial.review",
          desc: "Conduct independent financial review (Finance Management)",
        },
        {
          key: "financial.approve",
          desc: "Formal financial approval per configured authority matrix",
        },
        { key: "financial.payment.record", desc: "Record externally confirmed payment evidence" },
      ],
    },
    {
      category: "Learner & VLC",
      permissions: [
        { key: "recruitment.create", desc: "Capture learner applications (Enrollment Assistants)" },
        {
          key: "enrollment.decide",
          desc: "Record formal admission decision (configured VLC authority)",
        },
        { key: "engagement.create", desc: "Create learner case follow-up records" },
        {
          key: "technical.referral.create",
          desc: "Submit technical referrals to VLC technical queue",
        },
      ],
    },
    {
      category: "Programme & MEAL",
      permissions: [
        { key: "programme.create", desc: "Submit regional or national field activities" },
        { key: "meal.check", desc: "Perform data quality validation and raise queries" },
        {
          key: "meal.review",
          desc: "Approve validated programme data for organizational reporting",
        },
      ],
    },
    {
      category: "System Administration",
      permissions: [
        {
          key: "system.super_admin.access",
          desc: "Manage staff accounts, invitations, bindings, and audit logs",
        },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {/* RBAC Header */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary border border-primary/20">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground text-lg">
              Role-Based Access Control (RBAC) Architecture
            </h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              Permissions are decoupled from personal names and job titles. Grants are scoped to{" "}
              <code>self</code>, <code>department</code>, <code>region</code>, or{" "}
              <code>organization</code>.
            </p>
          </div>
        </div>

        <div className="mt-4 p-3 rounded-lg bg-brand-gold/10 border border-brand-gold/20 text-xs text-foreground flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-brand-gold" />
          <span>
            <strong>Separation of Duties Principle:</strong> Super Admin technical access does not
            automatically grant authority to approve payments, inspect restricted medical files, or
            self-approve transactions.
          </span>
        </div>
      </div>

      {/* Permissions Matrix */}
      <div className="space-y-4">
        <h4 className="font-semibold text-foreground text-base">
          Configured Permission Categories
        </h4>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {permissionMatrix.map((group) => (
            <div
              key={group.category}
              className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-3"
            >
              <div className="font-semibold text-sm text-foreground flex items-center justify-between">
                <span>{group.category}</span>
                <span className="text-xs text-muted-foreground">
                  {group.permissions.length} actions
                </span>
              </div>

              <div className="space-y-2">
                {group.permissions.map((p) => (
                  <div
                    key={p.key}
                    className="p-2.5 rounded-lg border border-border/60 bg-muted/20 text-xs space-y-1"
                  >
                    <div className="flex items-center gap-2">
                      <code className="font-mono text-primary font-bold bg-muted px-1.5 py-0.5 rounded">
                        {p.key}
                      </code>
                    </div>
                    <p className="text-muted-foreground text-[11px]">{p.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Role Assignments Summary */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-3">
        <h4 className="font-semibold text-foreground text-base flex items-center gap-2">
          <Users className="w-4 h-4 text-primary" />
          <span>Active Role Assignments by Staff Member</span>
        </h4>
        <p className="text-xs text-muted-foreground">
          Each staff member holds a dedicated dashboard role and explicit scope.
        </p>

        <div className="divide-y divide-border/60 max-h-80 overflow-y-auto">
          {staffList.map((s) => (
            <div key={s.staffId} className="py-2.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-foreground">{s.staffId}</span>
                <span className="font-medium text-foreground">{s.fullName}</span>
                <span className="text-muted-foreground">({s.position})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-muted text-foreground font-mono text-[11px]">
                  {s.dashboardName}
                </span>
                <span className="text-[11px] text-muted-foreground">Dept: {s.departmentCode}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

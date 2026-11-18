import React from "react";
import {
  Users,
  UserCheck,
  UserX,
  Mail,
  Smartphone,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Building2,
  ChevronRight,
  Activity,
  ScrollText as ScrollTextIcon,
} from "lucide-react";
import type { SuperAdminOverviewStats } from "@/lib/superadmin.functions";

interface OverviewTabProps {
  stats: SuperAdminOverviewStats | null;
  onSelectTab: (tab: any) => void;
}

export function OverviewTab({ stats, onSelectTab }: OverviewTabProps) {
  return (
    <div className="space-y-6">
      {/* Key KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Total Roster Staff</span>
            <Users className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">
              {stats?.totalRosterStaff ?? 33}
            </span>
            <span className="text-xs text-muted-foreground">immutable records</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">D01 to D33 across 8 departments</p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Active Accounts</span>
            <UserCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">{stats?.activeAccounts ?? 0}</span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              bound & active
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Linked via emis_staff_auth_bindings</p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Suspended Accounts</span>
            <UserX className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">
              {stats?.suspendedAccounts ?? 0}
            </span>
            <span className="text-xs text-muted-foreground">disabled bindings</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Access revoked, awaiting action</p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Pending Invitations</span>
            <Mail className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">
              {stats?.pendingInvitations ?? 0}
            </span>
            <span className="text-xs text-muted-foreground">awaiting activation</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Account setup not yet completed</p>
        </div>
      </div>

      {/* 2FA + Audit summary row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">2FA Enrollment</span>
            <Smartphone className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">
              {stats?.twoFactorEnrolledCount ?? 0}
            </span>
            <span className="text-xs text-muted-foreground">enrolled factors</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            TOTP Authenticator app enforced (AAL2)
          </p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Security Audit Events</span>
            <Shield className="w-4 h-4 text-purple-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">
              {stats?.totalAuditEvents ?? 0}
            </span>
            <span className="text-xs text-muted-foreground">logged actions</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Immutable security audit trail</p>
        </div>
      </div>

      {/* Quick navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {[
          { id: "users", label: "User Management", icon: Users },
          { id: "invitations", label: "Invitations", icon: Mail },
          { id: "rbac", label: "Roles & Permissions", icon: ShieldCheck },
          { id: "departments", label: "Departments", icon: Building2 },
          { id: "workflows", label: "Workflow Management", icon: Activity },
          { id: "audit", label: "Security & Audit", icon: ScrollTextIcon },
          { id: "settings", label: "System Settings", icon: Shield },
          { id: "maintenance", label: "System Maintenance", icon: ShieldAlert },
        ].map((q) => (
          <button
            key={q.id}
            onClick={() => onSelectTab(q.id)}
            className="p-4 rounded-xl border border-border bg-card shadow-sm hover:border-emerald-400 hover:shadow-md transition-all text-left group"
          >
            <div className="flex items-center justify-between">
              <q.icon className="w-5 h-5 text-emerald-500" />
              <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-emerald-500 transition-colors" />
            </div>
            <div className="mt-2 text-sm font-semibold text-foreground">{q.label}</div>
          </button>
        ))}
      </div>

      {/* Department Breakdown */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-foreground text-lg">Department Staffing Breakdown</h3>
            <p className="text-sm text-muted-foreground">
              The 8 approved departments and staff allocation from the official roster.
            </p>
          </div>
          <button
            onClick={() => onSelectTab("departments")}
            className="text-xs text-emerald-600 hover:text-emerald-700 font-medium inline-flex items-center gap-1"
          >
            View all departments <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {(stats?.departments ?? []).map((d) => (
            <div
              key={d.code}
              className="p-3.5 rounded-lg border border-border/60 bg-muted/30 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                <span>{d.code}</span>
                <span className="px-1.5 py-0.5 rounded bg-background text-foreground text-[11px] font-bold">
                  {d.staffCount} Staff
                </span>
              </div>
              <div className="mt-1 font-semibold text-sm text-foreground truncate">{d.name}</div>
              <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                <span>Active accounts:</span>
                <span className="font-medium text-foreground">{d.activeCount}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Administrative Attention Queue */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-amber-500" />
          <h3 className="font-semibold text-foreground text-lg">Administrative Attention Queue</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          Actionable system administration items requiring attention. No confidential records are
          exposed here.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <AttentionCard
            label="Failed Invitations"
            count={stats?.failedInvitations ?? 0}
            tone="rose"
            onClick={() => onSelectTab("invitations")}
          />
          <AttentionCard
            label="Accounts Awaiting Configuration"
            count={stats?.accountsAwaitingConfig ?? 0}
            tone="amber"
            onClick={() => onSelectTab("users")}
          />
          <AttentionCard
            label="Missing Dashboard Assignments"
            count={stats?.missingDashboardAssignments ?? 0}
            tone="amber"
            onClick={() => onSelectTab("rbac")}
          />
          <AttentionCard
            label="Suspended Accounts"
            count={stats?.suspendedAccounts ?? 0}
            tone="muted"
            onClick={() => onSelectTab("users")}
          />
          <AttentionCard
            label="Pending Invitations"
            count={stats?.pendingInvitations ?? 0}
            tone="blue"
            onClick={() => onSelectTab("invitations")}
          />
          <AttentionCard
            label="Security Warnings"
            count={stats?.securityWarnings ?? 0}
            tone="rose"
            onClick={() => onSelectTab("audit")}
          />
        </div>
      </div>

      {/* Recent authorized administrative activity */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-500" />
            <h3 className="font-semibold text-foreground text-lg">
              Recent Administrative Activity
            </h3>
          </div>
          <button
            onClick={() => onSelectTab("audit")}
            className="text-xs text-emerald-600 hover:text-emerald-700 font-medium inline-flex items-center gap-1"
          >
            View all <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {(stats?.recentAuditEvents ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            No administrative actions recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-border/60 max-h-64 overflow-y-auto">
            {(stats?.recentAuditEvents ?? []).map((e) => (
              <div key={e.id} className="py-3 flex items-start gap-3">
                <div
                  className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${
                    e.outcome === "SUCCESS" ? "bg-emerald-500" : "bg-rose-500"
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-foreground">
                      {e.action}
                    </span>
                    <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                      {new Date(e.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{e.details}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Architecture & RBAC Integrity Card */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-3">
        <h3 className="font-semibold text-foreground text-lg flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-500" />
          <span>EMIS Security & Governance Rules</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-muted-foreground">
          <div className="p-3 rounded-lg bg-muted/40 border border-border/50">
            <span className="font-semibold text-foreground block mb-1">Roster Immutability</span>
            All 33 staff records (D01–D33) are permanent and tied to immutable Staff IDs. Personal
            names are never used in authorization logic.
          </div>
          <div className="p-3 rounded-lg bg-muted/40 border border-border/50">
            <span className="font-semibold text-foreground block mb-1">Separation of Duties</span>
            Super Admin has technical administration access but does not automatically approve
            financial requests or view private medical/disciplinary records.
          </div>
          <div className="p-3 rounded-lg bg-muted/40 border border-border/50">
            <span className="font-semibold text-foreground block mb-1">Mandatory 2FA (AAL2)</span>
            Access to the administrative control centre requires full authentication challenge
            completion and active staff binding verification.
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Attention queue card helper.                                        */
/* ------------------------------------------------------------------ */
function AttentionCard({
  label,
  count,
  tone,
  onClick,
}: {
  label: string;
  count: number;
  tone: "rose" | "amber" | "muted" | "blue";
  onClick: () => void;
}) {
  const toneClass =
    tone === "rose"
      ? "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30"
      : tone === "amber"
        ? "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30"
        : tone === "blue"
          ? "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30"
          : "text-muted-foreground bg-muted/40";
  return (
    <button
      onClick={onClick}
      className="p-4 rounded-xl border border-border bg-card shadow-sm hover:shadow-md hover:border-emerald-400 transition-all text-left"
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <span
          className={`px-2.5 py-1 rounded-full text-sm font-bold ${toneClass}`}
        >
          {count}
        </span>
      </div>
    </button>
  );
}

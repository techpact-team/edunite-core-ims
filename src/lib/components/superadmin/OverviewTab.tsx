import React from "react";
import {
  Users,
  UserCheck,
  UserX,
  Mail,
  Smartphone,
  Shield,
  ShieldAlert,
  Building2,
  ChevronRight,
  Activity,
  ScrollText as ScrollTextIcon,
  Sparkles,
  ArrowRight,
  Briefcase,
} from "lucide-react";
import type { SuperAdminOverviewStats } from "@/lib/superadmin.functions";

interface OverviewTabProps {
  stats: SuperAdminOverviewStats | null;
  onSelectTab: (tab: any) => void;
}

export function OverviewTab({ stats, onSelectTab }: OverviewTabProps) {
  const deptsCount = stats?.departmentsCount ?? 0;
  const staffCount = stats?.totalRosterStaff ?? 0;
  const activeCount = stats?.activeAccounts ?? 0;
  const rolesCount = stats?.totalRolesCount ?? 0;
  const awaitingConfig = stats?.accountsAwaitingConfig ?? 0;
  const missingDashboards = stats?.missingDashboardAssignments ?? 0;
  const pendingInvs = stats?.pendingInvitations ?? 0;

  return (
    <div className="space-y-6">
      {/* Dynamic Super Admin Setup Guidance Banner */}
      <div className="p-5 rounded-xl border border-primary/20 bg-primary/5 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-lg bg-primary/10 text-primary mt-0.5">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  Super Admin Guidance
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary">
                  {deptsCount === 0
                    ? "Step 1: Organization"
                    : staffCount === 0
                      ? "Step 2: Staff Directory"
                      : awaitingConfig > 0
                        ? "Step 3: Department Enrollment"
                        : missingDashboards > 0
                          ? "Step 4: Role & Dashboard"
                          : activeCount === 0 && pendingInvs === 0
                            ? "Step 5: Staff Invitations"
                            : "Organization Active"}
                </span>
              </div>
              <h2 className="text-lg font-bold text-foreground mt-1">
                {deptsCount === 0
                  ? "Welcome to EMIS. Start by adding your first department."
                  : staffCount === 0
                    ? "Department created! Now add your first staff member to the directory."
                    : awaitingConfig > 0
                      ? `${awaitingConfig} registered staff member(s) await department enrollment or role setup.`
                      : missingDashboards > 0
                        ? `${missingDashboards} staff member(s) need a working dashboard configured before invitations can be sent.`
                        : activeCount === 0 && pendingInvs === 0
                          ? "Configuration complete! Send invitations to staff so they can activate accounts."
                          : "Your organizational structure is established and operating."}
              </h2>
              <p className="text-xs text-muted-foreground mt-1 max-w-2xl">
                {deptsCount === 0
                  ? "EMIS begins with an empty organizational structure. Create your official departments to begin enrolling staff, configuring roles, and assigning dashboards."
                  : staffCount === 0
                    ? "Add staff members to the central Staff Directory. Staff records are created before department enrollment and account invitations."
                    : awaitingConfig > 0
                      ? "Enroll registered staff into their designated departments and assign working roles."
                      : missingDashboards > 0
                        ? "Each role must have an assigned working dashboard before the staff member can be invited to use EMIS."
                        : "Staff accounts, department enrollments, and dashboard assignments are fully managed by the Super Admin."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0 w-full md:w-auto">
            {deptsCount === 0 ? (
              <button
                onClick={() => onSelectTab("departments")}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 shadow transition-colors"
              >
                <Building2 className="w-4 h-4" />
                Add Department
              </button>
            ) : staffCount === 0 ? (
              <button
                onClick={() => onSelectTab("users")}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 shadow transition-colors"
              >
                <Users className="w-4 h-4" />
                Add Staff
              </button>
            ) : awaitingConfig > 0 ? (
              <button
                onClick={() => onSelectTab("users")}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 shadow transition-colors"
              >
                <Users className="w-4 h-4" />
                Enroll Staff in Department
              </button>
            ) : missingDashboards > 0 ? (
              <button
                onClick={() => onSelectTab("departments")}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 shadow transition-colors"
              >
                <Briefcase className="w-4 h-4" />
                Configure Staff Roles
              </button>
            ) : (
              <button
                onClick={() => onSelectTab("invitations")}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 shadow transition-colors"
              >
                <Mail className="w-4 h-4" />
                Send Invitations
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Key KPI Cards — Live Database Values */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Departments</span>
            <Building2 className="w-4 h-4 text-primary" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">{deptsCount}</span>
            <span className="text-xs text-muted-foreground">approved units</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Managed by Super Admin</p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Registered Staff</span>
            <Users className="w-4 h-4 text-primary" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">{staffCount}</span>
            <span className="text-xs text-muted-foreground">in directory</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Across all saved departments</p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Active Staff Accounts</span>
            <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">{activeCount}</span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              authenticated
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Staff accounts with active access</p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Pending Invitations</span>
            <Mail className="w-4 h-4 text-brand-sky" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">{pendingInvs}</span>
            <span className="text-xs text-muted-foreground">awaiting activation</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Invited staff completing setup</p>
        </div>
      </div>

      {/* Secondary Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Staff Roles</span>
            <Briefcase className="w-4 h-4 text-primary" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">{rolesCount}</span>
            <span className="text-xs text-muted-foreground">defined roles</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Role definitions with dashboards</p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">2FA Enrollment</span>
            <Smartphone className="w-4 h-4 text-primary" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">
              {stats?.twoFactorEnrolledCount ?? 0}
            </span>
            <span className="text-xs text-muted-foreground">protected accounts</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">MFA enabled for secure login</p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm font-medium">Security Audit Events</span>
            <Shield className="w-4 h-4 text-brand-magenta" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">
              {stats?.totalAuditEvents ?? 0}
            </span>
            <span className="text-xs text-muted-foreground">logged actions</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Immutable administrative audit log</p>
        </div>
      </div>

      {/* Quick Navigation to the 9 Super Admin Applications */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {[
          {
            id: "users",
            label: "User Management",
            desc: "Staff Directory & accounts",
            icon: Users,
          },
          {
            id: "departments",
            label: "Departments & Roles",
            desc: "Org structure & roles",
            icon: Building2,
          },
          {
            id: "rbac",
            label: "Organisation & Access",
            desc: "Permissions & scopes",
            icon: Shield,
          },
          {
            id: "invitations",
            label: "Invitations & Alerts",
            desc: "Send & manage invites",
            icon: Mail,
          },
          {
            id: "workflows",
            label: "Workflow Management",
            desc: "Routing & operations",
            icon: Activity,
          },
          {
            id: "audit",
            label: "Security & Auditing",
            desc: "Administrative audit trail",
            icon: ScrollTextIcon,
          },
          {
            id: "settings",
            label: "System Settings",
            desc: "Organization profile & email",
            icon: Shield,
          },
          {
            id: "maintenance",
            label: "System Maintenance",
            desc: "Diagnostics & backups",
            icon: ShieldAlert,
          },
        ].map((q) => {
          const QIcon = q.icon;
          return (
            <button
              key={q.id}
              onClick={() => onSelectTab(q.id)}
              className="p-4 rounded-xl border border-border bg-card shadow-sm hover:border-primary/40 hover:shadow-md transition-all text-left group"
            >
              <div className="flex items-center justify-between">
                <QIcon className="w-5 h-5 text-primary" />
                <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
              <div className="mt-2 text-sm font-semibold text-foreground">{q.label}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">{q.desc}</div>
            </button>
          );
        })}
      </div>

      {/* Department Breakdown */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-foreground text-lg">Department Staffing Breakdown</h3>
            <p className="text-sm text-muted-foreground">
              Official departments created and configured by the Super Admin.
            </p>
          </div>
          <button
            onClick={() => onSelectTab("departments")}
            className="text-xs text-primary hover:text-primary font-medium inline-flex items-center gap-1"
          >
            Manage departments <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {(stats?.departments ?? []).length === 0 ? (
          <div className="p-8 text-center border border-dashed border-border rounded-xl space-y-3">
            <Building2 className="w-8 h-8 text-muted-foreground mx-auto" />
            <div>
              <p className="text-sm font-semibold text-foreground">No departments created yet</p>
              <p className="text-xs text-muted-foreground mt-1">
                Start by adding your first department to establish your organization.
              </p>
            </div>
            <button
              onClick={() => onSelectTab("departments")}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors"
            >
              <Building2 className="w-3.5 h-3.5" />
              Add Department
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {(stats?.departments ?? []).map((d) => (
              <div
                key={d.code}
                className="p-3.5 rounded-lg border border-border/60 bg-muted/30 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                  <span className="font-mono">{d.code}</span>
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
        )}
      </div>

      {/* Administrative Attention Queue */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-brand-gold" />
          <h3 className="font-semibold text-foreground text-lg">Administrative Attention Queue</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          Actionable organizational setup and administrative items requiring attention.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <AttentionCard
            label="Staff Awaiting Department Enrollment"
            count={stats?.accountsAwaitingConfig ?? 0}
            tone="amber"
            onClick={() => onSelectTab("users")}
          />
          <AttentionCard
            label="Missing Dashboard Assignments"
            count={stats?.missingDashboardAssignments ?? 0}
            tone="amber"
            onClick={() => onSelectTab("departments")}
          />
          <AttentionCard
            label="Pending Account Invitations"
            count={stats?.pendingInvitations ?? 0}
            tone="blue"
            onClick={() => onSelectTab("invitations")}
          />
          <AttentionCard
            label="Failed Invitations"
            count={stats?.failedInvitations ?? 0}
            tone="rose"
            onClick={() => onSelectTab("invitations")}
          />
          <AttentionCard
            label="Suspended Accounts"
            count={stats?.suspendedAccounts ?? 0}
            tone="muted"
            onClick={() => onSelectTab("users")}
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
            <Activity className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-foreground text-lg">
              Recent Administrative Activity
            </h3>
          </div>
          <button
            onClick={() => onSelectTab("audit")}
            className="text-xs text-primary hover:text-primary font-medium inline-flex items-center gap-1"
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
                    e.outcome === "SUCCESS" ? "bg-primary" : "bg-rose-500"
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
    </div>
  );
}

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
        ? "text-brand-gold bg-brand-gold/10"
        : tone === "blue"
          ? "text-brand-sky bg-brand-sky/10"
          : "text-muted-foreground bg-muted/40";
  return (
    <button
      onClick={onClick}
      className="p-4 rounded-xl border border-border bg-card shadow-sm hover:shadow-md hover:border-primary/40 transition-all text-left"
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <span className={`px-2.5 py-1 rounded-full text-sm font-bold ${toneClass}`}>{count}</span>
      </div>
    </button>
  );
}

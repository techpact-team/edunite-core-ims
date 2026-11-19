import React from "react";
import {
  Users,
  UserCheck,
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
  GitFork,
  Wrench,
  Settings,
  PieChart,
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

  // Calculate setup progress percentage
  let progressPercent = 20;
  let currentStep = "Step 1 of 5: Active";
  let stepTitle = "Organization Setup: Initial Stage";
  let stepDesc = "Welcome to EMIS. Start by adding your first official department.";
  let actionLabel = "Add Department";
  let actionTarget = "departments";
  let pendingCountText = "Organization uninitialized";

  if (deptsCount === 0) {
    progressPercent = 15;
    currentStep = "Step 1 of 5: Active";
    stepTitle = "Organization Setup: 15% Complete";
    stepDesc =
      "Create your official departments to begin enrolling staff, configuring roles, and assigning dashboards.";
    actionLabel = "Add Department";
    actionTarget = "departments";
    pendingCountText = "No departments created";
  } else if (staffCount === 0) {
    progressPercent = 35;
    currentStep = "Step 2 of 5: Active";
    stepTitle = "Staff Directory: 35% Complete";
    stepDesc =
      "Departments created! Add staff members to the central Staff Directory before assigning roles.";
    actionLabel = "Add Staff";
    actionTarget = "users";
    pendingCountText = `${deptsCount} dept(s) ready for staff`;
  } else if (awaitingConfig > 0) {
    progressPercent = 55;
    currentStep = "Step 3 of 5: Active";
    stepTitle = "Department Enrollment: 55% Complete";
    stepDesc = `${awaitingConfig} registered staff member(s) await department enrollment and role configuration.`;
    actionLabel = "Enroll Staff";
    actionTarget = "users";
    pendingCountText = `${awaitingConfig} staff awaiting dept`;
  } else if (missingDashboards > 0) {
    progressPercent = 75;
    currentStep = "Step 4 of 5: Active";
    stepTitle = "Role & Dashboard Setup: 75% Complete";
    stepDesc = `${missingDashboards} staff member(s) need a working dashboard configured before invitations can be sent.`;
    actionLabel = "Configure Roles";
    actionTarget = "departments";
    pendingCountText = `${missingDashboards} roles need dashboard`;
  } else if (activeCount === 0 && pendingInvs === 0) {
    progressPercent = 90;
    currentStep = "Step 5 of 5: Active";
    stepTitle = "Staff Invitations: 90% Complete";
    stepDesc =
      "All staff are configured with departments and dashboards. Send invitations so staff can log in.";
    actionLabel = "Send Invitations";
    actionTarget = "invitations";
    pendingCountText = "Ready to issue invitations";
  } else {
    progressPercent = 100;
    currentStep = "All Steps Complete";
    stepTitle = "Organization Structure: 100% Operational";
    stepDesc =
      "Departments, staff directory, RBAC roles, and dashboards are established and operating securely.";
    actionLabel = "Manage Staff";
    actionTarget = "users";
    pendingCountText = "All operational";
  }

  return (
    <div className="space-y-4">
      {/* Stitch Setup Guidance Banner with 6px teal left border stripe */}
      <div className="w-full bg-card rounded-xl p-4 sm:p-5 shadow-xs border border-border relative overflow-hidden">
        <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-primary"></div>
        <div className="flex flex-col space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-primary">
              <Sparkles className="w-4 h-4" />
              <span className="font-semibold text-xs uppercase tracking-wider text-primary">
                Priority Action
              </span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#d6ebff] dark:bg-primary/20 text-[#006384] dark:text-primary font-semibold text-xs">
              {currentStep}
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="font-bold text-base text-foreground tracking-tight">{stepTitle}</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">{stepDesc}</p>
          </div>

          {/* Linear visual track */}
          <div className="w-full h-1.5 bg-[#d6ebff] dark:bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-700"
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-muted-foreground font-medium">{pendingCountText}</span>
            <button
              onClick={() => onSelectTab(actionTarget)}
              className="px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary/90 active:scale-95 text-white font-semibold text-xs shadow-xs transition-all flex items-center gap-1"
            >
              <span>{actionLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Stitch Primary Stats Grid (2 cols mobile, 4 cols desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Stat 1: Depts */}
        <div className="bg-card rounded-xl p-3.5 sm:p-4 shadow-xs border border-border relative overflow-hidden flex flex-col justify-between">
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary"></div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Active Depts</span>
            <Building2 className="w-4 h-4 text-primary" />
          </div>
          <div className="my-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight tabular-nums">
              {deptsCount}
            </span>
          </div>
          <span className="text-xs text-primary font-semibold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-primary inline-block"></span>
            {deptsCount === 0 ? "Initial empty state" : "Operational units"}
          </span>
        </div>

        {/* Stat 2: Registered Staff */}
        <div className="bg-card rounded-xl p-3.5 sm:p-4 shadow-xs border border-border relative overflow-hidden flex flex-col justify-between">
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#006384]"></div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Enrolled Staff</span>
            <Users className="w-4 h-4 text-[#006384]" />
          </div>
          <div className="my-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight tabular-nums">
              {staffCount}
            </span>
          </div>
          <span className="text-xs text-[#006384] font-semibold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#006384] inline-block"></span>
            In central directory
          </span>
        </div>

        {/* Stat 3: Active Accounts */}
        <div className="bg-card rounded-xl p-3.5 sm:p-4 shadow-xs border border-border relative overflow-hidden flex flex-col justify-between">
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#00696f]"></div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Live Accounts</span>
            <UserCheck className="w-4 h-4 text-[#00696f]" />
          </div>
          <div className="my-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight tabular-nums">
              {activeCount}
            </span>
          </div>
          <span className="text-xs text-[#00696f] font-semibold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00696f] inline-block"></span>
            Authenticated
          </span>
        </div>

        {/* Stat 4: Pending Invitations */}
        <div className="bg-card rounded-xl p-3.5 sm:p-4 shadow-xs border border-border relative overflow-hidden flex flex-col justify-between">
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#E9AD22]"></div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Awaiting Signup</span>
            <Mail className="w-4 h-4 text-[#E9AD22]" />
          </div>
          <div className="my-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight tabular-nums">
              {pendingInvs}
            </span>
          </div>
          <span className="text-xs text-[#9C4708] font-semibold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E9AD22] inline-block"></span>
            Pending activation
          </span>
        </div>
      </div>

      {/* Stitch Secondary Stats Compact Row */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-card rounded-xl p-3 shadow-xs border border-border text-center">
          <span className="text-xs font-semibold text-muted-foreground block truncate">
            Staff Roles
          </span>
          <span className="text-lg font-bold text-foreground mt-0.5 block tabular-nums">
            {rolesCount}
          </span>
          <span className="text-[11px] text-primary font-medium">defined</span>
        </div>
        <div className="bg-card rounded-xl p-3 shadow-xs border border-border text-center">
          <span className="text-xs font-semibold text-muted-foreground block truncate">
            2FA Rate
          </span>
          <span className="text-lg font-bold text-foreground mt-0.5 block tabular-nums">
            {stats?.twoFactorEnrolledCount ?? 0}
          </span>
          <span className="text-[11px] text-primary font-medium">enforced</span>
        </div>
        <div className="bg-card rounded-xl p-3 shadow-xs border border-border text-center">
          <span className="text-xs font-semibold text-muted-foreground block truncate">
            Security Logs
          </span>
          <span className="text-lg font-bold text-foreground mt-0.5 block tabular-nums">
            {stats?.totalAuditEvents ?? 0}
          </span>
          <span className="text-[11px] text-[#006384] font-medium">events</span>
        </div>
      </div>

      {/* Staff Availability & Department Allocation Pie Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* Pie Chart 1: Staff Availability & Account Readiness */}
        <div className="bg-card rounded-xl p-4 sm:p-5 shadow-xs border border-border space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-border/60">
            <div className="flex items-center gap-2">
              <PieChart className="w-4 h-4 text-primary" />
              <h3 className="font-bold text-sm text-foreground">Staff Availability &amp; Status</h3>
            </div>
            <span className="text-xs font-bold text-primary tabular-nums">{staffCount} Total</span>
          </div>

          <DonutPieChart
            slices={[
              {
                label: "Active & Operational",
                count: activeCount,
                color: "#008A65",
              },
              {
                label: "Pending Invitation",
                count: pendingInvs,
                color: "#E9AD22",
              },
              {
                label: "Awaiting Dept / Role",
                count: awaitingConfig,
                color: "#006384",
              },
              {
                label: "Suspended / Inactive",
                count: stats?.suspendedAccounts ?? 0,
                color: "#BA1A1A",
              },
            ]}
            total={staffCount}
            centerTitle={activeCount}
            centerSubtitle="Available"
            emptyMessage="No staff registered in directory yet. Add staff to view availability."
          />
        </div>

        {/* Pie Chart 2: Department Staff Allocation */}
        <div className="bg-card rounded-xl p-4 sm:p-5 shadow-xs border border-border space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-border/60">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#006384]" />
              <h3 className="font-bold text-sm text-foreground">Department Staff Allocation</h3>
            </div>
            <span className="text-xs font-bold text-[#006384] tabular-nums">
              {deptsCount} Units
            </span>
          </div>

          {(() => {
            const DEPT_COLORS = [
              "#008A65",
              "#006384",
              "#00696f",
              "#E9AD22",
              "#BE3797",
              "#EA751B",
              "#004D40",
              "#2696C2",
            ];
            const deptSlices = (stats?.departments ?? []).map((d, i) => ({
              label: d.name,
              count: d.staffCount,
              color: DEPT_COLORS[i % DEPT_COLORS.length]!,
            }));
            const allocatedTotal = deptSlices.reduce((acc, curr) => acc + curr.count, 0);

            return (
              <DonutPieChart
                slices={deptSlices}
                total={allocatedTotal}
                centerTitle={allocatedTotal}
                centerSubtitle="Enrolled"
                emptyMessage={
                  deptsCount === 0
                    ? "No departments created yet. Create a department to begin enrollment."
                    : "Departments created, but no staff members enrolled yet."
                }
              />
            );
          })()}
        </div>
      </div>

      {/* Stitch Quick Navigation Grid */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Core Management Shortcuts
          </span>
          <span className="text-xs text-primary font-semibold">9 Apps</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            {
              id: "users",
              label: "Staff Directory",
              badge: `${staffCount} registered`,
              icon: Users,
              iconColor: "text-primary",
              iconBg: "bg-primary/10",
            },
            {
              id: "departments",
              label: "Depts & Roles",
              badge: `${deptsCount} units`,
              icon: Building2,
              iconColor: "text-[#006384]",
              iconBg: "bg-[#c1e8ff]/40",
            },
            {
              id: "rbac",
              label: "RBAC Matrix",
              badge: "Access grants",
              icon: Shield,
              iconColor: "text-[#00696f]",
              iconBg: "bg-[#91eff6]/30",
            },
            {
              id: "invitations",
              label: "Invitations",
              badge: `${pendingInvs} pending`,
              icon: Mail,
              iconColor: "text-[#9C4708]",
              iconBg: "bg-[#FEF9EC]",
            },
            {
              id: "workflows",
              label: "Workflows",
              badge: "Routing matrix",
              icon: GitFork,
              iconColor: "text-[#00694c]",
              iconBg: "bg-primary/10",
            },
            {
              id: "audit",
              label: "Audit Trail",
              badge: "Realtime logs",
              icon: ScrollTextIcon,
              iconColor: "text-[#006384]",
              iconBg: "bg-[#c1e8ff]/40",
            },
            {
              id: "settings",
              label: "System Settings",
              badge: "Profile & emails",
              icon: Settings,
              iconColor: "text-[#00696f]",
              iconBg: "bg-[#91eff6]/30",
            },
            {
              id: "maintenance",
              label: "Maintenance",
              badge: "Diagnostics",
              icon: Wrench,
              iconColor: "text-primary",
              iconBg: "bg-primary/10",
            },
          ].map((item) => {
            const ItemIcon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className="bg-card rounded-xl p-3 shadow-xs border border-border flex items-center justify-between active:scale-[0.98] hover:border-primary/40 hover:shadow-sm transition-all text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg ${item.iconBg} ${item.iconColor} flex items-center justify-center shrink-0`}
                  >
                    <ItemIcon className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-bold text-foreground truncate">{item.label}</span>
                    <span className="text-[11px] text-muted-foreground truncate">{item.badge}</span>
                  </div>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0 ml-1" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Stitch Recent Audit Events Section */}
      <div className="bg-card rounded-xl p-4 shadow-xs border border-border space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" />
            <h3 className="font-bold text-sm text-foreground">Recent Audit Events</h3>
          </div>
          <button
            onClick={() => onSelectTab("audit")}
            className="text-xs font-semibold text-primary hover:underline"
          >
            View All
          </button>
        </div>

        {(stats?.recentAuditEvents ?? []).length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6">
            No administrative audit events recorded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {(stats?.recentAuditEvents ?? []).slice(0, 5).map((e) => {
              const isSuccess = e.outcome === "SUCCESS";
              return (
                <div
                  key={e.id}
                  className="p-2.5 rounded-lg bg-muted/40 border border-border/50 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[11px] text-primary bg-primary/10 px-1.5 py-0.5 rounded font-semibold">
                      {e.action}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold text-[10px] flex items-center gap-1 ${
                        isSuccess
                          ? "bg-primary/15 text-primary"
                          : "bg-destructive/15 text-destructive"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${isSuccess ? "bg-primary" : "bg-destructive"}`}
                      ></span>
                      {e.outcome}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-muted-foreground text-xs">
                    <span className="truncate">
                      Actor: <strong className="text-foreground font-semibold">{e.actor_id}</strong>
                      {e.details ? ` • ${e.details}` : ""}
                    </span>
                    <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                      {new Date(e.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Administrative Attention Queue */}
      <div className="bg-card rounded-xl p-4 shadow-xs border border-border space-y-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#E9AD22]" />
          <h3 className="font-bold text-sm text-foreground">Administrative Attention Queue</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          <AttentionCard
            label="Staff Awaiting Dept Enrollment"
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
      ? "text-destructive bg-destructive/10"
      : tone === "amber"
        ? "text-[#9C4708] bg-[#FEF9EC]"
        : tone === "blue"
          ? "text-[#006384] bg-[#c1e8ff]/40"
          : "text-muted-foreground bg-muted/40";
  return (
    <button
      onClick={onClick}
      className="p-3 rounded-xl border border-border bg-card shadow-xs hover:border-primary/40 hover:shadow-xs transition-all text-left flex items-center justify-between"
    >
      <span className="text-xs font-medium text-foreground truncate pr-2">{label}</span>
      <span
        className={`px-2 py-0.5 rounded-full text-xs font-bold tabular-nums shrink-0 ${toneClass}`}
      >
        {count}
      </span>
    </button>
  );
}

interface DonutSlice {
  label: string;
  count: number;
  color: string;
}

function DonutPieChart({
  slices,
  total,
  centerTitle,
  centerSubtitle,
  emptyMessage,
}: {
  slices: DonutSlice[];
  total: number;
  centerTitle: string | number;
  centerSubtitle: string;
  emptyMessage?: string;
}) {
  const R = 52;
  const C = 2 * Math.PI * R; // 326.7256
  let accumulatedOffset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-6 py-2">
      {/* SVG Donut */}
      <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 140 140" className="w-full h-full transform -rotate-90">
          {/* Base background track */}
          <circle
            cx="70"
            cy="70"
            r={R}
            fill="transparent"
            stroke="currentColor"
            strokeWidth="15"
            className="text-muted/40"
          />
          {total > 0 &&
            slices.map((slice, i) => {
              if (slice.count <= 0) return null;
              const ratio = slice.count / total;
              const strokeLength = ratio * C;
              const dasharray = `${strokeLength} ${C - strokeLength}`;
              const dashoffset = -accumulatedOffset;
              accumulatedOffset += strokeLength;

              return (
                <circle
                  key={i}
                  cx="70"
                  cy="70"
                  r={R}
                  fill="transparent"
                  stroke={slice.color}
                  strokeWidth="15"
                  strokeDasharray={dasharray}
                  strokeDashoffset={dashoffset}
                  className="transition-all duration-500 hover:opacity-85"
                />
              );
            })}
        </svg>

        {/* Center Metric */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-2xl font-black text-foreground tabular-nums leading-none">
            {centerTitle}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mt-1">
            {centerSubtitle}
          </span>
        </div>
      </div>

      {/* Legend & Breakdown */}
      <div className="flex-1 w-full space-y-2">
        {total === 0 && emptyMessage ? (
          <p className="text-xs text-muted-foreground italic text-center sm:text-left py-2">
            {emptyMessage}
          </p>
        ) : (
          slices.map((slice, idx) => {
            const pct = total > 0 ? ((slice.count / total) * 100).toFixed(1) : "0.0";
            return (
              <div key={idx} className="flex items-center justify-between text-xs gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="font-medium text-foreground truncate">{slice.label}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 font-mono text-[11px]">
                  <span className="font-bold text-foreground tabular-nums">{slice.count}</span>
                  <span className="text-muted-foreground w-12 text-right">({pct}%)</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

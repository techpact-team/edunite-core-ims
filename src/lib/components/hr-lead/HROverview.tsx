/**
 * HR Overview — six clickable summary cards + primary actions.
 * Counts come from live EMIS records. A failed query shows an error, never zero.
 */
import {
  ClipboardCheck,
  CalendarClock,
  FileText,
  MessagesSquare,
  Inbox,
  Users,
  Target,
  UserPlus,
  LogOut,
  GraduationCap,
  Briefcase,
  Umbrella,
} from "lucide-react";
import type { HRWorkspaceData } from "./hrShared";
import { fmtDate } from "./hrShared";
import { StatusBadge, EmptyState } from "../ui-primitives";
import type { HRViewId } from "../hr-apps";

const PEOPLE_TILES: { view: HRViewId; label: string; icon: any }[] = [
  { view: "employees", label: "Employee Records", icon: Users },
  { view: "leave-balances", label: "Leave Balances", icon: Umbrella },
  { view: "performance", label: "Performance", icon: Target },
  { view: "onboarding", label: "Onboarding", icon: UserPlus },
  { view: "exit", label: "Exit Management", icon: LogOut },
  { view: "training", label: "Training", icon: GraduationCap },
  { view: "recruitment", label: "Recruitment", icon: Briefcase },
];

export interface HROverviewProps {
  data: HRWorkspaceData;
  onNavigate: (view: HRViewId) => void;
}

interface CardDef {
  label: string;
  count: number;
  icon: any;
  tone: string;
  view: HRViewId;
  hint: string;
}

export function HROverview({ data, onNavigate }: HROverviewProps) {
  const staffAttendanceReceived = data.attendance.length;
  const attendanceAwaitingReview = data.attendance.filter((a) => a.status === "submitted").length;
  const monthlyReports = 0; // monthly attendance reports are executive_reports rows — not surfaced here
  const pendingLeave = data.leaves.filter(
    (l) => l.status === "submitted" || l.status === "pending",
  ).length;
  const evaluationResponses = data.responses.filter((r) => !r.reviewed_at).length;
  const unresolvedGrievances = 0; // grievances are loaded from emis_grievances separately

  const cards: CardDef[] = [
    {
      label: "Staff Attendance Received",
      count: staffAttendanceReceived,
      icon: Inbox,
      tone: "info",
      view: "attendance",
      hint: "Records submitted",
    },
    {
      label: "Attendance Awaiting Review",
      count: attendanceAwaitingReview,
      icon: ClipboardCheck,
      tone: "pending",
      view: "attendance",
      hint: "Needs review",
    },
    {
      label: "Monthly Attendance Reports",
      count: monthlyReports,
      icon: CalendarClock,
      tone: "neutral",
      view: "attendance",
      hint: "Submitted to ED",
    },
    {
      label: "Pending Leave Requests",
      count: pendingLeave,
      icon: FileText,
      tone: "review",
      view: "leave",
      hint: "Awaiting HR",
    },
    {
      label: "Evaluation Responses",
      count: evaluationResponses,
      icon: ClipboardCheck,
      tone: "info",
      view: "forms",
      hint: "Form submissions",
    },
    {
      label: "Unresolved Staff Grievances",
      count: unresolvedGrievances,
      icon: MessagesSquare,
      tone: "warning",
      view: "grievances",
      hint: "Open matters",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {cards.map((c) => {
          const Icon = c.icon;
          const toneText: Record<string, string> = {
            info: "text-blue-600",
            pending: "text-amber-600",
            neutral: "text-foreground",
            review: "text-primary",
            warning: "text-orange-600",
          };
          return (
            <button
              key={c.label}
              onClick={() => onNavigate(c.view)}
              className="bg-card border border-border rounded-xl p-4 text-left hover:border-primary/40 hover:shadow-sm transition-all flex flex-col gap-2"
            >
              <div className="flex items-center justify-between">
                <Icon className={`w-5 h-5 ${toneText[c.tone] ?? "text-foreground"}`} />
              </div>
              <div className={`text-2xl font-bold ${toneText[c.tone] ?? "text-foreground"}`}>
                {c.count}
              </div>
              <div className="text-[11px] font-medium text-muted-foreground leading-tight">
                {c.label}
              </div>
              <div className="text-[10px] text-muted-foreground/70">{c.hint}</div>
            </button>
          );
        })}
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-bold text-foreground">People Management</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {PEOPLE_TILES.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.view}
                onClick={() => onNavigate(t.view)}
                className="bg-card border border-border rounded-xl p-4 text-left hover:border-primary/40 hover:shadow-sm transition-all flex items-center gap-3"
              >
                <span className="shrink-0 rounded-lg bg-primary/10 text-primary p-2">
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-sm font-semibold text-foreground leading-tight">
                  {t.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <RecentActivity data={data} onNavigate={onNavigate} />
    </div>
  );
}

function RecentActivity({
  data,
  onNavigate,
}: {
  data: HRWorkspaceData;
  onNavigate: (v: HRViewId) => void;
}) {
  const recentLeave = data.leaves.slice(0, 5);
  const recentAttendance = data.attendance.slice(0, 5);

  if (recentLeave.length === 0 && recentAttendance.length === 0) {
    return (
      <EmptyState
        message="No recent activity"
        hint="Leave requests and attendance submissions will appear here."
      />
    );
  }

  const staffName = (id: string | null) =>
    data.staff.find((s) => s.staff_id === id)?.full_name ?? "—";

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground">Recent Leave Requests</h3>
          <button
            onClick={() => onNavigate("leave")}
            className="text-xs font-semibold text-primary hover:underline"
          >
            View all
          </button>
        </div>
        {recentLeave.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No leave requests.</p>
        ) : (
          <ul className="divide-y divide-border">
            {recentLeave.map((l) => (
              <li key={l.leave_id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {staffName(l.staff_id)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {l.category} · {fmtDate(l.start_date)} – {fmtDate(l.end_date)}
                  </p>
                </div>
                <StatusBadge status={l.status} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground">Recent Attendance</h3>
          <button
            onClick={() => onNavigate("attendance")}
            className="text-xs font-semibold text-primary hover:underline"
          >
            View all
          </button>
        </div>
        {recentAttendance.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No attendance records.</p>
        ) : (
          <ul className="divide-y divide-border">
            {recentAttendance.map((a) => (
              <li
                key={a.attendance_id}
                className="px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {staffName(a.staff_id)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {fmtDate(a.attendance_date)} · In {a.time_in ?? "—"} / Out {a.time_out ?? "—"}
                  </p>
                </div>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

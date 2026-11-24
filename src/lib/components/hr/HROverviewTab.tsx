import React from "react";
import {
  Users,
  Calendar,
  Clock,
  FileText,
  CheckCircle,
  ChevronRight,
  FolderLock,
  CalendarDays,
} from "lucide-react";
import { StatCard, SectionCard } from "../ui-primitives";
import type { HRTab } from "./hr-types";
import type { LeaveRequest } from "../../ims-types";
import type { IMSState } from "../../ims-store";

interface HROverviewTabProps {
  state: IMSState;
  pendingLeaves: LeaveRequest[];
  activeEmployees: IMSState["users"];
  onSelectTab: (tab: HRTab) => void;
  onApproveLeave: (id: string, note?: string) => void;
  onRejectLeave: (id: string, note?: string) => void;
}

export function HROverviewTab({
  state,
  pendingLeaves,
  activeEmployees,
  onSelectTab,
  onApproveLeave,
  onRejectLeave,
}: HROverviewTabProps) {
  const todayStr = new Date().toISOString().split("T")[0];
  const todayAttendanceCount = 0; // attendance tracking not yet modelled in state
  const activeFormsCount = state.hrForms?.filter((f) => f.status === "Published").length || 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Registered Staff"
          value={state.users.length}
          icon={Users}
          tone="neutral"
          hint={`${activeEmployees.length} active personnel`}
        />
        <StatCard
          label="Pending Leave"
          value={pendingLeaves.length}
          icon={Calendar}
          tone="warning"
          hint="Awaiting authorized sign-off"
        />
        <StatCard
          label="Attendance (Today)"
          value={todayAttendanceCount}
          icon={Clock}
          tone="positive"
          hint="Checked in today"
        />
        <StatCard
          label="Active Custom Forms"
          value={activeFormsCount}
          icon={FileText}
          tone="neutral"
          hint="Digital forms in circulation"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard
          title="Pending Leave Requests"
          description="Applications requiring HR verification and supervisor decision"
          icon={Calendar}
        >
          {pendingLeaves.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto mb-2 opacity-80" />
              All leave requests are up to date.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {pendingLeaves.slice(0, 5).map((l: LeaveRequest) => (
                <div key={l.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-sm">{l.employeeName}</div>
                    <div className="text-xs text-muted-foreground">
                      {l.leaveType} • {l.startDate} to {l.endDate} ({l.daysRequested} days)
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onApproveLeave(l.id, "Approved by HR Officer")}
                      className="px-2.5 py-1 text-xs rounded-lg bg-emerald-600/10 text-emerald-700 hover:bg-emerald-600/20 font-medium"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => onRejectLeave(l.id, "Returned by HR Officer for correction")}
                      className="px-2.5 py-1 text-xs rounded-lg bg-rose-600/10 text-rose-700 hover:bg-rose-600/20 font-medium"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Quick HR Function Launch"
          description="Navigate to dedicated operational dashboards"
          icon={FileText}
        >
          <div className="grid grid-cols-2 gap-3">
            {[
              {
                title: "Staff Records Vault",
                desc: "Contracts & IDs",
                tab: "staff-records" as HRTab,
                icon: FolderLock,
              },
              {
                title: "Leave Approvals",
                desc: "Route requests",
                tab: "leave" as HRTab,
                icon: CalendarDays,
              },
              {
                title: "Daily Attendance",
                desc: "Field & remote register",
                tab: "attendance" as HRTab,
                icon: Clock,
              },
              {
                title: "Form Builder",
                desc: "Google-Forms style",
                tab: "forms" as HRTab,
                icon: FileText,
              },
            ].map((item) => (
              <button
                key={item.tab}
                onClick={() => onSelectTab(item.tab)}
                className="p-3.5 rounded-xl border border-border text-left hover:border-primary/50 hover:bg-muted/40 transition-all flex flex-col justify-between"
              >
                <div className="flex items-center justify-between w-full">
                  <item.icon className="w-5 h-5 text-primary" />
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="mt-3">
                  <div className="font-semibold text-sm">{item.title}</div>
                  <div className="text-xs text-muted-foreground">{item.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

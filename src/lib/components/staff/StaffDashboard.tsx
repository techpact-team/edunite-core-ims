/**
 * StaffDashboard — Regular Staff Workspace.
 *
 * Six functional sections matching the EMIS Staff Dashboard spec:
 *   1. Overview — personal tasks, submissions, deadlines, notifications.
 *   2. Attendance — digital signed attendance form → HR.
 *   3. Scope of Work & Work Plans — view assigned duties, submit work plans.
 *   4. My Tasks — assigned tasks, progress, submission.
 *   5. Reports & Submissions — operational reports to assigned Lead.
 *   6. Leave & HR Requests — leave applications, HR forms.
 */
import { useState, useEffect } from "react";
import { useIMS } from "../../ims-context";
import { StaffAttendanceTab } from "./StaffAttendanceTab";
import { StaffOverview } from "./StaffOverview";
import { StaffScopeOfWorkTab } from "./StaffScopeOfWorkTab";
import { StaffMyTasksTab } from "./StaffMyTasksTab";
import { StaffLeaveTab } from "./StaffLeaveTab";
import { PrivateMessaging } from "./PrivateMessaging";
import { StaffReportsTab } from "./StaffReportsTab";

export type StaffTab =
  "overview" | "attendance" | "scope-of-work" | "my-tasks" | "reports" | "leave" | "messages";

interface StaffDashboardProps {
  activeSection?: StaffTab;
  onSectionChange?: (tab: StaffTab) => void;
}

export function StaffDashboard({ activeSection, onSectionChange }: StaffDashboardProps) {
  const [internalTab, setInternalTab] = useState<StaffTab>(activeSection ?? "overview");

  const tab = activeSection ?? internalTab;
  const setTab = (t: StaffTab) => {
    setInternalTab(t);
    onSectionChange?.(t);
  };

  useEffect(() => {
    if (activeSection) setInternalTab(activeSection);
  }, [activeSection]);

  return (
    <div className="space-y-5">
      {tab === "overview" && <StaffOverview onNavigate={setTab} />}
      {tab === "attendance" && <StaffAttendanceTab />}
      {tab === "scope-of-work" && <StaffScopeOfWorkTab />}
      {tab === "my-tasks" && <StaffMyTasksTab />}
      {tab === "reports" && <StaffReportsTab />}
      {tab === "leave" && <StaffLeaveTab />}
      {tab === "messages" && <PrivateMessaging />}
    </div>
  );
}

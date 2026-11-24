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
 *
 * Driven by real data from the EMIS Integrated Core. Reuses existing
 * components (OperationalReporting, ReportingHub, EmployeeSelfService).
 */
import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useIMS } from "../ims-context";
import { StaffAttendanceTab } from "./StaffAttendanceTab";
import { StaffOverview } from "./StaffOverview";
import { StaffScopeOfWorkTab } from "./StaffScopeOfWorkTab";
import { MyTasksView } from "../workflow/MyTasksView";
import { ReportingHub } from "../ReportingHub";
import { EmployeeSelfService } from "../EmployeeSelfService";
import { PageHeader } from "../ui-primitives";

export type StaffTab =
  | "overview"
  | "attendance"
  | "scope-of-work"
  | "my-tasks"
  | "reports"
  | "leave";

interface StaffDashboardProps {
  activeSection?: StaffTab;
  onSectionChange?: (tab: StaffTab) => void;
}

export function StaffDashboard({ activeSection, onSectionChange }: StaffDashboardProps) {
  const { currentUser } = useIMS();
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
      <PageHeader
        title="My Dashboard"
        subtitle={`Welcome, ${currentUser.name}. Manage your work, attendance, and reporting from one place.`}
      />

      {tab === "overview" && <StaffOverview onNavigate={setTab} />}
      {tab === "attendance" && <StaffAttendanceTab />}
      {tab === "scope-of-work" && <StaffScopeOfWorkTab />}
      {tab === "my-tasks" && <MyTasksView selectedEntity="ALL" onNavigate={() => setTab("my-tasks")} />}
      {tab === "reports" && <ReportingHub />}
      {tab === "leave" && <EmployeeSelfService />}
    </div>
  );
}
import React, { useState } from "react";
import { SubTabs } from "../../ui-primitives";
import { EmployeeInfoHR01 } from "./EmployeeInfoHR01";
import { ContractHR02 } from "./ContractHR02";
import { PolicyAckHR03 } from "./PolicyAckHR03";
import { InductionHR04 } from "./InductionHR04";
import { ProbationHR05 } from "./ProbationHR05";
import { AttendanceOvertimeTab } from "./AttendanceOvertimeTab";
import { FlexibleWorkHR08 } from "./FlexibleWorkHR08";
import { LeaveManagementTab } from "./LeaveManagementTab";
import { PerformanceTab } from "./PerformanceTab";
import { GrievanceDisciplineTab } from "./GrievanceDisciplineTab";
import { IncidentsActingBenefitsTab } from "./IncidentsActingBenefitsTab";
import { PayrollTab } from "./PayrollTab";
import { ExitClearanceTab } from "./ExitClearanceTab";
import {
  Users,
  CalendarClock,
  Briefcase,
  CalendarPlus,
  Target,
  ShieldAlert,
  AlertTriangle,
  Wallet,
  LogOut,
} from "lucide-react";

export type HRSubTab =
  | "hire"
  | "attendance"
  | "flex"
  | "leave"
  | "performance"
  | "grievance"
  | "incidents"
  | "payroll"
  | "exit";

export function HRWorkflowView() {
  const [subTab, setSubTab] = useState<HRSubTab>("hire");

  const tabs: { id: HRSubTab; label: string; icon: typeof Users }[] = [
    { id: "hire", label: "Hire (HR 01–05)", icon: Users },
    { id: "attendance", label: "Attendance & Overtime (HR 06–07)", icon: CalendarClock },
    { id: "flex", label: "Flexible Work (HR 08)", icon: Briefcase },
    { id: "leave", label: "Leave (HR 09–11)", icon: CalendarPlus },
    { id: "performance", label: "Performance (HR 12–13)", icon: Target },
    { id: "grievance", label: "Grievance & Discipline (HR 14–17)", icon: ShieldAlert },
    { id: "incidents", label: "Incidents, Acting & Benefits (HR 18–20)", icon: AlertTriangle },
    { id: "payroll", label: "Payroll (HR 21)", icon: Wallet },
    { id: "exit", label: "Exit & Clearance (HR 22–26)", icon: LogOut },
  ];

  return (
    <div className="space-y-4 text-xs">
      <SubTabs
        tabs={tabs.map((t) => ({ id: t.id, label: t.label }))}
        active={subTab}
        onChange={(t) => setSubTab(t as HRSubTab)}
      />

      {subTab === "hire" && (
        <div className="space-y-4">
          <EmployeeInfoHR01 />
          <ContractHR02 />
          <PolicyAckHR03 />
          <InductionHR04 />
          <ProbationHR05 />
        </div>
      )}
      {subTab === "attendance" && <AttendanceOvertimeTab />}
      {subTab === "flex" && <FlexibleWorkHR08 />}
      {subTab === "leave" && <LeaveManagementTab />}
      {subTab === "performance" && <PerformanceTab />}
      {subTab === "grievance" && <GrievanceDisciplineTab />}
      {subTab === "incidents" && <IncidentsActingBenefitsTab />}
      {subTab === "payroll" && <PayrollTab />}
      {subTab === "exit" && <ExitClearanceTab />}
    </div>
  );
}

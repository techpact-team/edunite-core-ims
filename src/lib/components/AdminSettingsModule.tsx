import { useState } from "react";
import { useIMS } from "../ims-context";
import { ShieldCheck, AlertTriangle } from "lucide-react";
import { PageHeader, InfoCallout, SubTabs } from "./ui-primitives";
import { SETTINGS_TABS } from "./admin/shared";
import { OrgSettingsPanel } from "./admin/OrgSettingsPanel";
import { EmployeeIdPanel } from "./admin/EmployeeIdPanel";
import { UserManagementPanel } from "./admin/UserManagementPanel";
import { DepartmentPanel } from "./admin/DepartmentPanel";
import { RolesPanel } from "./admin/RolesPanel";
import { EmailTemplatesPanel, EmailLogPanel } from "./admin/EmailPanels";
import { AdminAuditPanel } from "./admin/AdminAuditPanel";
import { MasterWorkflowSettingsPanel } from "./admin/MasterWorkflowSettingsPanel";

export function AdminSettingsModule() {
  const { currentUser } = useIMS();
  const [tab, setTab] = useState<string>("org");

  if (currentUser.role !== "system_admin") {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Settings & Administration"
          description="System administration centre — restricted to Superadmin."
          icon={ShieldCheck}
        />
        <InfoCallout tone="danger" icon={AlertTriangle}>
          Access denied. Only the Lead Administrator (Superadmin) may access the Settings &
          Administration centre. Technical administration is kept separate from business approval
          authority.
        </InfoCallout>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings & Administration"
        description="Superadmin control centre — organisation profile, staff IDs, user accounts, departments, roles, permissions and email notifications."
        icon={ShieldCheck}
      />
      <SubTabs tabs={SETTINGS_TABS} active={tab} onChange={setTab} />
      {tab === "org" && <OrgSettingsPanel />}
      {tab === "emp-id" && <EmployeeIdPanel />}
      {tab === "users" && <UserManagementPanel />}
      {tab === "departments" && <DepartmentPanel />}
      {tab === "roles" && <RolesPanel />}
      {tab === "workflow" && <MasterWorkflowSettingsPanel selectedEntity="ALL" />}
      {tab === "email-templates" && <EmailTemplatesPanel />}
      {tab === "email-log" && <EmailLogPanel />}
      {tab === "admin-audit" && <AdminAuditPanel />}
    </div>
  );
}

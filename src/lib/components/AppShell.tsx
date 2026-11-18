import { useState, useEffect } from "react";
import { IMSProvider, useIMS } from "../ims-context";
import { IMSNavbar } from "./Navigation";
import { EmployeeSelfService } from "./EmployeeSelfService";
import { HRModule } from "./HRModule";
import { FinanceModule } from "./FinanceModule";
import { OperationsModule } from "./OperationsModule";
import { GovernanceAndReports } from "./GovernanceAndReports";
import { ExecutiveDashboard } from "./ExecutiveDashboard";
import { AdminSettingsModule } from "./AdminSettingsModule";
import { SuperAdminDashboard } from "./superadmin/SuperAdminDashboard";
import { MyTasksView } from "./workflow/MyTasksView";
import { EMISWorkflowsDashboard } from "./EMISWorkflowsDashboard";
import { ComplianceAuditView } from "./workflow/compliance/ComplianceAuditView";
import { AuthSync, defaultTabForRole } from "./AuthSync";
import type { LegalEntityId } from "../types/master-workflow";

export function IMSAppShell() {
  return (
    <IMSProvider>
      <ShellWithAuth />
    </IMSProvider>
  );
}

function ShellWithAuth() {
  const { currentUser } = useIMS();
  const [activeTab, setActiveTab] = useState<string>(() => defaultTabForRole(currentUser.role));
  const [selectedEntity, setSelectedEntity] = useState<LegalEntityId | "ALL">("ALL");

  useEffect(() => {
    setActiveTab((prev) => {
      if (prev === "dashboard" && currentUser.role !== "executive_director") {
        return defaultTabForRole(currentUser.role);
      }
      return prev;
    });
  }, [currentUser.id, currentUser.role]);

  return (
    <>
      <AuthSync onResolved={(tab) => setActiveTab(tab)} />
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <IMSNavbar activeTab={activeTab} setActiveTab={setActiveTab} />

        <main className="flex-1 w-full min-w-0">
          <div className="max-w-[1280px] mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
            {activeTab === "super-admin" && <SuperAdminDashboard />}
            {activeTab === "dashboard" && (
              <ExecutiveDashboard onNavigate={(t: string) => setActiveTab(t)} />
            )}
            {activeTab === "emis-workflows" && (
              <EMISWorkflowsDashboard onNavigate={(t: string) => setActiveTab(t)} />
            )}
            {activeTab === "my-tasks" && (
              <MyTasksView
                selectedEntity={selectedEntity}
                onNavigate={(t: string) => setActiveTab(t)}
              />
            )}
            {activeTab === "self-service" && <EmployeeSelfService />}
            {activeTab === "policies" && <GovernanceAndReports view="policies" />}
            {activeTab === "hr-module" && <HRModule />}
            {activeTab === "finance-module" && <FinanceModule selectedEntity={selectedEntity} />}
            {activeTab === "procurement" && (
              <OperationsModule defaultSection="procurement" selectedEntity={selectedEntity} />
            )}
            {activeTab === "grants-assets" && <OperationsModule defaultSection="grants-assets" />}
            {activeTab === "departments" && <GovernanceAndReports view="departments" />}
            {activeTab === "forms" && <GovernanceAndReports view="forms" />}
            {activeTab === "audit-logs" && (
              <div className="space-y-6">
                <ComplianceAuditView selectedEntity={selectedEntity} />
                <GovernanceAndReports view="audit" />
              </div>
            )}
            {activeTab === "notifications" && <GovernanceAndReports view="notifications" />}
            {activeTab === "admin-settings" && <AdminSettingsModule />}
          </div>
        </main>

        <footer className="border-t border-border bg-card py-3 sm:py-4">
          <div className="max-w-[1280px] mx-auto px-3 sm:px-6 flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-1.5 text-[11px] text-muted-foreground text-center">
            <span>© {new Date().getFullYear()} Edunite2Serve — Enterprise for Wholeness</span>
            <span>Integrated Management System</span>
          </div>
        </footer>
      </div>
    </>
  );
}

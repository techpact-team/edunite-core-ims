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
            {/* Super Admin & Administrative Applications */}
            {(activeTab === "super-admin" ||
              activeTab === "admin-users" ||
              activeTab === "admin-org" ||
              activeTab === "admin-invitations" ||
              activeTab === "admin-workflows" ||
              activeTab === "admin-security" ||
              activeTab === "admin-maintenance" ||
              activeTab === "admin-settings" ||
              activeTab === "admin-departments") && (
              <SuperAdminDashboard
                activeModuleTab={
                  activeTab === "admin-users"
                    ? "users"
                    : activeTab === "admin-org"
                      ? "rbac"
                      : activeTab === "admin-invitations"
                        ? "invitations"
                        : activeTab === "admin-workflows"
                          ? "workflows"
                          : activeTab === "admin-security"
                            ? "audit"
                            : activeTab === "admin-maintenance"
                              ? "maintenance"
                              : activeTab === "admin-settings"
                                ? "settings"
                                : activeTab === "admin-departments"
                                  ? "departments"
                                  : undefined
                }
                onNavigateModule={(tabId) => {
                  const map: Record<string, string> = {
                    overview: "super-admin",
                    users: "admin-users",
                    departments: "admin-departments",
                    rbac: "admin-org",
                    invitations: "admin-invitations",
                    audit: "admin-security",
                    settings: "admin-settings",
                    workflows: "admin-workflows",
                    maintenance: "admin-maintenance",
                  };
                  setActiveTab(map[tabId] ?? "super-admin");
                }}
              />
            )}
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

import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { IMSProvider, useIMS } from "../ims-context";
import { IMSNavbar } from "./Navigation";
import { EmployeeSelfService } from "./EmployeeSelfService";
import { HRModule } from "./HRModule";
import { HRAttendanceSection } from "./hr/HRAttendanceSection";
import { HRStaffRoster } from "./hr/HRStaffRoster";
import { HRWorkspace } from "./HRWorkspace";
import type { UserRole } from "../ims-types";
import { FinanceDashboard } from "./FinanceDashboard";
import { MEALModule } from "./MEALModule";
import { MEALLeadDashboard } from "./MEALLeadDashboard";
import { OperationsModule } from "./OperationsModule";
import { GovernanceAndReports } from "./GovernanceAndReports";
// The legacy generic ExecutiveDashboard (which greeted the signed-in user by
// first name and leaned on demo personas) has been retired in favour of the
// role-scoped ExecutiveDepartmentDashboard below. It is no longer imported.
import { AdminSettingsModule } from "./AdminSettingsModule";
import { SuperAdminDashboard } from "./superadmin/SuperAdminDashboard";
import { SuperAdminSetupPage } from "./SuperAdminSetupPage";
import { MyTasksView } from "./workflow/MyTasksView";
import { EMISWorkflowsDashboard } from "./EMISWorkflowsDashboard";
import { ComplianceAuditView } from "./workflow/compliance/ComplianceAuditView";
import { AuthSync, defaultTabForRole } from "./AuthSync";
import type { LegalEntityId } from "../types/master-workflow";
import { ReportingHub } from "./ReportingHub";
import { ExecutiveDepartmentDashboard } from "./ExecutiveDepartmentDashboard";
import {
  ExecutiveFinancialPanel,
  ExecutiveProcurementPanel,
  ExecutivePersonnelPanel,
} from "./exec-lead/ExecutiveDecisionPanels";
import { PersonalAssistantDashboard } from "./PersonalAssistantDashboard";
import { VlcLeadDashboard } from "./VlcLeadDashboard";
import { StaffDashboard, type StaffTab } from "./staff/StaffDashboard";
import { DepartmentalPerformance } from "./DepartmentalPerformance";
import { CrossDepartmentCoordination } from "./CrossDepartmentCoordination";

export function IMSAppShell() {
  return (
    <IMSProvider>
      <ShellWithAuth />
    </IMSProvider>
  );
}

function ShellWithAuth() {
  const { currentUser } = useIMS();
  const [activeTab, setActiveTab] = useState<string>("staff-dashboard");
  const [role, setRole] = useState<UserRole>("employee");
  const [activeStaffSection, setActiveStaffSection] = useState<StaffTab | undefined>(undefined);
  const resolveTab = (tab: string, resolvedRole: UserRole) => {
    setRole(resolvedRole);
    setActiveTab(tab);
  };
  const [selectedEntity, setSelectedEntity] = useState<LegalEntityId | "ALL">("ALL");
  const [authEmail, setAuthEmail] = useState<string>("");
  const [staffSection, setStaffSection] = useState<StaffTab>("overview");

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active && data.user?.email) {
        setAuthEmail(data.user.email);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setActiveTab((prev) => {
      if (
        !prev ||
        prev === "dashboard" ||
        (prev.startsWith("exec-") &&
          currentUser.role !== "executive_director" &&
          (role as string) !== "executive-dashboard")
      ) {
        return defaultTabForRole(currentUser.role || role);
      }
      return prev;
    });
  }, [currentUser.id, currentUser.role, role]);

  // Gate executive dashboard access: only executive_director / board may
  // render the ExecutiveDepartmentDashboard. Any other role that somehow
  // lands on an exec-* tab is redirected to their correct landing tab.
  useEffect(() => {
    // The database-driven role for an Executive Lead is the dashboard_key
    // "executive-dashboard" (set by the auto-assignment migrations), not the
    // app_role enum value "executive_director". Accept both so the executive
    // sections are not blanked out by this guard.
    const r = role as string;
    if (
      activeTab.startsWith("exec-") &&
      r !== "executive_director" &&
      r !== "board" &&
      r !== "system_admin" &&
      r !== "platform_admin" &&
      r !== "executive-dashboard"
    ) {
      setActiveTab(defaultTabForRole(role));
    }
  }, [activeTab, role]);

  if (activeTab === "superadmin-setup") {
    return (
      <>
        <AuthSync onResolved={resolveTab} />
        <SuperAdminSetupPage
          userEmail={authEmail || currentUser.email}
          onActivated={() => resolveTab("super-admin", "system_admin")}
          onAlreadyDone={() => setActiveTab(defaultTabForRole(currentUser.role))}
        />
      </>
    );
  }

  return (
    <>
      <AuthSync onResolved={resolveTab} />
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <IMSNavbar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          role={role}
          activeStaffSection={staffSection}
          onNavigateStaffSection={setStaffSection}
        />

        <main className="flex-1 w-full min-w-0">
          <div className="max-w-[1280px] mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
            {/* Super Admin & Administrative Applications */}
            {(role === "system_admin" || role === "platform_admin") &&
              (activeTab === "super-admin" ||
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

            {/* Operational Dashboards for Assigned Staff Roles */}
            {(() => {
              const r = role as string;
              const isExecLead =
                r === "executive_director" || r === "board" || r === "executive-dashboard";
              return isExecLead &&
                (activeTab === "exec-overview" ||
                  activeTab === "exec-leads" ||
                  activeTab === "exec-reports" ||
                  activeTab === "exec-tasks" ||
                  activeTab === "exec-escalations" ||
                  activeTab === "exec-org-reports" ||
                  activeTab === "executive-dashboard") ? (
                <ExecutiveDepartmentDashboard
                  activeSection={
                    activeTab === "exec-leads"
                      ? "departments"
                      : activeTab === "exec-reports"
                        ? "submissions"
                        : activeTab === "exec-tasks"
                          ? "tasks"
                          : activeTab === "exec-escalations"
                            ? "escalations"
                            : activeTab === "exec-org-reports"
                              ? "org-reports"
                              : "overview"
                  }
                  onSectionChange={(sec) => {
                    const map: Record<string, string> = {
                      overview: "exec-overview",
                      departments: "exec-leads",
                      submissions: "exec-reports",
                      tasks: "exec-tasks",
                      escalations: "exec-escalations",
                      "org-reports": "exec-org-reports",
                    };
                    setActiveTab(map[sec] ?? "exec-overview");
                  }}
                />
              ) : null;
            })()}
            {/* Executive Lead cross-organisational decision panels —
                Finance approvals, Procurement & quotations, Personnel & HR.
                The Executive Lead oversees the whole organisation, so these
                panels surface the decisions that rest with the ED under the
                approved authority matrix, alongside the departmental reports
                above. */}
            {(() => {
              const r = role as string;
              const isExecLead =
                r === "executive_director" ||
                r === "board" ||
                r === "executive-dashboard";
              if (!isExecLead) return null;
              if (activeTab === "exec-finance") return <ExecutiveFinancialPanel />;
              if (activeTab === "exec-procurement") return <ExecutiveProcurementPanel />;
              if (activeTab === "exec-personnel") return <ExecutivePersonnelPanel />;
              return null;
            })()}
            {/* Operations Dashboard (formerly OperationsModule) */}
            {(activeTab === "operations" || activeTab === "dashboard") && (
              <OperationsModule defaultSection="procurement" selectedEntity={selectedEntity} />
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
            {activeTab === "pa-dashboard" && <PersonalAssistantDashboard />}
            {activeTab === "vlc-lead" && <VlcLeadDashboard />}
            {(activeTab === "staff-dashboard" ||
              activeTab === "staff-attendance" ||
              activeTab === "staff-sow") && (
              <StaffDashboard activeSection={staffSection} onSectionChange={setStaffSection} />
            )}
            {activeTab === "policies" && <GovernanceAndReports view="policies" />}
            {(activeTab === "hr-module" || activeTab.startsWith("hr-")) && (
              <HRModule
                activeSubTab={
                  activeTab === "hr-people"
                    ? "people"
                    : activeTab === "hr-leave"
                      ? "leave"
                      : activeTab === "hr-attendance"
                        ? "attendance"
                        : activeTab === "hr-reporting"
                          ? "reporting"
                          : "overview"
                }
                onSubTabChange={(subTab: string) => {
                  setActiveTab(subTab === "overview" ? "hr-overview" : `hr-${subTab}`);
                }}
              />
            )}
            {activeTab === "hr-attendance" && <HRAttendanceSection />}
            {activeTab === "hr-people" && <HRStaffRoster />}
            {activeTab === "hr-workspace" && <HRWorkspace />}
            {(activeTab === "finance-module" || activeTab.startsWith("finance-")) && (
              <FinanceDashboard
                selectedEntity={selectedEntity}
                activeSubTab={
                  activeTab === "finance-requests"
                    ? "requests"
                    : activeTab === "finance-approvals"
                      ? "approvals"
                      : activeTab === "finance-payments"
                        ? "payments"
                        : activeTab === "finance-records"
                          ? "records"
                          : activeTab === "finance-create" || activeTab === "finance-new-request"
                            ? "create"
                            : "overview"
                }
                onSubTabChange={(subTab) => {
                  setActiveTab(subTab === "overview" ? "finance-overview" : `finance-${subTab}`);
                }}
              />
            )}
            {activeTab === "meal-module" && <MEALModule />}
            {activeTab === "meal-lead" && <MEALLeadDashboard />}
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
            {activeTab === "reporting" && <ReportingHub />}
            {activeTab === "dept-performance" && <DepartmentalPerformance scope="org" />}
            {activeTab === "cross-dept" && <CrossDepartmentCoordination />}

            {/* Universal Fallback: If an unrecognized tab is requested, render a clean
                helpful message and redirect to the staff-dashboard instead of showing a blank screen */}
            {activeTab !== "superadmin-setup" &&
              !activeTab.startsWith("admin-") &&
              activeTab !== "super-admin" &&
              !activeTab.startsWith("exec-") &&
              activeTab !== "executive-dashboard" &&
              activeTab !== "operations" &&
              activeTab !== "dashboard" &&
              activeTab !== "emis-workflows" &&
              activeTab !== "my-tasks" &&
              activeTab !== "self-service" &&
              activeTab !== "pa-dashboard" &&
              activeTab !== "vlc-lead" &&
              activeTab !== "staff-dashboard" &&
              activeTab !== "staff-attendance" &&
              activeTab !== "staff-sow" &&
              activeTab !== "policies" &&
              !activeTab.startsWith("hr-") &&
              activeTab !== "hr-module" &&
              activeTab !== "hr-workspace" &&
              !activeTab.startsWith("finance-") &&
              activeTab !== "finance-module" &&
              activeTab !== "meal-module" &&
              activeTab !== "meal-lead" &&
              activeTab !== "procurement" &&
              activeTab !== "grants-assets" &&
              activeTab !== "departments" &&
              activeTab !== "forms" &&
              activeTab !== "audit-logs" &&
              activeTab !== "notifications" &&
              activeTab !== "reporting" &&
              activeTab !== "dept-performance" &&
              activeTab !== "cross-dept" && (
                <div className="bg-card border border-border rounded-xl p-8 text-center space-y-4">
                  <h3 className="text-lg font-bold text-foreground">Workspace Not Found</h3>
                  <p className="text-sm text-muted-foreground">
                    The requested view (&ldquo;{activeTab}&rdquo;) is not available.
                  </p>
                  <button
                    onClick={() => setActiveTab(defaultTabForRole(role))}
                    className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    Go to Your Dashboard
                  </button>
                </div>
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

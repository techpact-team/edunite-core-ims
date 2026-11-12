import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { IMSProvider, useIMS } from "../ims-context";
import { RoleSwitcherBar, IMSNavbar } from "./Navigation";
import { EmployeeSelfService } from "./EmployeeSelfService";
import { HRModule } from "./HRModule";
import { FinanceModule } from "./FinanceModule";
import { OperationsModule } from "./OperationsModule";
import { GovernanceAndReports } from "./GovernanceAndReports";
import { ExecutiveDashboard } from "./ExecutiveDashboard";
import { AdminSettingsModule } from "./AdminSettingsModule";
import { MyTasksView } from "./workflow/MyTasksView";
import { ComplianceAuditView } from "./workflow/compliance/ComplianceAuditView";
import { AuthSync, defaultTabForRole } from "./AuthSync";
import { LEGAL_ENTITIES, type LegalEntityId } from "../types/master-workflow";
import { LogOut, Building2 } from "lucide-react";

function SignOutButton() {
  const navigate = useNavigate();
  const { currentUser } = useIMS();
  return (
    <button
      onClick={async () => {
        await supabase.auth.signOut();
        toast.info("Signed out.");
        navigate({ to: "/auth" });
      }}
      className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground border border-border rounded px-2.5 py-1 hover:bg-accent transition-colors"
      title={`Sign out ${currentUser.name}`}
    >
      <LogOut className="w-3 h-3" />
      Sign out
    </button>
  );
}

function Shell() {
  const { currentUser } = useIMS();
  const [activeTab, setActiveTab] = useState<string>(() => defaultTabForRole(currentUser.role));
  const [selectedEntity, setSelectedEntity] = useState<LegalEntityId | "ALL">("ALL");

  // Role-based dashboard redirection: when the authenticated persona resolves
  // (via AuthSync) or the persona is switched, land on the correct dashboard.
  useEffect(() => {
    setActiveTab((prev) => {
      // Only auto-redirect on the very first resolution; once the user has
      // navigated manually we respect their choice.
      if (prev === "dashboard" && currentUser.role !== "executive_director") {
        return defaultTabForRole(currentUser.role);
      }
      return prev;
    });
  }, [currentUser.id, currentUser.role]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <RoleSwitcherBar />
      <IMSNavbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 w-full lg:pl-60">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Legal entity selector — multi-entity support (Malawi + US) */}
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-muted-foreground" />
              <label
                htmlFor="entity-select"
                className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide"
              >
                Legal Entity
              </label>
              <select
                id="entity-select"
                value={selectedEntity}
                onChange={(e) => setSelectedEntity(e.target.value as LegalEntityId | "ALL")}
                className="text-xs border border-border rounded-md bg-card px-2.5 py-1.5 text-foreground focus:ring-1 focus:ring-ring focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Entities</option>
                {LEGAL_ENTITIES.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} ({e.defaultCurrency})
                  </option>
                ))}
              </select>
            </div>
            <SignOutButton />
          </div>
          {activeTab === "dashboard" && <ExecutiveDashboard onNavigate={(t) => setActiveTab(t)} />}
          {activeTab === "my-tasks" && (
            <MyTasksView selectedEntity={selectedEntity} onNavigate={(t) => setActiveTab(t)} />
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

      <footer className="lg:pl-60 border-t border-border bg-card py-4">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span>
            © {new Date().getFullYear()} Edunite2Serve — Enterprise for Wholeness. All Rights
            Reserved.
          </span>
          <span className="font-mono">
            Integrated Management System (IMS) · Secure Multi-Tier RBAC
          </span>
        </div>
      </footer>
    </div>
  );
}

export function IMSAppShell() {
  return (
    <IMSProvider>
      <AuthSync />
      <Shell />
    </IMSProvider>
  );
}

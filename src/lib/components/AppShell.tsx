import { useState } from "react";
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
import { LogOut } from "lucide-react";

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
  const [activeTab, setActiveTab] = useState<string>("dashboard");

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <RoleSwitcherBar />
      <IMSNavbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 w-full lg:pl-60">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 space-y-5">
          <div className="flex justify-end">
            <SignOutButton />
          </div>
          {activeTab === "dashboard" && <ExecutiveDashboard onNavigate={(t) => setActiveTab(t)} />}
          {activeTab === "self-service" && <EmployeeSelfService />}
          {activeTab === "policies" && <GovernanceAndReports view="policies" />}
          {activeTab === "hr-module" && <HRModule />}
          {activeTab === "finance-module" && <FinanceModule />}
          {activeTab === "procurement" && <OperationsModule defaultSection="procurement" />}
          {activeTab === "grants-assets" && <OperationsModule defaultSection="grants-assets" />}
          {activeTab === "departments" && <GovernanceAndReports view="departments" />}
          {activeTab === "forms" && <GovernanceAndReports view="forms" />}
          {activeTab === "audit-logs" && <GovernanceAndReports view="audit" />}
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
      <Shell />
    </IMSProvider>
  );
}

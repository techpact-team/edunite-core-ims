import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { IMSProvider } from "../lib/ims-context";
import { RoleSwitcherBar, IMSNavbar } from "../lib/components/Navigation";
import { EmployeeSelfService } from "../lib/components/EmployeeSelfService";
import { HRModule } from "../lib/components/HRModule";
import { FinanceModule } from "../lib/components/FinanceModule";
import { OperationsModule } from "../lib/components/OperationsModule";
import { GovernanceAndReports } from "../lib/components/GovernanceAndReports";
import { ExecutiveDashboard } from "../lib/components/ExecutiveDashboard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Edunite2Serve IMS | Integrated Management System" },
      {
        name: "description",
        content:
          "Enterprise Management Platform for Edunite2Serve — HR, Finance, Procurement, Grants, Assets, and Compliance.",
      },
      { property: "og:title", content: "Edunite2Serve IMS" },
      {
        property: "og:description",
        content: "Integrated Management System - Enterprise for Wholeness",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function IMSAppShell() {
  const [activeTab, setActiveTab] = useState<string>("dashboard");

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <RoleSwitcherBar />
      <IMSNavbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 w-full lg:pl-60">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 space-y-5">
          {activeTab === "dashboard" && (
            <ExecutiveDashboard onNavigate={(t) => setActiveTab(t)} />
          )}
          {activeTab === "self-service" && <EmployeeSelfService />}
          {activeTab === "policies" && <GovernanceAndReports view="policies" />}
          {activeTab === "hr-module" && <HRModule />}
          {activeTab === "finance-module" && <FinanceModule />}
          {activeTab === "procurement" && (
            <OperationsModule defaultSection="procurement" />
          )}
          {activeTab === "grants-assets" && (
            <OperationsModule defaultSection="grants-assets" />
          )}
          {activeTab === "departments" && (
            <GovernanceAndReports view="departments" />
          )}
          {activeTab === "forms" && <GovernanceAndReports view="forms" />}
          {activeTab === "audit-logs" && (
            <GovernanceAndReports view="audit" />
          )}
          {activeTab === "notifications" && (
            <GovernanceAndReports view="notifications" />
          )}
        </div>
      </main>

      <footer className="lg:pl-60 border-t border-border bg-card py-4">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span>
            © {new Date().getFullYear()} Edunite2Serve — Enterprise for
            Wholeness. All Rights Reserved.
          </span>
          <span className="font-mono">
            Integrated Management System (IMS) · Secure Multi-Tier RBAC
          </span>
        </div>
      </footer>
    </div>
  );
}

function Index() {
  return (
    <IMSProvider>
      <IMSAppShell />
    </IMSProvider>
  );
}
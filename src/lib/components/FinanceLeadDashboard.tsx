/**
 * FinanceLeadDashboard — the Finance Lead / CFO Dashboard shell.
 *
 * Four applications per the spec:
 *   1. Requisitions           2. Finance Manager Tasks
 *   3. Executive Submissions  4. Invoices
 *
 * Driven entirely by live EMIS records (cross-dept requisitions routed to
 * FINANCE + staff_tasks). A failed query shows an error, never a misleading
 * zero. Reuses the existing EMIS architecture — no duplicate finance system.
 */
import { useState, useCallback, useEffect } from "react";
import {
  loadFinanceWorkspace,
  type FinanceWorkspaceData,
  FinanceHeader,
  FinanceErrorBanner,
} from "./finance-lead/FinanceShared";
import { FinanceOverview } from "./finance-lead/FinanceOverview";
import { FinanceRequisitions } from "./finance-lead/FinanceRequisitions";
import { FinanceManagerTasks } from "./finance-lead/FinanceManagerTasks";
import { FinanceExecutiveSubmissions } from "./finance-lead/FinanceExecutiveSubmissions";
import { FinanceInvoices } from "./finance-lead/FinanceInvoices";
import { financeViewFromTab, financeTabFromView, type FinanceViewId } from "./finance-apps";

export interface FinanceLeadDashboardProps {
  activeSection?: FinanceViewId;
  onSectionChange?: (view: FinanceViewId) => void;
}

export function FinanceLeadDashboard({
  activeSection,
  onSectionChange,
}: FinanceLeadDashboardProps = {}) {
  const [internalView, setInternalView] = useState<FinanceViewId>("overview");
  const view = activeSection ?? internalView;
  const setView = useCallback(
    (v: FinanceViewId) => {
      setInternalView(v);
      onSectionChange?.(v);
    },
    [onSectionChange],
  );

  const [data, setData] = useState<FinanceWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const ws = await loadFinanceWorkspace();
      setData(ws);
    } catch (err) {
      setData(null);
      setError(
        err && typeof err === "object" && "message" in err
          ? String((err as { message: string }).message)
          : "Could not load Finance dashboard data.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const refresh = () => {
    setRefreshing(true);
    void load();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-sm text-muted-foreground">
        Loading Finance Dashboard…
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <FinanceHeader
          title="Finance Lead"
          description="Edunite2Serve Finance & Accounts"
          onRefresh={refresh}
          refreshing={refreshing}
        />
        <FinanceErrorBanner error={error ?? "Unknown error"} />
      </div>
    );
  }

  const nav = (v: FinanceViewId) => setView(v);

  return (
    <div className="space-y-5">
      {view === "overview" && <FinanceOverview data={data} onNavigate={nav} />}
      {view === "requisitions" && (
        <FinanceRequisitions
          data={data}
          onNavigate={nav}
          onRefresh={refresh}
          refreshing={refreshing}
        />
      )}
      {view === "manager-tasks" && (
        <FinanceManagerTasks
          data={data}
          onNavigate={nav}
          onRefresh={refresh}
          refreshing={refreshing}
        />
      )}
      {view === "exec-submissions" && (
        <FinanceExecutiveSubmissions
          data={data}
          onNavigate={nav}
          onRefresh={refresh}
          refreshing={refreshing}
        />
      )}
      {view === "invoices" && (
        <FinanceInvoices data={data} onNavigate={nav} onRefresh={refresh} refreshing={refreshing} />
      )}
    </div>
  );
}

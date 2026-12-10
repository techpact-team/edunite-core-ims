/**
 * HRLeadDashboard — the HR Lead Dashboard shell.
 *
 * Six applications per the spec:
 *   1. Overview  2. Attendance  3. Leave Requests
 *   4. Forms & Evaluations  5. Staff Grievances  6. Messages
 *
 * Driven entirely by live EMIS records. A failed query shows an error, never
 * a misleading zero. Preserves the existing EMIS architecture and Executive
 * Director Dashboard.
 */
import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { HRHeader, HRErrorBanner, loadHRWorkspace, type HRWorkspaceData } from "./hrShared";
import { HROverview } from "./HROverview";
import { HRAttendance } from "./HRAttendance";
import { HRLeaveRequests } from "./HRLeaveRequests";
import { HRForms } from "./HRForms";
import { HRGrievances } from "./HRGrievances";
import { HRMessages } from "./HRMessages";
import { HREmployeeRecords } from "./HREmployeeRecords";
import { HRLeaveBalances } from "./HRLeaveBalances";
import { HRPerformance } from "./HRPerformance";
import { HROnboarding } from "./HROnboarding";
import { HRExit } from "./HRExit";
import { HRTraining } from "./HRTraining";
import { HRRecruitment } from "./HRRecruitment";
import { hrViewFromTab, hrTabFromView, type HRViewId } from "../hr-apps";

export interface HRLeadDashboardProps {
  activeSection?: HRViewId;
  onSectionChange?: (view: HRViewId) => void;
}

export function HRLeadDashboard({ activeSection, onSectionChange }: HRLeadDashboardProps = {}) {
  const [internalView, setInternalView] = useState<HRViewId>("overview");
  const view = activeSection ?? internalView;
  const setView = useCallback(
    (v: HRViewId) => {
      setInternalView(v);
      onSectionChange?.(v);
    },
    [onSectionChange],
  );

  const [data, setData] = useState<HRWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const ws = await loadHRWorkspace();
      setData(ws);
    } catch (err) {
      setData(null);
      setError(
        err && typeof err === "object" && "message" in err
          ? String((err as { message: string }).message)
          : "Could not load HR dashboard data.",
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
        Loading HR Dashboard…
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <HRHeader
          title="HR & People"
          description="Edunite2Serve human resources"
          onRefresh={refresh}
          refreshing={refreshing}
        />
        <HRErrorBanner error={error ?? "Unknown error"} />
      </div>
    );
  }

  const nav = (v: HRViewId) => setView(v);

  return (
    <div className="space-y-5">
      {view === "overview" && <HROverview data={data} onNavigate={nav} />}
      {view === "attendance" && (
        <HRAttendance data={data} onNavigate={nav} onRefresh={refresh} refreshing={refreshing} />
      )}
      {view === "leave" && (
        <HRLeaveRequests data={data} onNavigate={nav} onRefresh={refresh} refreshing={refreshing} />
      )}
      {view === "forms" && (
        <HRForms data={data} onNavigate={nav} onRefresh={refresh} refreshing={refreshing} />
      )}
      {view === "grievances" && (
        <HRGrievances data={data} onNavigate={nav} onRefresh={refresh} refreshing={refreshing} />
      )}
      {view === "messages" && <HRMessages />}
      {view === "employees" && (
        <HREmployeeRecords
          data={data}
          onNavigate={nav}
          onRefresh={refresh}
          refreshing={refreshing}
        />
      )}
      {view === "leave-balances" && (
        <HRLeaveBalances data={data} onNavigate={nav} onRefresh={refresh} refreshing={refreshing} />
      )}
      {view === "performance" && (
        <HRPerformance data={data} onNavigate={nav} onRefresh={refresh} refreshing={refreshing} />
      )}
      {view === "onboarding" && (
        <HROnboarding data={data} onNavigate={nav} onRefresh={refresh} refreshing={refreshing} />
      )}
      {view === "exit" && (
        <HRExit data={data} onNavigate={nav} onRefresh={refresh} refreshing={refreshing} />
      )}
      {view === "training" && (
        <HRTraining data={data} onNavigate={nav} onRefresh={refresh} refreshing={refreshing} />
      )}
      {view === "recruitment" && (
        <HRRecruitment data={data} onNavigate={nav} onRefresh={refresh} refreshing={refreshing} />
      )}
    </div>
  );
}

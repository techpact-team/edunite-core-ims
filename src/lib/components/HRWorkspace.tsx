import { useState, useEffect, useCallback, useRef } from "react";
import { Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, SubTabs, SecondaryButton } from "./ui-primitives";
import { StaffVerification } from "./hr/StaffVerification";
import { loadWorkspace, errorMessage, today, type Save, type Workspace } from "./hr/workspace";
import { Records, Activities, Attendance, HRRequestsPanel } from "./hr/Registers";
import { LeavePanel } from "./hr/LeavePanel";
import { FormsPanel } from "./hr/FormsPanel";
import { Reports } from "./hr/Reports";
import { HRAttendanceAdminPanel } from "./hr/HRAttendanceAdminPanel";
import { HRReportingTab } from "./hr/HRReportingTab";
import { QrManagementPanel } from "./superadmin/QrManagementPanel";
export function HRWorkspace({
  activeSection,
  onSectionChange,
}: {
  activeSection?: string;
  onSectionChange?: (section: string) => void;
} = {}) {
  return (
    <StaffVerification>
      <Dashboard
        {...(activeSection ? { activeSection } : {})}
        {...(onSectionChange ? { onSectionChange } : {})}
      />
    </StaffVerification>
  );
}
function Dashboard({
  activeSection,
  onSectionChange,
}: {
  activeSection?: string;
  onSectionChange?: (section: string) => void;
}) {
  const [data, setData] = useState<Workspace | null>(null),
    [tab, setTab] = useState(() => {
      if (activeSection === "people") return "records";
      if (activeSection === "reporting") return "report-to-exec";
      if (activeSection && activeSection !== "overview" && activeSection !== "workspace") {
        return activeSection;
      }
      return "";
    }),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!activeSection || activeSection === "workspace") return;
    const mapped =
      activeSection === "people"
        ? "records"
        : activeSection === "reporting"
          ? "report-to-exec"
          : activeSection === "overview"
            ? ""
            : activeSection;
    setTab(mapped);
  }, [activeSection]);
  const saving = useRef(false);
  const refresh = useCallback(async () => {
    setError("");
    try {
      setData(await loadWorkspace());
    } catch (err) {
      setData(null);
      setError(errorMessage(err));
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const save: Save = async (action, payload) => {
    if (saving.current) return false;
    saving.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await (
        supabase.rpc as unknown as (
          fn: string,
          args: Record<string, unknown>,
        ) => Promise<{ error: unknown }>
      )("emis_hr_save", {
        p_action: action,
        p_data: payload,
      });
      if (result.error) throw result.error;
      await refresh();
      setNotice("Saved.");
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  const manager = data?.staff.some((s) => s.managed);
  const tabs = [
    ...(manager ? [{ id: "records", label: "Staff records" }] : []),
    { id: "leave", label: "Leave requests" },
    { id: "hr-requests", label: "HR requests" },
    ...(manager
      ? [
          { id: "attendance", label: "Attendance" },
          { id: "qr-sites", label: "QR attendance sites" },
          { id: "activities", label: "Employment activities" },
        ]
      : []),
    { id: "forms", label: "HR forms" },
    ...(manager
      ? [
          { id: "reports", label: "Reports" },
          { id: "report-to-exec", label: "Report to Executive" },
        ]
      : []),
  ];
  const active = tabs.some((t) => t.id === tab) ? tab : tabs[0]!.id;
  const reminders =
    data?.activities.filter((a) => !a.completed_at && a.due && a.due <= today()) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader
        title="HR & People"
        description={data?.staff.find((s) => s.id === data.actor)?.name ?? ""}
        icon={Users}
        actions={
          <SecondaryButton onClick={() => void refresh()} disabled={busy}>
            Refresh
          </SecondaryButton>
        }
      />
      {error && (
        <p role="alert" className="rounded bg-destructive/10 p-3 text-destructive">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {data ? (
        <>
          <SubTabs
            tabs={tabs}
            active={active}
            onChange={(t) => {
              setTab(t);
              setNotice("");
              setError("");
              if (onSectionChange) {
                const sec =
                  t === "records"
                    ? "people"
                    : t === "report-to-exec"
                      ? "reporting"
                      : t === "leave" || t === "attendance"
                        ? t
                        : "workspace";
                onSectionChange(sec);
              }
            }}
          />
          {reminders.length > 0 && (
            <button
              className="text-sm font-semibold text-amber-800 underline"
              onClick={() => setTab("activities")}
            >
              {reminders.length} pending HR {reminders.length === 1 ? "action is" : "actions are"}{" "}
              due
            </button>
          )}
          <fieldset disabled={busy} className="min-w-0">
            {active === "records" && <Records data={data} save={save} />}
            {active === "activities" && <Activities data={data} save={save} />}
            {active === "attendance" && <HRAttendanceAdminPanel />}
            {active === "qr-sites" && <QrManagementPanel />}
            {active === "leave" && <LeavePanel data={data} save={save} />}
            {active === "hr-requests" && <HRRequestsPanel data={data} save={save} />}
            {active === "forms" && <FormsPanel data={data} save={save} />}
            {active === "reports" && <Reports data={data} />}
            {active === "report-to-exec" && <HRReportingTab />}
          </fieldset>
        </>
      ) : (
        !error && <p role="status">Loading HR records…</p>
      )}
    </div>
  );
}

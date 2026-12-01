/**
 * HRAttendanceAdminPanel — HR smart-attendance administration centre.
 *
 * Wires the existing (previously orphaned) smart-attendance RPCs into the HR
 * workspace:
 *   - attendanceHrOverviewFn       → live overview (checked-in, outside, knocked-off, exceptions)
 *   - attendanceHrReportFn          → filterable reporting by date range
 *   - attendanceConfigFn / updateAttendanceConfigFn → knock-off threshold, GPS, working hours
 *   - decideAttendanceExceptionFn   → approve / reject exception requests
 *
 * No backend changes. Reuses emis_attendance_* RPCs + RLS.
 */
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Users,
  MapPin,
  LogOut,
  ShieldAlert,
  RefreshCw,
  Download,
  Check,
  X,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import {
  attendanceHrOverviewFn,
  attendanceHrReportFn,
  attendanceConfigFn,
  updateAttendanceConfigFn,
  decideAttendanceExceptionFn,
  type HrAttendanceOverview,
  type HrAttendanceReport,
  type AttendanceConfig,
} from "@/lib/attendance-functions";
import { PageHeader, PrimaryButton, SecondaryButton } from "../ui-primitives";

function fmt(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Blantyre",
    });
  } catch {
    return iso;
  }
}

function downloadCsv(filename: string, rows: (string | number | null)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? "")}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function HRAttendanceAdminPanel() {
  const getOverview = useServerFn(attendanceHrOverviewFn);
  const getReport = useServerFn(attendanceHrReportFn);
  const getConfig = useServerFn(attendanceConfigFn);
  const saveConfig = useServerFn(updateAttendanceConfigFn);
  const decide = useServerFn(decideAttendanceExceptionFn);

  const [overview, setOverview] = useState<HrAttendanceOverview | null>(null);
  const [report, setReport] = useState<HrAttendanceReport | null>(null);
  const [config, setConfig] = useState<AttendanceConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const [ov, cfg] = await Promise.all([getOverview(), getConfig()]);
      setOverview(ov as HrAttendanceOverview);
      setConfig(cfg as AttendanceConfig);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not load HR attendance.");
    } finally {
      setLoading(false);
    }
  }

  async function runReport() {
    try {
      const r = await getReport({ data: { from: from || undefined, to: to || undefined } });
      setReport(r as HrAttendanceReport);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Report failed.");
    }
  }

  async function saveCfg(patch: Partial<AttendanceConfig>) {
    try {
      const r = await saveConfig({
        data: {
          knockOffMinutes: patch.knock_off_minutes,
          orgTimezone: patch.org_timezone,
          workingStart: patch.working_start,
          workingEnd: patch.working_end,
          enableGpsMonitoring: patch.enable_gps_monitoring,
          enableKnockOff: patch.enable_knock_off,
        },
      });
      setConfig(r as AttendanceConfig);
      toast.success("Attendance settings updated.");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not save settings.");
    }
  }

  async function decideException(id: string, approve: boolean) {
    try {
      await decide({
        data: { exceptionId: id, approve, reason: approve ? "Approved by HR" : "Rejected by HR" },
      });
      toast.success(approve ? "Exception approved." : "Exception rejected.");
      void refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not decide exception.");
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  const c = overview?.counts;
  const Stat = ({
    icon: Icon,
    label,
    value,
    tone,
  }: {
    icon: typeof Users;
    label: string;
    value: number;
    tone: string;
  }) => (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="flex items-center gap-1.5 text-muted-foreground text-xs font-semibold">
        <Icon className={`w-3.5 h-3.5 ${tone}`} /> {label}
      </div>
      <p className="text-2xl font-bold mt-1 text-foreground">{value}</p>
    </div>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Smart Attendance"
        description="Live staff attendance, knock-off monitoring, exceptions and reporting."
        actions={
          <SecondaryButton onClick={() => void refresh()} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </SecondaryButton>
        }
      />

      {error && (
        <p role="alert" className="rounded bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {/* Live overview */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Stat icon={Users} label="Checked In" value={c?.checked_in ?? 0} tone="text-emerald-600" />
        <Stat icon={MapPin} label="Outside Office" value={c?.outside ?? 0} tone="text-amber-600" />
        <Stat icon={LogOut} label="Knocked Off" value={c?.knocked_off ?? 0} tone="text-red-600" />
        <Stat
          icon={ShieldAlert}
          label="Pending Exceptions"
          value={c?.pending_exceptions ?? 0}
          tone="text-brand-orange"
        />
        <Stat icon={Users} label="Total Staff" value={c?.total_staff ?? 0} tone="text-brand" />
        <Stat
          icon={Clock}
          label="Not Checked In"
          value={c?.not_checked_in ?? 0}
          tone="text-muted-foreground"
        />
      </div>

      {/* Active sessions */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Clock className="w-4 h-4 text-brand-sky" /> Active Sessions
        </h3>
        {!overview?.active_sessions?.length ? (
          <p className="text-sm text-muted-foreground">No active attendance sessions.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground border-b border-border">
                  <th className="pb-2 pr-4 font-medium">Staff</th>
                  <th className="pb-2 pr-4 font-medium">Department</th>
                  <th className="pb-2 pr-4 font-medium">Location</th>
                  <th className="pb-2 pr-4 font-medium">Status</th>
                  <th className="pb-2 pr-4 font-medium">Check-In</th>
                  <th className="pb-2 font-medium">Outside Since</th>
                </tr>
              </thead>
              <tbody>
                {overview.active_sessions.map((s) => (
                  <tr key={s.session_id} className="border-b border-border/50 last:border-0">
                    <td className="py-2 pr-4 text-foreground">{s.staff_name ?? s.staff_id}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{s.department ?? "—"}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{s.location_name}</td>
                    <td className="py-2 pr-4">
                      <span
                        className={`font-semibold ${
                          s.status === "active"
                            ? "text-emerald-600"
                            : s.status === "outside"
                              ? "text-amber-600"
                              : "text-muted-foreground"
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-muted-foreground">{fmt(s.check_in_at)}</td>
                    <td className="py-2 text-muted-foreground">{fmt(s.absence_started_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pending exceptions */}
      {overview?.pending_exceptions?.length ? (
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-brand-orange" /> Pending Exception Requests
          </h3>
          <div className="space-y-2">
            {overview.pending_exceptions.map((e) => (
              <div
                key={e.exception_id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2 text-sm"
              >
                <div>
                  <p className="font-medium text-foreground capitalize">
                    {e.staff_name ?? e.staff_id} — {e.exception_type.replace(/_/g, " ")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {fmt(e.start_at)} → {fmt(e.end_at)}
                    {e.description ? ` · ${e.description}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <PrimaryButton
                    size="sm"
                    onClick={() => void decideException(e.exception_id, true)}
                  >
                    <Check className="w-3.5 h-3.5" /> Approve
                  </PrimaryButton>
                  <SecondaryButton
                    size="sm"
                    onClick={() => void decideException(e.exception_id, false)}
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </SecondaryButton>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Config */}
      {config && (
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <h3 className="text-sm font-semibold text-foreground">Attendance Configuration</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <CfgNumber
              label="Knock-Off Threshold (min)"
              value={config.knock_off_minutes}
              min={15}
              max={480}
              onSave={(v) => void saveCfg({ knock_off_minutes: v })}
            />
            <CfgText
              label="Working Start"
              value={config.working_start}
              onSave={(v) => void saveCfg({ working_start: v })}
            />
            <CfgText
              label="Working End"
              value={config.working_end}
              onSave={(v) => void saveCfg({ working_end: v })}
            />
            <CfgText
              label="Timezone"
              value={config.org_timezone}
              onSave={(v) => void saveCfg({ org_timezone: v })}
            />
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={config.enable_gps_monitoring}
                onChange={(e) => void saveCfg({ enable_gps_monitoring: e.target.checked })}
              />
              Enable GPS monitoring
            </label>
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={config.enable_knock_off}
                onChange={(e) => void saveCfg({ enable_knock_off: e.target.checked })}
              />
              Enable automatic knock-off
            </label>
          </div>
        </div>
      )}

      {/* Reporting */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Attendance Report</h3>
        <div className="flex flex-wrap gap-2 items-end">
          <label className="text-xs font-semibold text-foreground">
            From
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="mt-1 block h-9 rounded-lg bg-background border border-input px-2 text-sm"
            />
          </label>
          <label className="text-xs font-semibold text-foreground">
            To
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="mt-1 block h-9 rounded-lg bg-background border border-input px-2 text-sm"
            />
          </label>
          <PrimaryButton size="sm" onClick={() => void runReport()}>
            Generate
          </PrimaryButton>
          {report && (
            <SecondaryButton
              size="sm"
              onClick={() =>
                downloadCsv(`attendance_report_${from || "all"}_${to || "now"}.csv`, [
                  [
                    "Staff",
                    "Department",
                    "Location",
                    "Status",
                    "Check-In",
                    "Knock-Off",
                    "Duration (min)",
                  ],
                  ...report.sessions.map((s) => [
                    s.staff_name ?? s.staff_id,
                    s.department ?? "",
                    s.location_name,
                    s.status,
                    fmt(s.check_in_at),
                    fmt(s.knock_off_at),
                    s.duration_minutes ?? "",
                  ]),
                ])
              }
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </SecondaryButton>
          )}
        </div>
        {report && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
            <Mini label="Total Sessions" value={report.summary.total_sessions} />
            <Mini label="Knocked Off" value={report.summary.knocked_off} />
            <Mini label="Late Arrivals" value={report.summary.late_arrivals} />
            <Mini label="Approved Exceptions" value={report.summary.approved_exceptions} />
          </div>
        )}
        {report?.sessions?.length ? (
          <div className="overflow-x-auto mt-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground border-b border-border">
                  <th className="pb-2 pr-4 font-medium">Staff</th>
                  <th className="pb-2 pr-4 font-medium">Location</th>
                  <th className="pb-2 pr-4 font-medium">Status</th>
                  <th className="pb-2 pr-4 font-medium">Check-In</th>
                  <th className="pb-2 font-medium">Duration</th>
                </tr>
              </thead>
              <tbody>
                {report.sessions.slice(0, 50).map((s) => (
                  <tr key={s.session_id} className="border-b border-border/50 last:border-0">
                    <td className="py-2 pr-4 text-foreground">{s.staff_name ?? s.staff_id}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{s.location_name}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{s.status}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{fmt(s.check_in_at)}</td>
                    <td className="py-2 text-muted-foreground">
                      {s.duration_minutes ? `${s.duration_minutes} min` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-background p-2.5">
      <p className="text-[11px] font-semibold text-muted-foreground">{label}</p>
      <p className="text-xl font-bold text-foreground">{value}</p>
    </div>
  );
}

function CfgNumber({
  label,
  value,
  min,
  max,
  onSave,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onSave: (v: number) => void;
}) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return (
    <label className="text-xs font-semibold text-foreground">
      {label}
      <input
        type="number"
        value={v}
        min={min}
        max={max}
        onChange={(e) => setV(Number(e.target.value))}
        className="mt-1 w-full h-9 rounded-lg bg-background border border-input px-2 text-sm"
      />
      <button
        type="button"
        onClick={() => onSave(v)}
        className="mt-1 text-[11px] font-semibold text-brand hover:underline"
      >
        Save
      </button>
    </label>
  );
}

function CfgText({
  label,
  value,
  onSave,
}: {
  label: string;
  value: string;
  onSave: (v: string) => void;
}) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return (
    <label className="text-xs font-semibold text-foreground">
      {label}
      <input
        type="text"
        value={v}
        onChange={(e) => setV(e.target.value)}
        className="mt-1 w-full h-9 rounded-lg bg-background border border-input px-2 text-sm"
      />
      <button
        type="button"
        onClick={() => onSave(v)}
        className="mt-1 text-[11px] font-semibold text-brand hover:underline"
      >
        Save
      </button>
    </label>
  );
}

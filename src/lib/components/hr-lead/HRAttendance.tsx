/**
 * HR Attendance application — three internal views:
 *   A. My Attendance (HR Lead records personal attendance)
 *   B. Staff Attendance (inbox of all staff attendance)
 *   C. Monthly Reports (consolidate + submit to ED)
 *
 * Reuses StaffAttendanceTab for the HR Lead's personal attendance,
 * the existing QrScannerModal + attendance sessions, and the
 * emis_attendance_records table. No fictional data.
 */
import { useState, useEffect, useMemo, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Download, Send, FileText, CheckCircle2, AlertCircle } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { submitMonthlyAttendanceFn } from "@/lib/hr-dashboard.functions";
import { StaffAttendanceTab } from "../staff/StaffAttendanceTab";
import { SubTabs, PrimaryButton, SecondaryButton, StatusBadge, EmptyState } from "../ui-primitives";
import type { HRWorkspaceData, HRStaffRow } from "./hrShared";
import { fmtDate, inputCls, labelCls, resolveStaffId, HRHeader, HRErrorBanner } from "./hrShared";
import type { HRViewId } from "../hr-apps";
import { exportAttendanceCSV, type AttendanceExportRow } from "../staff/attendance-exports";

const TABS = [
  { id: "my", label: "My Attendance" },
  { id: "staff", label: "Staff Attendance" },
  { id: "monthly", label: "Monthly Reports" },
];

export function HRAttendance({
  data,
  onNavigate,
  onRefresh,
  refreshing,
}: {
  data: HRWorkspaceData;
  onNavigate: (v: HRViewId) => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [tab, setTab] = useState<string>("my");
  return (
    <div className="space-y-4">
      <HRHeader
        title="Attendance"
        description="Record personal attendance, review staff attendance, and submit monthly reports."
        onRefresh={onRefresh}
        refreshing={refreshing}
      />
      <SubTabs tabs={TABS} active={tab} onChange={setTab} />
      {tab === "my" && <MyAttendance />}
      {tab === "staff" && <StaffAttendanceView data={data} onRefresh={onRefresh} />}
      {tab === "monthly" && <MonthlyReports data={data} onRefresh={onRefresh} />}
    </div>
  );
}

/** A. My Attendance — the HR Lead is also an employee. */
function MyAttendance() {
  return <StaffAttendanceTab />;
}

/** B. Staff Attendance inbox — all authorized staff attendance records. */
function StaffAttendanceView({
  data,
  onRefresh,
}: {
  data: HRWorkspaceData;
  onRefresh: () => void;
}) {
  const [staffFilter, setStaffFilter] = useState<string>("");
  const [deptFilter, setDeptFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [dateFilter, setDateFilter] = useState<string>("");

  const staffName = useCallback(
    (id: string | null) => data.staff.find((s) => s.staff_id === id)?.full_name ?? "—",
    [data.staff],
  );
  const staffDept = useCallback(
    (id: string | null) => data.staff.find((s) => s.staff_id === id)?.department_name ?? "—",
    [data.staff],
  );

  const departments = useMemo(
    () => Array.from(new Set(data.staff.map((s) => s.department_name).filter(Boolean))) as string[],
    [data.staff],
  );

  const filtered = useMemo(() => {
    return data.attendance.filter((a) => {
      if (staffFilter) {
        const name = staffName(a.staff_id).toLowerCase();
        if (!name.includes(staffFilter.toLowerCase())) return false;
      }
      if (deptFilter) {
        const dept = staffDept(a.staff_id);
        if (dept !== deptFilter) return false;
      }
      if (statusFilter && a.status !== statusFilter) return false;
      if (dateFilter && a.attendance_date !== dateFilter) return false;
      return true;
    });
  }, [data.attendance, staffFilter, deptFilter, statusFilter, dateFilter, staffName, staffDept]);

  const handleCSV = () => {
    const rows: AttendanceExportRow[] = filtered.map((a) => ({
      attendance_date: a.attendance_date,
      record_type: a.record_type,
      time_in: a.time_in ?? null,
      time_out: a.time_out ?? null,
      status: a.status ?? null,
      source_note: a.source_note ?? null,
    }));
    exportAttendanceCSV({
      staffName: "Staff Attendance",
      staffId: "ALL",
      department: deptFilter || "All",
      monthLabel: dateFilter ? fmtDate(dateFilter) : "All Dates",
      rows,
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-card border border-border rounded-xl p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className={labelCls}>Staff member</label>
          <input
            className={inputCls}
            placeholder="Search name…"
            value={staffFilter}
            onChange={(e) => setStaffFilter(e.target.value)}
          />
        </div>
        <div>
          <label className={labelCls}>Department</label>
          <select
            className={inputCls}
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option value="">All</option>
            {departments.map((d) => (
              <option key={d} value={d as string}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Status</label>
          <select
            className={inputCls}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All</option>
            <option value="submitted">Submitted</option>
            <option value="reviewed">Reviewed</option>
            <option value="draft">Draft</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Date</label>
          <input
            type="date"
            className={inputCls}
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </div>
      </div>

      <div className="flex justify-end">
        <SecondaryButton onClick={handleCSV}>
          <Download className="w-4 h-4" /> Export CSV
        </SecondaryButton>
      </div>

      {filtered.length === 0 ? (
        <EmptyState message="No attendance records" hint="Adjust the filters above." />
      ) : (
        <div className="border border-border rounded-xl bg-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="text-left font-semibold px-4 py-3">Staff</th>
                <th className="text-left font-semibold px-4 py-3">Department</th>
                <th className="text-left font-semibold px-4 py-3">Date</th>
                <th className="text-left font-semibold px-4 py-3">Time In</th>
                <th className="text-left font-semibold px-4 py-3">Time Out</th>
                <th className="text-left font-semibold px-4 py-3">Method</th>
                <th className="text-left font-semibold px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.slice(0, 100).map((a) => (
                <tr key={a.attendance_id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium text-foreground">{staffName(a.staff_id)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{staffDept(a.staff_id)}</td>
                  <td className="px-4 py-3">{fmtDate(a.attendance_date)}</td>
                  <td className="px-4 py-3">{a.time_in ?? "—"}</td>
                  <td className="px-4 py-3">{a.time_out ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{a.record_type}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={a.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** C. Monthly Reports — consolidate and submit to the ED. */
function MonthlyReports({ data, onRefresh }: { data: HRWorkspaceData; onRefresh: () => void }) {
  const submit = useServerFn(submitMonthlyAttendanceFn);
  const [myStaffId, setMyStaffId] = useState<string | null>(null);
  const [recipient, setRecipient] = useState<string>("");
  const [execStaff, setExecStaff] = useState<HRStaffRow[]>([]);
  const [month, setMonth] = useState<string>(new Date().toISOString().slice(0, 7));
  const [dept, setDept] = useState<string>("");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    void resolveStaffId().then(setMyStaffId);
  }, []);

  // Resolve the configured Executive recipient for the monthly report.
  useEffect(() => {
    (async () => {
      const { data: routes } = await supabase
        .from("emis_reporting_relationships")
        .select("recipient_staff_id")
        .eq("category", "executive")
        .eq("is_active", true)
        .limit(20);
      if (routes && routes.length > 0) {
        const ids = Array.from(new Set(routes.map((r: any) => r.recipient_staff_id)));
        const { data: stf } = await supabase
          .from("emis_staff")
          .select("staff_id, full_name, position, department_code, department_name, email, status")
          .in("staff_id", ids)
          .eq("status", "active");
        if (stf) {
          setExecStaff(stf as HRStaffRow[]);
          if (stf[0]) setRecipient((stf[0] as HRStaffRow).staff_id);
        }
      }
    })();
  }, []);

  const departments = useMemo(
    () => Array.from(new Set(data.staff.map((s) => s.department_name).filter(Boolean))) as string[],
    [data.staff],
  );

  const monthRows = useMemo(
    () => data.attendance.filter((a) => a.attendance_date.slice(0, 7) === month),
    [data.attendance, month],
  );

  const filteredRows = useMemo(
    () => (dept ? monthRows.filter((a) => staffDept(a.staff_id) === dept) : monthRows),
    [monthRows, dept, data.staff],
  );

  const staffDept = useCallback(
    (id: string | null) => data.staff.find((s) => s.staff_id === id)?.department_name ?? "—",
    [data.staff],
  );

  const handleCSV = () => {
    const rows: AttendanceExportRow[] = filteredRows.map((a) => ({
      attendance_date: a.attendance_date,
      record_type: a.record_type,
      time_in: a.time_in ?? null,
      time_out: a.time_out ?? null,
      status: a.status ?? null,
      source_note: a.source_note ?? null,
    }));
    exportAttendanceCSV({
      staffName: dept || "All Departments",
      staffId: "ALL",
      department: dept || "All",
      monthLabel: fmtDate(month + "-01"),
      rows,
    });
  };

  const submitReport = async () => {
    setMsg(null);
    setErr(null);
    if (!title.trim() || !summary.trim()) {
      setErr("Title and summary are required.");
      return;
    }
    if (!recipient) {
      setErr("Select an Executive recipient.");
      return;
    }
    setBusy(true);
    try {
      const res = await submit({
        data: {
          periodLabel: month,
          title: title.trim(),
          summary: summary.trim(),
          departmentCode: dept || undefined,
          recipientStaffId: recipient,
          rowCount: filteredRows.length,
        },
      });
      if (!res.ok) {
        setErr(res.error || "Could not submit the monthly report.");
      } else {
        setMsg(`Monthly attendance report submitted to the Executive Director (${res.reference}).`);
        setTitle("");
        setSummary("");
        onRefresh();
      }
    } catch (e) {
      setErr("Could not submit the monthly report. Your data was not lost — please retry.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {execStaff.length === 0 ? (
        <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          No Executive reporting route is configured. Ask the Super Admin to configure an Executive
          reporting relationship from your account before you can submit monthly reports.
        </div>
      ) : null}

      <div className="bg-card border border-border rounded-xl p-4 space-y-4">
        <h3 className="text-sm font-bold text-foreground">Generate Monthly Attendance Report</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>Reporting month</label>
            <input
              type="month"
              className={inputCls}
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Department</label>
            <select className={inputCls} value={dept} onChange={(e) => setDept(e.target.value)}>
              <option value="">All Authorized Departments</option>
              {departments.map((d) => (
                <option key={d} value={d as string}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Submit to Executive</label>
            <select
              className={inputCls}
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
            >
              {execStaff.map((s) => (
                <option key={s.staff_id} value={s.staff_id}>
                  {s.full_name} — {s.position}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={labelCls}>Report title</label>
          <input
            className={inputCls}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Monthly Staff Attendance — Nov 2026"
          />
        </div>
        <div>
          <label className={labelCls}>Executive summary</label>
          <textarea
            rows={4}
            className={inputCls}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Summarise attendance, exceptions, and corrections for this period."
          />
        </div>

        <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm text-muted-foreground">
          {filteredRows.length} attendance record(s) included for {fmtDate(month + "-01")}.
        </div>

        {msg && (
          <div className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> {msg}
          </div>
        )}
        {err && (
          <div className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-800 dark:text-rose-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {err}
          </div>
        )}

        <div className="flex gap-2 flex-wrap justify-end">
          <SecondaryButton onClick={handleCSV}>
            <Download className="w-4 h-4" /> Preview / Download CSV
          </SecondaryButton>
          <PrimaryButton onClick={submitReport} disabled={busy || execStaff.length === 0}>
            <Send className="w-4 h-4" /> {busy ? "Submitting…" : "Submit to Executive Director"}
          </PrimaryButton>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-4">
        <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" /> Records in this period
        </h3>
        {filteredRows.length === 0 ? (
          <EmptyState
            message="No attendance in this period"
            hint="Choose a different month or department."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="text-left font-semibold px-3 py-2">Staff</th>
                  <th className="text-left font-semibold px-3 py-2">Date</th>
                  <th className="text-left font-semibold px-3 py-2">In</th>
                  <th className="text-left font-semibold px-3 py-2">Out</th>
                  <th className="text-left font-semibold px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRows.slice(0, 50).map((a) => (
                  <tr key={a.attendance_id}>
                    <td className="px-3 py-2">
                      {data.staff.find((s) => s.staff_id === a.staff_id)?.full_name ?? "—"}
                    </td>
                    <td className="px-3 py-2">{fmtDate(a.attendance_date)}</td>
                    <td className="px-3 py-2">{a.time_in ?? "—"}</td>
                    <td className="px-3 py-2">{a.time_out ?? "—"}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={a.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

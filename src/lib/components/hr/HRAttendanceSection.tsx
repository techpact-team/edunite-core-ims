/**
 * HRAttendanceSection — the HR Attendance tab body.
 *
 * Replaces the minimal placeholder inside HRModule's "attendance" tab with a
 * full smart-attendance administration centre:
 *   - Quick stats (total employees, pending leave)
 *   - Attendance QR Code Management (issue / revoke / print tokens for
 *     authorised locations) — reuses the existing QrManagementPanel
 *   - Smart Attendance Administration (live overview, reporting, GPS &
 *     working-hours config, exception decisions) — reuses the existing
 *     HRAttendanceAdminPanel
 *
 * No backend changes — both sub-panels wire the existing emis_attendance_* /
 * emis_qr_* RPCs and RLS through their server functions.
 */
import { CalendarClock, Clock, ShieldCheck } from "lucide-react";
import { useIMS } from "../../ims-context";
import { SectionCard, InfoCallout } from "../ui-primitives";
import { QrManagementPanel } from "../superadmin/QrManagementPanel";
import { HRAttendanceAdminPanel } from "./HRAttendanceAdminPanel";

export function HRAttendanceSection() {
  const { state, currentUser } = useIMS();

  const isHRStaff =
    currentUser.role === "coo" ||
    currentUser.role === "system_admin" ||
    currentUser.role === "hr_admin" ||
    currentUser.role === "supervisor" ||
    currentUser.role === "executive_director";

  const pendingLeaves = state.leaveRequests.filter(
    (l) => l.status !== "Approved" && !l.status.includes("Rejected"),
  ).length;

  return (
    <div className="space-y-5">
      <SectionCard
        title="Attendance & Overtime"
        description="Smart-attendance administration: issue QR codes, edit attendance records, and review exceptions"
        icon={CalendarClock}
        bodyClassName="space-y-4"
      >
        <InfoCallout tone="info" icon={CalendarClock}>
          Issue attendance QR codes for authorised locations, edit staff attendance records, and
          decide exception requests — all in one place. Detailed attendance and overtime entries are
          also managed through the HR workflow (HR 06–07).
        </InfoCallout>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-xl border border-border bg-card shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-foreground text-sm">Total Employees</span>
              <span className="text-lg font-bold text-foreground">{state.users.length}</span>
            </div>
            <div className="text-sm text-muted-foreground">Active personnel on record.</div>
          </div>
          <div className="p-5 rounded-xl border border-border bg-card shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-foreground text-sm">Pending Leave</span>
              <span className="text-lg font-bold text-amber-600">{pendingLeaves}</span>
            </div>
            <div className="text-sm text-muted-foreground">Leave requests awaiting approval.</div>
          </div>
        </div>
      </SectionCard>

      {/* QR Code Management — issue / revoke attendance locations & tokens */}
      {isHRStaff && (
        <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <div>
              <h3 className="text-base font-bold text-foreground">Attendance QR Code Management</h3>
              <p className="text-xs text-muted-foreground">
                Create authorised attendance locations, issue signed QR tokens, and print or
                download them for display.
              </p>
            </div>
          </div>
          <div className="p-5">
            <QrManagementPanel />
          </div>
        </div>
      )}

      {/* Smart-attendance admin — overview, report, config, exception decisions */}
      {isHRStaff && (
        <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
            <Clock className="w-5 h-5 text-primary" />
            <div>
              <h3 className="text-base font-bold text-foreground">
                Smart Attendance Administration
              </h3>
              <p className="text-xs text-muted-foreground">
                Live overview of checked-in staff, attendance reporting, GPS/working-hours
                configuration, and exception approvals.
              </p>
            </div>
          </div>
          <div className="p-5">
            <HRAttendanceAdminPanel />
          </div>
        </div>
      )}
    </div>
  );
}

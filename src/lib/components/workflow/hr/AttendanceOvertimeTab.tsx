import React, { useState } from "react";
import {
  SectionCard,
  StatusBadge,
  EmptyState,
  RefChip,
  Field,
  PrimaryButton,
  InfoCallout,
} from "../../ui-primitives";
import type {
  AttendanceRecordHR06,
  AttendanceStatus,
  OvertimeRequestHR07,
} from "../../../types/hr-records";
import { INITIAL_ATTENDANCE, INITIAL_OVERTIME, HR_SETTINGS } from "../../../data/hr-records";
import { CalendarClock, Clock } from "lucide-react";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

export function AttendanceOvertimeTab() {
  const [attendance, setAttendance] = useState<AttendanceRecordHR06[]>(INITIAL_ATTENDANCE);
  const [overtime, setOvertime] = useState<OvertimeRequestHR07[]>(INITIAL_OVERTIME);
  const [showAttForm, setShowAttForm] = useState(false);
  const [showOtForm, setShowOtForm] = useState(false);
  const [attForm, setAttForm] = useState({
    employeeId: "",
    employeeName: "",
    department: "",
    date: "",
    status: "Present" as AttendanceStatus,
    arrivalTime: "",
  });
  const [otForm, setOtForm] = useState({
    employeeId: "",
    employeeName: "",
    date: "",
    startTime: "",
    endTime: "",
    hoursRequested: 0,
    reason: "",
  });

  const handleAddAtt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!attForm.employeeId.trim() || !attForm.date) return;
    const flagged = attForm.status === "Absent - Unapproved" || attForm.status === "Late";
    const newRec: AttendanceRecordHR06 = {
      id: `att-${Date.now()}`,
      reference: `E2S-MW-HR06-2025-${Math.floor(600 + Math.random() * 400)}`,
      entityId: "E2S-MW",
      employeeId: attForm.employeeId,
      employeeName: attForm.employeeName,
      department: attForm.department,
      date: attForm.date,
      status: attForm.status,
      ...(attForm.arrivalTime ? { arrivalTime: attForm.arrivalTime } : {}),
      recordedBy: "Current User",
      flagged,
      ...(flagged ? { notes: "Flagged for supervisor/HR review." } : {}),
      createdAt: attForm.date,
    };
    setAttendance([newRec, ...attendance]);
    setShowAttForm(false);
    setAttForm({
      employeeId: "",
      employeeName: "",
      department: "",
      date: "",
      status: "Present",
      arrivalTime: "",
    });
  };

  const handleAddOt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otForm.employeeId.trim() || otForm.hoursRequested <= 0) return;
    const newRec: OvertimeRequestHR07 = {
      id: `ot-${Date.now()}`,
      reference: `E2S-MW-HR07-2025-${Math.floor(700 + Math.random() * 300)}`,
      entityId: "E2S-MW",
      employeeId: otForm.employeeId,
      employeeName: otForm.employeeName,
      date: otForm.date,
      startTime: otForm.startTime,
      endTime: otForm.endTime,
      hoursRequested: otForm.hoursRequested,
      hoursApproved: 0,
      reason: otForm.reason,
      supervisorAuthorized: false,
      actualHoursLogged: 0,
      actualHoursVerified: false,
      compTimeEarned: 0,
      compTimeConversionRate: HR_SETTINGS.compTimeConversionRate,
      status: "Submitted",
      signOff: {
        preparedBy: {
          name: otForm.employeeName || otForm.employeeId,
          role: "employee",
          userId: otForm.employeeId,
          signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
        },
      },
      createdAt: otForm.date,
    };
    setOvertime([newRec, ...overtime]);
    setShowOtForm(false);
    setOtForm({
      employeeId: "",
      employeeName: "",
      date: "",
      startTime: "",
      endTime: "",
      hoursRequested: 0,
      reason: "",
    });
  };

  const handleAuthorizeOt = (id: string) => {
    setOvertime((prev) =>
      prev.map((o): OvertimeRequestHR07 =>
        o.id === id
          ? {
              ...o,
              supervisorAuthorized: true,
              supervisorAuthorizedBy: "Supervisor",
              hoursApproved: o.hoursRequested,
              status: "In Review",
              signOff: {
                ...o.signOff,
                reviewedBy: {
                  name: "Supervisor",
                  role: "line_manager",
                  userId: "sup",
                  signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
                  comments: "Overtime authorized.",
                },
              },
            }
          : o,
      ),
    );
  };

  const handleLogActual = (id: string) => {
    setOvertime((prev) =>
      prev.map((o): OvertimeRequestHR07 =>
        o.id === id && o.supervisorAuthorized
          ? {
              ...o,
              actualHoursLogged: o.hoursApproved,
              actualHoursVerified: true,
              compTimeEarned: o.hoursApproved * o.compTimeConversionRate,
              status: "Approved",
            }
          : o,
      ),
    );
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="HR 06 — Attendance & Absence Register"
        description="Daily attendance or supervisor entry. Any absence without approved leave is flagged to supervisor and HR Admin."
        icon={CalendarClock}
        actions={
          <PrimaryButton onClick={() => setShowAttForm(!showAttForm)}>
            <CalendarClock className="w-4 h-4" /> Record Attendance
          </PrimaryButton>
        }
        bodyClassName="space-y-3"
      >
        {showAttForm && (
          <form
            onSubmit={handleAddAtt}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
          >
            <Field label="Employee ID" required>
              <input
                className={inputCls}
                value={attForm.employeeId}
                onChange={(e) => setAttForm({ ...attForm, employeeId: e.target.value })}
                required
              />
            </Field>
            <Field label="Employee Name">
              <input
                className={inputCls}
                value={attForm.employeeName}
                onChange={(e) => setAttForm({ ...attForm, employeeName: e.target.value })}
              />
            </Field>
            <Field label="Department">
              <input
                className={inputCls}
                value={attForm.department}
                onChange={(e) => setAttForm({ ...attForm, department: e.target.value })}
              />
            </Field>
            <Field label="Date" required>
              <input
                type="date"
                className={inputCls}
                value={attForm.date}
                onChange={(e) => setAttForm({ ...attForm, date: e.target.value })}
                required
              />
            </Field>
            <Field label="Status" required>
              <select
                className={inputCls}
                value={attForm.status}
                onChange={(e) =>
                  setAttForm({ ...attForm, status: e.target.value as AttendanceStatus })
                }
              >
                <option value="Present">Present</option>
                <option value="Late">Late</option>
                <option value="Remote">Remote</option>
                <option value="Field Work">Field Work</option>
                <option value="Absent - Approved Leave">Absent — Approved Leave</option>
                <option value="Absent - Unapproved">Absent — Unapproved</option>
                <option value="Public Holiday">Public Holiday</option>
                <option value="Weekend">Weekend</option>
              </select>
            </Field>
            <Field label="Arrival Time">
              <input
                type="time"
                className={inputCls}
                value={attForm.arrivalTime}
                onChange={(e) => setAttForm({ ...attForm, arrivalTime: e.target.value })}
              />
            </Field>
            <div className="col-span-full">
              <PrimaryButton type="submit">
                <CalendarClock className="w-4 h-4" /> Save Record
              </PrimaryButton>
            </div>
          </form>
        )}
        {attendance.length === 0 ? (
          <EmptyState message="No attendance records." />
        ) : (
          attendance.map((a) => (
            <div key={a.id} className="p-3 rounded-lg border border-border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RefChip>{a.reference}</RefChip>
                  <span className="font-bold text-foreground">{a.employeeName}</span>
                  <span className="text-muted-foreground">({a.employeeId})</span>
                </div>
                <div className="flex items-center gap-2">
                  {a.flagged && (
                    <span className="px-2 py-0.5 rounded text-[12px] font-semibold bg-destructive/10 text-destructive">
                      ⚠ Flagged
                    </span>
                  )}
                  <StatusBadge status={a.flagged ? "Returned" : "Approved"} />
                </div>
              </div>
              <div className="text-[14px] text-muted-foreground mt-1">
                {a.date} · {a.status}
                {a.arrivalTime && ` · Arrived ${a.arrivalTime}`}
                {a.notes && <span className="text-destructive ml-2">({a.notes})</span>}
              </div>
            </div>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="HR 07 — Overtime Authorization & Time Off"
        description="Employee notifies supervisor before overtime starts, supervisor authorizes, actual hours logged & verified. Comp time earned at conversion rate."
        icon={Clock}
        actions={
          <PrimaryButton onClick={() => setShowOtForm(!showOtForm)}>
            <Clock className="w-4 h-4" /> Request Overtime
          </PrimaryButton>
        }
        bodyClassName="space-y-3"
      >
        <InfoCallout tone="info">
          Compensatory time conversion rate: <strong>{HR_SETTINGS.compTimeConversionRate}x</strong>{" "}
          (configured in Settings). Comp time off requires approval before it is taken and cannot
          exceed the balance.
        </InfoCallout>
        {showOtForm && (
          <form
            onSubmit={handleAddOt}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
          >
            <Field label="Employee ID" required>
              <input
                className={inputCls}
                value={otForm.employeeId}
                onChange={(e) => setOtForm({ ...otForm, employeeId: e.target.value })}
                required
              />
            </Field>
            <Field label="Employee Name">
              <input
                className={inputCls}
                value={otForm.employeeName}
                onChange={(e) => setOtForm({ ...otForm, employeeName: e.target.value })}
              />
            </Field>
            <Field label="Date" required>
              <input
                type="date"
                className={inputCls}
                value={otForm.date}
                onChange={(e) => setOtForm({ ...otForm, date: e.target.value })}
                required
              />
            </Field>
            <Field label="Hours Requested" required>
              <input
                type="number"
                className={inputCls}
                value={otForm.hoursRequested}
                onChange={(e) => setOtForm({ ...otForm, hoursRequested: Number(e.target.value) })}
                required
              />
            </Field>
            <Field label="Start Time">
              <input
                type="time"
                className={inputCls}
                value={otForm.startTime}
                onChange={(e) => setOtForm({ ...otForm, startTime: e.target.value })}
              />
            </Field>
            <Field label="End Time">
              <input
                type="time"
                className={inputCls}
                value={otForm.endTime}
                onChange={(e) => setOtForm({ ...otForm, endTime: e.target.value })}
              />
            </Field>
            <div className="col-span-full">
              <Field label="Reason">
                <textarea
                  className={inputCls}
                  rows={2}
                  value={otForm.reason}
                  onChange={(e) => setOtForm({ ...otForm, reason: e.target.value })}
                />
              </Field>
            </div>
            <div className="col-span-full">
              <PrimaryButton type="submit">
                <Clock className="w-4 h-4" /> Submit Overtime Request
              </PrimaryButton>
            </div>
          </form>
        )}
        {overtime.length === 0 ? (
          <EmptyState message="No overtime requests." />
        ) : (
          overtime.map((o) => (
            <div key={o.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RefChip>{o.reference}</RefChip>
                  <span className="font-bold text-foreground">{o.employeeName}</span>
                  <span className="text-muted-foreground">({o.employeeId})</span>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[14px] text-muted-foreground">
                <div>
                  Date: <span className="text-foreground">{o.date}</span>
                </div>
                <div>
                  Hours: <span className="text-foreground">{o.hoursRequested}h requested</span>
                </div>
                <div>
                  Supervisor:{" "}
                  <span className={o.supervisorAuthorized ? "text-emerald-600" : "text-amber-600"}>
                    {o.supervisorAuthorized
                      ? `✓ Authorized by ${o.supervisorAuthorizedBy}`
                      : "Pending authorization"}
                  </span>
                </div>
                <div>
                  Actual:{" "}
                  <span className={o.actualHoursVerified ? "text-emerald-600" : "text-amber-600"}>
                    {o.actualHoursVerified ? `✓ ${o.actualHoursLogged}h logged` : "Not yet logged"}
                  </span>
                </div>
                {o.compTimeEarned > 0 && (
                  <div>
                    Comp time earned:{" "}
                    <span className="text-foreground font-semibold">{o.compTimeEarned}h</span>
                  </div>
                )}
              </div>
              {o.reason && (
                <div className="text-[14px] text-muted-foreground pt-1 border-t border-border/60">
                  {o.reason}
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {!o.supervisorAuthorized && (
                  <PrimaryButton onClick={() => handleAuthorizeOt(o.id)}>
                    Authorize Overtime
                  </PrimaryButton>
                )}
                {o.supervisorAuthorized && !o.actualHoursVerified && (
                  <PrimaryButton onClick={() => handleLogActual(o.id)}>
                    Log & Verify Actual Hours
                  </PrimaryButton>
                )}
              </div>
            </div>
          ))
        )}
      </SectionCard>
    </div>
  );
}

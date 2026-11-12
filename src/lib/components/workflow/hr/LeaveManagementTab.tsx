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
  LeaveRequestHR09,
  LeaveRegisterEntryHR10,
  ExtendedSickLeaveReviewHR11,
  LeaveType,
} from "../../../types/hr-records";
import {
  INITIAL_LEAVE_REQUESTS,
  INITIAL_LEAVE_REGISTER,
  INITIAL_SICK_LEAVE_REVIEWS,
  HR_SETTINGS,
} from "../../../data/hr-records";
import { CalendarDays, CalendarPlus, Stethoscope } from "lucide-react";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

export function LeaveManagementTab() {
  const [leaveReqs, setLeaveReqs] = useState<LeaveRequestHR09[]>(INITIAL_LEAVE_REQUESTS);
  const [leaveRegister, setLeaveRegister] =
    useState<LeaveRegisterEntryHR10[]>(INITIAL_LEAVE_REGISTER);
  const [sickReviews, setSickReviews] = useState<ExtendedSickLeaveReviewHR11[]>(
    INITIAL_SICK_LEAVE_REVIEWS,
  );
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    employeeId: "",
    employeeName: "",
    department: "",
    leaveType: "Annual" as LeaveType,
    startDate: "",
    endDate: "",
    reason: "",
    contactDuringLeave: "",
    coveringColleagueId: "",
    coveringColleagueName: "",
    handoverNotes: "",
  });

  const calcDays = (start: string, end: string) => {
    const a = new Date(start).getTime();
    const b = new Date(end).getTime();
    if (isNaN(a) || isNaN(b)) return 0;
    return Math.max(1, Math.round((b - a) / 86400000 + 1));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employeeId.trim() || !form.startDate || !form.endDate) return;
    const totalDays = calcDays(form.startDate, form.endDate);
    const balanceBefore = 25;
    const balanceAfter = Math.max(0, balanceBefore - totalDays);
    const leaveConfig = HR_SETTINGS.leaveTypes.find((l) => l.type === form.leaveType);
    const noticeMet = leaveConfig ? true : false;
    const newReq: LeaveRequestHR09 = {
      id: `lv-${Date.now()}`,
      reference: `E2S-MW-HR09-2025-${Math.floor(900 + Math.random() * 100)}`,
      entityId: "E2S-MW",
      employeeId: form.employeeId,
      employeeName: form.employeeName,
      department: form.department,
      leaveType: form.leaveType,
      startDate: form.startDate,
      endDate: form.endDate,
      expectedReturnDate: form.endDate,
      totalDays,
      reason: form.reason,
      contactDuringLeave: form.contactDuringLeave,
      coveringColleagueId: form.coveringColleagueId,
      coveringColleagueName: form.coveringColleagueName,
      handoverNotes: form.handoverNotes,
      supportingDocAttached: false,
      balanceBefore,
      balanceAfter,
      checksPassed: {
        noticeMet,
        balanceSufficient: balanceAfter >= 0,
        noOverlap: true,
        coveringColleagueAvailable: true,
        teamShareOK: true,
        notBlockedDate: true,
      },
      ...(totalDays < (leaveConfig?.requiresNoticeDays ?? 7)
        ? { noticeUrgentExplanation: "Urgent request — short notice." }
        : {}),
      coveringColleagueAccepted: false,
      supervisorDecision: "Approved",
      additionalApproverRequired: false,
      status: "Submitted",
      signOff: {
        preparedBy: {
          name: form.employeeName || form.employeeId,
          role: "employee",
          userId: form.employeeId,
          signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
        },
      },
      createdAt: new Date().toISOString().replace("T", " ").substring(0, 10),
    };
    setLeaveReqs([newReq, ...leaveReqs]);
    setShowForm(false);
    setForm({
      employeeId: "",
      employeeName: "",
      department: "",
      leaveType: "Annual",
      startDate: "",
      endDate: "",
      reason: "",
      contactDuringLeave: "",
      coveringColleagueId: "",
      coveringColleagueName: "",
      handoverNotes: "",
    });
  };

  const handleSupervisorDecision = (
    id: string,
    decision: "Approved" | "Revised dates approved" | "Not approved",
  ) => {
    setLeaveReqs((prev) =>
      prev.map((r): LeaveRequestHR09 =>
        r.id === id
          ? {
              ...r,
              supervisorDecision: decision,
              supervisorDecisionBy: "Supervisor",
              status:
                decision === "Approved"
                  ? "In Review"
                  : decision === "Not approved"
                    ? "Declined"
                    : "Returned",
              signOff: {
                ...r.signOff,
                reviewedBy: {
                  name: "Supervisor",
                  role: "line_manager",
                  userId: "sup",
                  signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
                  comments: decision,
                },
              },
            }
          : r,
      ),
    );

    // On approval, create the Leave Register entry (HR 10)
    if (decision === "Approved") {
      const req = leaveReqs.find((r) => r.id === id);
      if (req) {
        const regEntry: LeaveRegisterEntryHR10 = {
          id: `lr-${Date.now()}`,
          reference: `E2S-MW-HR10-2025-${Math.floor(1000 + Math.random() * 900)}`,
          entityId: "E2S-MW",
          leaveRequestRef: req.reference,
          employeeId: req.employeeId,
          employeeName: req.employeeName,
          leaveType: req.leaveType,
          startDate: req.startDate,
          endDate: req.endDate,
          totalDays: req.totalDays,
          balanceBefore: req.balanceBefore,
          balanceAfter: req.balanceAfter,
          corrected: false,
          createdAt: new Date().toISOString().replace("T", " ").substring(0, 10),
        };
        setLeaveRegister([regEntry, ...leaveRegister]);
      }
    }
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="HR 09 — Leave Request & Approval"
        description="Employee submits leave request: dates, type, reason, covering colleague, handover. App calculates days and shows balance before/after."
        icon={CalendarPlus}
        actions={
          <PrimaryButton onClick={() => setShowForm(!showForm)}>
            <CalendarPlus className="w-4 h-4" /> New Leave Request
          </PrimaryButton>
        }
        bodyClassName="space-y-3"
      >
        <InfoCallout tone="info">
          Annual leave requires at least 7 days notice. Urgent requests need an explanation and are
          flagged. Medical certificates are visible to HR Admin only — supervisors see dates only.
        </InfoCallout>
        {showForm && (
          <form
            onSubmit={handleAdd}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
          >
            <Field label="Employee ID" required>
              <input
                className={inputCls}
                value={form.employeeId}
                onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                required
              />
            </Field>
            <Field label="Employee Name">
              <input
                className={inputCls}
                value={form.employeeName}
                onChange={(e) => setForm({ ...form, employeeName: e.target.value })}
              />
            </Field>
            <Field label="Department">
              <input
                className={inputCls}
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              />
            </Field>
            <Field label="Leave Type" required>
              <select
                className={inputCls}
                value={form.leaveType}
                onChange={(e) => setForm({ ...form, leaveType: e.target.value as LeaveType })}
              >
                {HR_SETTINGS.leaveTypes.map((l) => (
                  <option key={l.type} value={l.type}>
                    {l.type} ({l.yearlyEntitlement}d)
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Start Date" required>
              <input
                type="date"
                className={inputCls}
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                required
              />
            </Field>
            <Field label="End Date" required>
              <input
                type="date"
                className={inputCls}
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                required
              />
            </Field>
            <Field label="Covering Colleague ID">
              <input
                className={inputCls}
                value={form.coveringColleagueId}
                onChange={(e) => setForm({ ...form, coveringColleagueId: e.target.value })}
              />
            </Field>
            <Field label="Covering Colleague Name">
              <input
                className={inputCls}
                value={form.coveringColleagueName}
                onChange={(e) => setForm({ ...form, coveringColleagueName: e.target.value })}
              />
            </Field>
            <Field label="Contact During Leave">
              <input
                className={inputCls}
                value={form.contactDuringLeave}
                onChange={(e) => setForm({ ...form, contactDuringLeave: e.target.value })}
              />
            </Field>
            <div className="col-span-full">
              <Field label="Reason">
                <textarea
                  className={inputCls}
                  rows={2}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                />
              </Field>
            </div>
            <div className="col-span-full">
              <Field label="Handover Notes">
                <textarea
                  className={inputCls}
                  rows={2}
                  value={form.handoverNotes}
                  onChange={(e) => setForm({ ...form, handoverNotes: e.target.value })}
                />
              </Field>
            </div>
            <div className="col-span-full">
              <PrimaryButton type="submit">
                <CalendarPlus className="w-4 h-4" /> Submit Leave Request
              </PrimaryButton>
            </div>
          </form>
        )}
        {leaveReqs.length === 0 ? (
          <EmptyState message="No leave requests." />
        ) : (
          leaveReqs.map((r) => (
            <div key={r.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RefChip>{r.reference}</RefChip>
                  <span className="font-bold text-foreground">{r.employeeName}</span>
                  <span className="text-muted-foreground">({r.employeeId})</span>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[14px] text-muted-foreground">
                <div>
                  Type: <span className="text-foreground">{r.leaveType}</span>
                </div>
                <div>
                  Dates:{" "}
                  <span className="text-foreground">
                    {r.startDate} → {r.endDate}
                  </span>
                </div>
                <div>
                  Days: <span className="text-foreground font-semibold">{r.totalDays}</span>
                </div>
                <div>
                  Balance:{" "}
                  <span className="text-foreground">
                    {r.balanceBefore} → {r.balanceAfter}
                  </span>
                </div>
                <div>
                  Covering:{" "}
                  <span className="text-foreground">{r.coveringColleagueName || "—"}</span>
                </div>
                <div>
                  Supervisor:{" "}
                  <span
                    className={
                      r.supervisorDecision === "Approved"
                        ? "text-emerald-600"
                        : r.supervisorDecision === "Not approved"
                          ? "text-destructive"
                          : "text-amber-600"
                    }
                  >
                    {r.supervisorDecision}
                  </span>
                </div>
              </div>
              {r.reason && (
                <div className="text-[14px] text-muted-foreground pt-1 border-t border-border/60">
                  {r.reason}
                </div>
              )}
              {r.noticeUrgentExplanation && (
                <div className="text-[13px] text-amber-600 font-semibold">
                  ⚠ {r.noticeUrgentExplanation}
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {r.supervisorDecision === "Approved" && (
                  <>
                    <PrimaryButton
                      onClick={() => handleSupervisorDecision(r.id, "Revised dates approved")}
                    >
                      Revise Dates
                    </PrimaryButton>
                    <PrimaryButton onClick={() => handleSupervisorDecision(r.id, "Not approved")}>
                      Decline
                    </PrimaryButton>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="HR 10 — Leave Register"
        description="Auto-created on approval. HR Admin can view and correct with a reason."
        icon={CalendarDays}
        bodyClassName="space-y-3"
      >
        {leaveRegister.length === 0 ? (
          <EmptyState message="No leave register entries." />
        ) : (
          <div className="divide-y divide-border border border-border rounded-lg overflow-hidden bg-card">
            <div className="grid grid-cols-7 gap-2 p-2 bg-muted/30 text-[12px] font-semibold text-muted-foreground">
              <div>Reference</div>
              <div>Employee</div>
              <div>Type</div>
              <div>Dates</div>
              <div>Days</div>
              <div>Balance</div>
              <div>Status</div>
            </div>
            {leaveRegister.map((r) => (
              <div
                key={r.id}
                className="grid grid-cols-7 gap-2 p-2 text-[13px] hover:bg-muted/20 items-center"
              >
                <div className="font-mono text-[11px] text-primary">{r.reference}</div>
                <div className="text-foreground">{r.employeeName}</div>
                <div className="text-foreground">{r.leaveType}</div>
                <div className="text-foreground text-[12px]">
                  {r.startDate} → {r.endDate}
                </div>
                <div className="text-foreground font-semibold">{r.totalDays}</div>
                <div className="text-foreground">
                  {r.balanceBefore} → {r.balanceAfter}
                </div>
                <div>
                  {r.corrected ? (
                    <span className="text-amber-600 font-semibold">
                      Corrected: {r.correctionReason}
                    </span>
                  ) : (
                    <span className="text-emerald-600">Active</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="HR 11 — Extended / Recurring Sick Leave Review (Restricted)"
        description="Visible to HR Admin only. Opens when sick days pass the Settings threshold. Medical certificates on file."
        icon={Stethoscope}
        bodyClassName="space-y-3"
      >
        <InfoCallout tone="info">
          Restricted to HR Admin. Supervisors see dates only — no medical diagnoses in general
          attendance registers.
        </InfoCallout>
        {sickReviews.length === 0 ? (
          <EmptyState message="No extended sick leave reviews." />
        ) : (
          sickReviews.map((r) => (
            <div key={r.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RefChip>{r.reference}</RefChip>
                  <span className="font-bold text-foreground">{r.employeeName}</span>
                  <span className="text-muted-foreground">({r.employeeId})</span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-700">
                    RESTRICTED
                  </span>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[14px] text-muted-foreground">
                <div>
                  Total sick days:{" "}
                  <span className="text-foreground font-semibold">{r.totalSickDays}</span>
                </div>
                <div>
                  Review date: <span className="text-foreground">{r.reviewDate}</span>
                </div>
                <div>
                  Medical certificate:{" "}
                  <span
                    className={r.medicalCertificateOnFile ? "text-emerald-600" : "text-destructive"}
                  >
                    {r.medicalCertificateOnFile ? "✓ On file" : "✗ Missing"}
                  </span>
                </div>
              </div>
              {r.hrNotes && (
                <div className="text-[14px] text-muted-foreground pt-1 border-t border-border/60">
                  {r.hrNotes}
                </div>
              )}
            </div>
          ))
        )}
      </SectionCard>
    </div>
  );
}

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
  SafetyIncidentHR18,
  ActingAppointmentHR19,
  StaffBenefitHR20,
  BenefitType,
} from "../../../types/hr-extended-records";
import {
  INITIAL_SAFETY_INCIDENTS,
  INITIAL_ACTING_APPOINTMENTS,
  INITIAL_STAFF_BENEFITS,
  BENEFIT_AMOUNTS,
  ACTING_ALLOWANCE_PCT,
  ACTING_MIN_WORKING_DAYS,
  ACTING_MAX_MONTHS,
} from "../../../data/hr-extended-records";
import { AlertTriangle, UserCog, Gift } from "lucide-react";
import { useIMS } from "../../../ims-context";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

const workingDays = (start: string, end: string) => {
  const a = new Date(start);
  const b = new Date(end);
  if (isNaN(a.getTime()) || isNaN(b.getTime())) return 0;
  let count = 0;
  const cur = new Date(a);
  while (cur <= b) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) count++;
    cur.setDate(cur.getDate() + 1);
  }
  return count;
};

export function IncidentsActingBenefitsTab() {
  const { currentUser } = useIMS();
  const [incidents, setIncidents] = useState<SafetyIncidentHR18[]>(INITIAL_SAFETY_INCIDENTS);
  const [acting, setActing] = useState<ActingAppointmentHR19[]>(INITIAL_ACTING_APPOINTMENTS);
  const [benefits, setBenefits] = useState<StaffBenefitHR20[]>(INITIAL_STAFF_BENEFITS);
  const [showIncForm, setShowIncForm] = useState(false);
  const [showActForm, setShowActForm] = useState(false);
  const [showBenForm, setShowBenForm] = useState(false);

  const [incForm, setIncForm] = useState({
    incidentDate: "",
    location: "",
    description: "",
    severity: "Minor" as "Minor" | "Serious" | "Critical",
  });
  const [actForm, setActForm] = useState({
    employeeId: "",
    employeeName: "",
    actingRoleTitle: "",
    ownSalary: 0,
    higherRoleSalary: 0,
    salaryCurrency: "MWK" as "MWK" | "USD",
    startDate: "",
    endDate: "",
  });
  const [benForm, setBenForm] = useState({
    employeeId: "",
    employeeName: "",
    benefitType: "Funeral Assistance" as BenefitType,
  });

  const now = () => new Date().toISOString().replace("T", " ").substring(0, 16);

  const handleAddIncident = (e: React.FormEvent) => {
    e.preventDefault();
    if (!incForm.description.trim()) return;
    const newRec: SafetyIncidentHR18 = {
      id: `si18-${Date.now()}`,
      reference: `E2S-MW-HR18-2025-${Math.floor(1800 + Math.random() * 200)}`,
      entityId: "E2S-MW",
      reporterId: currentUser.id,
      reporterName: currentUser.name,
      incidentDate: incForm.incidentDate,
      location: incForm.location,
      description: incForm.description,
      severity: incForm.severity,
      followUpActions: [],
      status: "Submitted",
      signOff: {
        preparedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          signedAt: now(),
        },
      },
      createdAt: new Date().toISOString().substring(0, 10),
    };
    setIncidents([newRec, ...incidents]);
    setShowIncForm(false);
    setIncForm({ incidentDate: "", location: "", description: "", severity: "Minor" });
  };

  const handleToggleFollowUp = (id: string, actionId: string) => {
    setIncidents((prev) =>
      prev.map((s): SafetyIncidentHR18 =>
        s.id === id
          ? {
              ...s,
              followUpActions: s.followUpActions.map((f) =>
                f.id === actionId ? { ...f, done: !f.done } : f,
              ),
            }
          : s,
      ),
    );
  };

  const handleAddActing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actForm.employeeId.trim() || !actForm.startDate || !actForm.endDate) return;
    const days = workingDays(actForm.startDate, actForm.endDate);
    const valid = days >= ACTING_MIN_WORKING_DAYS && days <= ACTING_MAX_MONTHS * 22;
    const allowance = Math.round(
      (actForm.higherRoleSalary - actForm.ownSalary) * ACTING_ALLOWANCE_PCT * (days / 22),
    );
    const newRec: ActingAppointmentHR19 = {
      id: `aa19-${Date.now()}`,
      reference: `E2S-MW-HR19-2025-${Math.floor(1900 + Math.random() * 100)}`,
      entityId: "E2S-MW",
      employeeId: actForm.employeeId,
      employeeName: actForm.employeeName,
      actingRoleId: "acting",
      actingRoleTitle: actForm.actingRoleTitle,
      ownSalary: actForm.ownSalary,
      higherRoleSalary: actForm.higherRoleSalary,
      salaryCurrency: actForm.salaryCurrency,
      allowanceMethod: "75% of pay differential, prorated",
      allowanceAmount: Math.max(0, allowance),
      startDate: actForm.startDate,
      endDate: actForm.endDate,
      durationWorkingDays: days,
      durationValid: valid,
      financeReviewed: false,
      adminReviewed: false,
      edApproved: false,
      approvalRightsGranted: false,
      status: "Submitted",
      signOff: {
        preparedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          signedAt: now(),
        },
      },
      createdAt: new Date().toISOString().substring(0, 10),
    };
    setActing([newRec, ...acting]);
    setShowActForm(false);
    setActForm({
      employeeId: "",
      employeeName: "",
      actingRoleTitle: "",
      ownSalary: 0,
      higherRoleSalary: 0,
      salaryCurrency: "MWK",
      startDate: "",
      endDate: "",
    });
  };

  const handleActingReview = (
    id: string,
    stage: "financeReviewed" | "adminReviewed" | "edApproved",
  ) => {
    setActing((prev) =>
      prev.map((a): ActingAppointmentHR19 =>
        a.id === id && a.durationValid
          ? {
              ...a,
              [stage]: true,
              ...(stage === "edApproved"
                ? {
                    edApprovedBy: currentUser.name,
                    approvalRightsGranted: true,
                    status: "Approved",
                  }
                : {}),
            }
          : a,
      ),
    );
  };

  const handleAddBenefit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!benForm.employeeId.trim()) return;
    const cfg = BENEFIT_AMOUNTS.find((b) => b.type === benForm.benefitType)!;
    const newRec: StaffBenefitHR20 = {
      id: `sb20-${Date.now()}`,
      reference: `E2S-MW-HR20-2025-${Math.floor(2000 + Math.random() * 100)}`,
      entityId: "E2S-MW",
      employeeId: benForm.employeeId,
      employeeName: benForm.employeeName,
      benefitType: benForm.benefitType,
      amount: cfg.amount,
      currency: cfg.currency,
      eligibilityVerified: false,
      approverDecision: "Pending",
      status: "Submitted",
      signOff: {
        preparedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          signedAt: now(),
        },
      },
      createdAt: new Date().toISOString().substring(0, 10),
    };
    setBenefits([newRec, ...benefits]);
    setShowBenForm(false);
    setBenForm({ employeeId: "", employeeName: "", benefitType: "Funeral Assistance" });
  };

  const handleBenefitVerify = (id: string) => {
    setBenefits((prev) =>
      prev.map((b): StaffBenefitHR20 =>
        b.id === id
          ? { ...b, eligibilityVerified: true, eligibilityVerifiedBy: currentUser.name }
          : b,
      ),
    );
  };

  const handleBenefitApprove = (id: string, decision: "Approved" | "Declined") => {
    setBenefits((prev) =>
      prev.map((b): StaffBenefitHR20 =>
        b.id === id && b.eligibilityVerified
          ? {
              ...b,
              approverDecision: decision,
              approverName: currentUser.name,
              status: decision === "Approved" ? "Approved" : "Declined",
            }
          : b,
      ),
    );
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="HR 18 — Safety & Security Incident"
        description="Any employee can report. HR Admin and Lead Admin notified; ED notified for serious/critical incidents. Follow-up actions tracked to completion."
        icon={AlertTriangle}
        actions={
          <PrimaryButton onClick={() => setShowIncForm(!showIncForm)}>
            <AlertTriangle className="w-4 h-4" /> Report Incident
          </PrimaryButton>
        }
        bodyClassName="space-y-3"
      >
        {showIncForm && (
          <form
            onSubmit={handleAddIncident}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
          >
            <Field label="Incident Date" required>
              <input
                type="date"
                className={inputCls}
                value={incForm.incidentDate}
                onChange={(e) => setIncForm({ ...incForm, incidentDate: e.target.value })}
                required
              />
            </Field>
            <Field label="Location">
              <input
                className={inputCls}
                value={incForm.location}
                onChange={(e) => setIncForm({ ...incForm, location: e.target.value })}
              />
            </Field>
            <Field label="Severity" required>
              <select
                className={inputCls}
                value={incForm.severity}
                onChange={(e) =>
                  setIncForm({
                    ...incForm,
                    severity: e.target.value as "Minor" | "Serious" | "Critical",
                  })
                }
              >
                <option value="Minor">Minor</option>
                <option value="Serious">Serious</option>
                <option value="Critical">Critical</option>
              </select>
            </Field>
            <div className="col-span-full">
              <Field label="Description" required>
                <textarea
                  className={inputCls}
                  rows={2}
                  value={incForm.description}
                  onChange={(e) => setIncForm({ ...incForm, description: e.target.value })}
                  required
                />
              </Field>
            </div>
            <div className="col-span-full">
              <PrimaryButton type="submit">
                <AlertTriangle className="w-4 h-4" /> Submit Report
              </PrimaryButton>
            </div>
          </form>
        )}
        {incidents.length === 0 ? (
          <EmptyState message="No safety incidents." />
        ) : (
          incidents.map((s) => (
            <div key={s.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RefChip>{s.reference}</RefChip>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${s.severity === "Critical" ? "bg-red-500/10 text-red-700" : s.severity === "Serious" ? "bg-amber-500/10 text-amber-700" : "bg-muted text-muted-foreground"}`}
                  >
                    {s.severity}
                  </span>
                </div>
                <StatusBadge status={s.status} />
              </div>
              <div className="text-[14px] text-muted-foreground">
                {s.incidentDate} · {s.location} · Reported by{" "}
                <span className="text-foreground">{s.reporterName}</span>
              </div>
              <div className="text-[13px] text-muted-foreground pt-1 border-t border-border/60">
                {s.description}
              </div>
              {s.followUpActions.length > 0 && (
                <div className="space-y-1 pt-1">
                  <div className="text-[13px] font-semibold text-foreground">
                    Follow-up actions:
                  </div>
                  {s.followUpActions.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => handleToggleFollowUp(s.id, f.id)}
                      className="flex items-center gap-2 text-[13px] text-left w-full"
                    >
                      <span className={f.done ? "text-emerald-600" : "text-amber-600"}>
                        {f.done ? "✓" : "○"}
                      </span>
                      <span
                        className={
                          f.done ? "line-through text-muted-foreground" : "text-foreground"
                        }
                      >
                        {f.action}
                      </span>
                      <span className="text-muted-foreground">— {f.owner}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="HR 19 — Acting Appointment Authorization"
        description="Manager requests, Finance & Admin review, ED approves. Duration validated (min 15 working days, max 6 months). Allowance = 75% of pay differential, prorated. Higher-role approval rights granted for the acting dates only."
        icon={UserCog}
        actions={
          <PrimaryButton onClick={() => setShowActForm(!showActForm)}>
            <UserCog className="w-4 h-4" /> Request Acting
          </PrimaryButton>
        }
        bodyClassName="space-y-3"
      >
        <InfoCallout tone="info">
          Minimum {ACTING_MIN_WORKING_DAYS} working days, maximum {ACTING_MAX_MONTHS} months.
          Allowance = {Math.round(ACTING_ALLOWANCE_PCT * 100)}% of (higher role salary − own
          salary), prorated by working days.
        </InfoCallout>
        {showActForm && (
          <form
            onSubmit={handleAddActing}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
          >
            <Field label="Employee ID" required>
              <input
                className={inputCls}
                value={actForm.employeeId}
                onChange={(e) => setActForm({ ...actForm, employeeId: e.target.value })}
                required
              />
            </Field>
            <Field label="Employee Name">
              <input
                className={inputCls}
                value={actForm.employeeName}
                onChange={(e) => setActForm({ ...actForm, employeeName: e.target.value })}
              />
            </Field>
            <Field label="Acting Role Title" required>
              <input
                className={inputCls}
                value={actForm.actingRoleTitle}
                onChange={(e) => setActForm({ ...actForm, actingRoleTitle: e.target.value })}
                required
              />
            </Field>
            <Field label="Currency" required>
              <select
                className={inputCls}
                value={actForm.salaryCurrency}
                onChange={(e) =>
                  setActForm({ ...actForm, salaryCurrency: e.target.value as "MWK" | "USD" })
                }
              >
                <option value="MWK">MWK</option>
                <option value="USD">USD</option>
              </select>
            </Field>
            <Field label="Own Salary" required>
              <input
                type="number"
                className={inputCls}
                value={actForm.ownSalary}
                onChange={(e) => setActForm({ ...actForm, ownSalary: Number(e.target.value) })}
                required
              />
            </Field>
            <Field label="Higher Role Salary" required>
              <input
                type="number"
                className={inputCls}
                value={actForm.higherRoleSalary}
                onChange={(e) =>
                  setActForm({ ...actForm, higherRoleSalary: Number(e.target.value) })
                }
                required
              />
            </Field>
            <Field label="Start Date" required>
              <input
                type="date"
                className={inputCls}
                value={actForm.startDate}
                onChange={(e) => setActForm({ ...actForm, startDate: e.target.value })}
                required
              />
            </Field>
            <Field label="End Date" required>
              <input
                type="date"
                className={inputCls}
                value={actForm.endDate}
                onChange={(e) => setActForm({ ...actForm, endDate: e.target.value })}
                required
              />
            </Field>
            <div className="col-span-full">
              <PrimaryButton type="submit">
                <UserCog className="w-4 h-4" /> Submit Request
              </PrimaryButton>
            </div>
          </form>
        )}
        {acting.length === 0 ? (
          <EmptyState message="No acting appointments." />
        ) : (
          acting.map((a) => (
            <div key={a.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RefChip>{a.reference}</RefChip>
                  <span className="font-bold text-foreground">{a.employeeName}</span>
                  <span className="text-muted-foreground">({a.employeeId})</span>
                </div>
                <StatusBadge status={a.status} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[14px] text-muted-foreground">
                <div>
                  Role: <span className="text-foreground">{a.actingRoleTitle}</span>
                </div>
                <div>
                  Period:{" "}
                  <span className="text-foreground">
                    {a.startDate} → {a.endDate}
                  </span>
                </div>
                <div>
                  Duration:{" "}
                  <span className="text-foreground">{a.durationWorkingDays} working days</span>
                </div>
                <div>
                  Allowance:{" "}
                  <span className="text-foreground font-semibold">
                    {a.salaryCurrency} {a.allowanceAmount.toLocaleString()}
                  </span>
                </div>
                <div>
                  Duration valid:{" "}
                  <span className={a.durationValid ? "text-emerald-600" : "text-destructive"}>
                    {a.durationValid ? "✓" : "✗ Outside allowed range"}
                  </span>
                </div>
                <div>
                  Approval rights:{" "}
                  <span
                    className={
                      a.approvalRightsGranted ? "text-emerald-600" : "text-muted-foreground"
                    }
                  >
                    {a.approvalRightsGranted ? "Granted for acting dates" : "Not yet"}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {!a.financeReviewed && a.durationValid && (
                  <PrimaryButton onClick={() => handleActingReview(a.id, "financeReviewed")}>
                    Finance Review
                  </PrimaryButton>
                )}
                {a.financeReviewed && !a.adminReviewed && (
                  <PrimaryButton onClick={() => handleActingReview(a.id, "adminReviewed")}>
                    Admin Review
                  </PrimaryButton>
                )}
                {a.adminReviewed && !a.edApproved && (
                  <PrimaryButton onClick={() => handleActingReview(a.id, "edApproved")}>
                    ED Approval
                  </PrimaryButton>
                )}
              </div>
            </div>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="HR 20 — Staff Benefit Payment"
        description="Funeral assistance and wedding gift. HR verifies eligibility, an approver decides, payment goes through the Payment Voucher flow. Amounts from Settings (currently K100,000 each)."
        icon={Gift}
        actions={
          <PrimaryButton onClick={() => setShowBenForm(!showBenForm)}>
            <Gift className="w-4 h-4" /> New Benefit
          </PrimaryButton>
        }
        bodyClassName="space-y-3"
      >
        {showBenForm && (
          <form
            onSubmit={handleAddBenefit}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
          >
            <Field label="Employee ID" required>
              <input
                className={inputCls}
                value={benForm.employeeId}
                onChange={(e) => setBenForm({ ...benForm, employeeId: e.target.value })}
                required
              />
            </Field>
            <Field label="Employee Name">
              <input
                className={inputCls}
                value={benForm.employeeName}
                onChange={(e) => setBenForm({ ...benForm, employeeName: e.target.value })}
              />
            </Field>
            <Field label="Benefit Type" required>
              <select
                className={inputCls}
                value={benForm.benefitType}
                onChange={(e) =>
                  setBenForm({ ...benForm, benefitType: e.target.value as BenefitType })
                }
              >
                {BENEFIT_AMOUNTS.map((b) => (
                  <option key={b.type} value={b.type}>
                    {b.type} ({b.currency} {b.amount.toLocaleString()})
                  </option>
                ))}
              </select>
            </Field>
            <div className="col-span-full">
              <PrimaryButton type="submit">
                <Gift className="w-4 h-4" /> Submit Benefit Request
              </PrimaryButton>
            </div>
          </form>
        )}
        {benefits.length === 0 ? (
          <EmptyState message="No staff benefit payments." />
        ) : (
          benefits.map((b) => (
            <div key={b.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RefChip>{b.reference}</RefChip>
                  <span className="font-bold text-foreground">{b.employeeName}</span>
                  <span className="text-muted-foreground">({b.employeeId})</span>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <div className="text-[14px] text-muted-foreground">
                {b.benefitType} ·{" "}
                <span className="text-foreground font-semibold">
                  {b.currency} {b.amount.toLocaleString()}
                </span>
                {" · "}Eligibility:{" "}
                <span className={b.eligibilityVerified ? "text-emerald-600" : "text-amber-600"}>
                  {b.eligibilityVerified ? `✓ Verified by ${b.eligibilityVerifiedBy}` : "Pending"}
                </span>
              </div>
              {b.paymentVoucherRef && (
                <div className="text-[13px] text-muted-foreground">
                  Payment voucher:{" "}
                  <span className="font-mono text-foreground">{b.paymentVoucherRef}</span>
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {!b.eligibilityVerified && (
                  <PrimaryButton onClick={() => handleBenefitVerify(b.id)}>
                    Verify Eligibility
                  </PrimaryButton>
                )}
                {b.eligibilityVerified && b.approverDecision === "Pending" && (
                  <>
                    <PrimaryButton onClick={() => handleBenefitApprove(b.id, "Approved")}>
                      Approve
                    </PrimaryButton>
                    <PrimaryButton
                      onClick={() => handleBenefitApprove(b.id, "Declined")}
                      className="text-destructive"
                    >
                      Decline
                    </PrimaryButton>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </SectionCard>
    </div>
  );
}

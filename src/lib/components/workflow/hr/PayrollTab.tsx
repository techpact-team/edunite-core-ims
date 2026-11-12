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
import type { PayrollRunHR21, PayrollReconciliation } from "../../../types/hr-extended-records";
import {
  INITIAL_PAYROLL_RUNS,
  INITIAL_PAYROLL_RECONCILIATION,
} from "../../../data/hr-extended-records";
import { Wallet, Calculator } from "lucide-react";
import { useIMS } from "../../../ims-context";
import { printBrandedDocument } from "../../../branded-document";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

const fmtMWK = (n: number) => `MWK ${n.toLocaleString()}`;

export function PayrollTab() {
  const { currentUser } = useIMS();
  const [runs, setRuns] = useState<PayrollRunHR21[]>(INITIAL_PAYROLL_RUNS);
  const [recon] = useState<PayrollReconciliation>(INITIAL_PAYROLL_RECONCILIATION);
  const [showForm, setShowForm] = useState(false);
  const [payPeriod, setPayPeriod] = useState("");

  const now = () => new Date().toISOString().replace("T", " ").substring(0, 16);

  const handleCreateRun = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payPeriod.trim()) return;
    const seed = INITIAL_PAYROLL_RUNS[0];
    const baseLines = (seed ? seed.lines : []).map((l) => ({
      ...l,
      id: `pl-${Date.now()}-${l.employeeId}`,
      actingAllowance: 0,
      bonus: 0,
      benefitPayment: 0,
      overtime: 0,
      absenceAdjustment: 0,
      deductions: Math.round(l.grossSalary * 0.15),
      netPay: Math.round(l.grossSalary * 0.85),
    }));
    const totalGross = baseLines.reduce((s, l) => s + l.grossSalary, 0);
    const totalDeductions = baseLines.reduce((s, l) => s + l.deductions, 0);
    const newRec: PayrollRunHR21 = {
      id: `pr21-${Date.now()}`,
      reference: `E2S-MW-HR21-2025-${Math.floor(2100 + Math.random() * 900)}`,
      entityId: "E2S-MW",
      payPeriod: payPeriod,
      preparedById: currentUser.id,
      preparedByName: currentUser.name,
      lines: baseLines,
      totalGross,
      totalDeductions,
      totalNet: totalGross - totalDeductions,
      currency: "MWK",
      checklist: [
        { id: "c1", label: "Starters processed", done: false },
        { id: "c2", label: "Leavers processed", done: false },
        { id: "c3", label: "Acting allowances (ED approval)", done: false },
        { id: "c4", label: "Bonuses (ED approval)", done: false },
        { id: "c5", label: "Benefit payments", done: false },
        { id: "c6", label: "Overtime", done: false },
        { id: "c7", label: "Deductions", done: false },
        { id: "c8", label: "Absence adjustments", done: false },
      ],
      payslipsPublished: false,
      status: "Draft",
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
    setRuns([newRec, ...runs]);
    setShowForm(false);
    setPayPeriod("");
  };

  const advanceStage = (id: string, stage: "reviewed" | "approved" | "released" | "publish") => {
    setRuns((prev) =>
      prev.map((r): PayrollRunHR21 => {
        if (r.id !== id) return r;
        if (stage === "reviewed")
          return {
            ...r,
            reviewedById: currentUser.id,
            reviewedByName: currentUser.name,
            status: "In Review",
            signOff: {
              ...r.signOff,
              reviewedBy: {
                name: currentUser.name,
                role: currentUser.role,
                userId: currentUser.id,
                signedAt: now(),
                comments: "Reviewed.",
              },
            },
          };
        if (stage === "approved")
          return {
            ...r,
            approvedById: currentUser.id,
            approvedByName: currentUser.name,
            status: "Approved",
            signOff: {
              ...r.signOff,
              decidedBy: {
                name: currentUser.name,
                role: currentUser.role,
                userId: currentUser.id,
                decision: "Approved",
                signedAt: now(),
                comments: "Payroll approved.",
              },
            },
          };
        if (stage === "released")
          return {
            ...r,
            releasedById: currentUser.id,
            releasedByName: currentUser.name,
            status: "Locked",
            signOff: {
              ...r.signOff,
              executedBy: {
                name: currentUser.name,
                role: currentUser.role,
                userId: currentUser.id,
                signedAt: now(),
                evidenceRef: `BANK-LOT-${r.payPeriod}`,
              },
            },
          };
        if (stage === "publish") return { ...r, payslipsPublished: true };
        return r;
      }),
    );
  };

  return (
    <div className="space-y-4">
      <InfoCallout tone="info" icon={Wallet}>
        Payroll requires four different people: preparer, reviewer, approver and releaser. Starters,
        leavers and bank detail changes need independent verification. Payslips are published to
        each employee only.
      </InfoCallout>

      <SectionCard
        title="HR 21 — Monthly Payroll"
        description="Prepared from employee list, contracts, starters/leavers, acting allowances, bonuses, benefit payments, overtime, deductions and absence adjustments. Eight-point checklist; gross, deductions and net in MWK."
        icon={Wallet}
        actions={
          <PrimaryButton onClick={() => setShowForm(!showForm)}>
            <Wallet className="w-4 h-4" /> New Payroll Run
          </PrimaryButton>
        }
        bodyClassName="space-y-3"
      >
        {showForm && (
          <form
            onSubmit={handleCreateRun}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
          >
            <Field label="Pay Period (e.g. 2025-04)" required>
              <input
                className={inputCls}
                placeholder="2025-04"
                value={payPeriod}
                onChange={(e) => setPayPeriod(e.target.value)}
                required
              />
            </Field>
            <div className="col-span-full">
              <PrimaryButton type="submit">
                <Wallet className="w-4 h-4" /> Prepare Payroll
              </PrimaryButton>
            </div>
          </form>
        )}
        {runs.length === 0 ? (
          <EmptyState message="No payroll runs." />
        ) : (
          runs.map((r) => (
            <div key={r.id} className="p-4 rounded-lg border border-border bg-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RefChip>{r.reference}</RefChip>
                  <span className="text-muted-foreground">Period: {r.payPeriod}</span>
                </div>
                <StatusBadge status={r.status} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap1 text-[14px] text-muted-foreground">
                <div>
                  Prepared by: <span className="text-foreground">{r.preparedByName}</span>
                </div>
                <div>
                  Reviewed by: <span className="text-foreground">{r.reviewedByName ?? "—"}</span>
                </div>
                <div>
                  Approved by: <span className="text-foreground">{r.approvedByName ?? "—"}</span>
                </div>
                <div>
                  Released by: <span className="text-foreground">{r.releasedByName ?? "—"}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center bg-muted/30 rounded-lg p-3">
                <div>
                  <div className="text-[12px] text-muted-foreground">Gross</div>
                  <div className="font-bold text-foreground text-[15px]">
                    {fmtMWK(r.totalGross)}
                  </div>
                </div>
                <div>
                  <div className="text-[12px] text-muted-foreground">Deductions</div>
                  <div className="font-bold text-foreground text-[15px]">
                    {fmtMWK(r.totalDeductions)}
                  </div>
                </div>
                <div>
                  <div className="text-[12px] text-muted-foreground">Net</div>
                  <div className="font-bold text-emerald-600 text-[15px]">{fmtMWK(r.totalNet)}</div>
                </div>
              </div>

              <div className="border border-border rounded-lg overflow-hidden">
                <div className="grid grid-cols-4 gap-2 p-2 bg-muted/30 text-[12px] font-semibold text-muted-foreground">
                  <div>Employee</div>
                  <div>Gross</div>
                  <div>Deductions</div>
                  <div>Net</div>
                </div>
                {r.lines.map((l) => (
                  <div
                    key={l.id}
                    className="grid grid-cols-4 gap-2 p-2 text-[13px] border-t border-border/60"
                  >
                    <div className="text-foreground">{l.employeeName}</div>
                    <div className="text-muted-foreground">{l.grossSalary.toLocaleString()}</div>
                    <div className="text-muted-foreground">{l.deductions.toLocaleString()}</div>
                    <div className="text-foreground font-semibold flex items-center justify-between">
                      <span>{l.netPay.toLocaleString()}</span>
                      {r.payslipsPublished && (
                        <button
                          type="button"
                          onClick={() =>
                            printBrandedDocument({
                              title: "Payslip",
                              reference: `${r.reference} · ${l.employeeId}`,
                              subtitle: `Pay period ${r.payPeriod}`,
                              fields: [
                                { label: "Employee", value: l.employeeName },
                                { label: "Employee ID", value: l.employeeId },
                                { label: "Pay Period", value: r.payPeriod },
                                { label: "Gross Salary", value: fmtMWK(l.grossSalary) },
                                { label: "Acting Allowance", value: fmtMWK(l.actingAllowance) },
                                { label: "Bonus", value: fmtMWK(l.bonus) },
                                { label: "Benefit Payment", value: fmtMWK(l.benefitPayment) },
                                { label: "Overtime", value: fmtMWK(l.overtime) },
                                { label: "Deductions", value: fmtMWK(l.deductions) },
                                { label: "Absence Adjustment", value: fmtMWK(l.absenceAdjustment) },
                                { label: "Net Pay", value: fmtMWK(l.netPay) },
                              ],
                              footerNote:
                                "Confidential — this payslip was generated by the Edunite2Serve Integrated Management System and is intended for the named employee only.",
                            })
                          }
                          className="text-[12px] text-primary hover:underline font-semibold"
                        >
                          PDF
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-[13px] font-semibold text-foreground pt-1">
                8-point checklist:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {r.checklist.map((c) => (
                  <div key={c.id} className="text-[13px] flex items-center gap-2">
                    <span className={c.done ? "text-emerald-600" : "text-amber-600"}>
                      {c.done ? "✓" : "○"}
                    </span>
                    <span
                      className={c.done ? "text-muted-foreground line-through" : "text-foreground"}
                    >
                      {c.label}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                {!r.reviewedById && (
                  <PrimaryButton onClick={() => advanceStage(r.id, "reviewed")}>
                    Finance Management Review
                  </PrimaryButton>
                )}
                {r.reviewedById && !r.approvedById && (
                  <PrimaryButton onClick={() => advanceStage(r.id, "approved")}>
                    ED Approval
                  </PrimaryButton>
                )}
                {r.approvedById && !r.releasedById && (
                  <PrimaryButton onClick={() => advanceStage(r.id, "released")}>
                    Finance Admin Release
                  </PrimaryButton>
                )}
                {r.approvedById && !r.payslipsPublished && (
                  <PrimaryButton onClick={() => advanceStage(r.id, "publish")}>
                    Publish Payslips
                  </PrimaryButton>
                )}
                {r.payslipsPublished && (
                  <span className="text-emerald-600 font-semibold text-[13px] self-center">
                    ✓ Payslips published to each employee
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="HR 21 — Payroll Reconciliation"
        description="Gross − deductions = net; net equals bank payments; opening liability + charge − remittance = closing liability."
        icon={Calculator}
        bodyClassName="space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-4 rounded-lg border border-border bg-muted/20 space-y-1 text-[14px]">
            <div className="font-semibold text-foreground">Pay equation</div>
            <div className="text-muted-foreground">
              Gross: <span className="text-foreground font-semibold">{fmtMWK(recon.gross)}</span>
            </div>
            <div className="text-muted-foreground">
              Deductions:{" "}
              <span className="text-foreground font-semibold">{fmtMWK(recon.deductions)}</span>
            </div>
            <div className="text-muted-foreground">
              Net: <span className="text-foreground font-semibold">{fmtMWK(recon.net)}</span>
            </div>
            <div className="text-muted-foreground pt-1 border-t border-border/60">
              Net = bank payments:{" "}
              <span
                className={
                  recon.netEqualsBankPayments
                    ? "text-emerald-600 font-semibold"
                    : "text-destructive"
                }
              >
                {recon.netEqualsBankPayments ? "✓ Balanced" : "✗ Mismatch"}
              </span>
            </div>
          </div>
          <div className="p-4 rounded-lg border border-border bg-muted/20 space-y-1 text-[14px]">
            <div className="font-semibold text-foreground">Liability roll-forward</div>
            <div className="text-muted-foreground">
              Opening liability:{" "}
              <span className="text-foreground font-semibold">
                {fmtMWK(recon.openingLiability)}
              </span>
            </div>
            <div className="text-muted-foreground">
              Charge: <span className="text-foreground font-semibold">{fmtMWK(recon.charge)}</span>
            </div>
            <div className="text-muted-foreground">
              Remittance:{" "}
              <span className="text-foreground font-semibold">{fmtMWK(recon.remittance)}</span>
            </div>
            <div className="text-muted-foreground pt-1 border-t border-border/60">
              Closing liability:{" "}
              <span className="text-foreground font-semibold">
                {fmtMWK(recon.closingLiability)}
              </span>
            </div>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}

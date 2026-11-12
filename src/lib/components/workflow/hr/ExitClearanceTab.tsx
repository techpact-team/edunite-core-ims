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
  SeparationClearanceHR22,
  HandoverNotesHR23,
  ExitInterviewHR24,
  FinalEntitlements,
  IdCardRecordHR25,
  PolicyAmendmentHR26,
  SeparationReason,
} from "../../../types/hr-extended-records";
import {
  INITIAL_SEPARATIONS,
  INITIAL_HANDOVER_NOTES,
  INITIAL_EXIT_INTERVIEWS,
  INITIAL_FINAL_ENTITLEMENTS,
  INITIAL_ID_CARDS,
  INITIAL_POLICY_AMENDMENTS,
} from "../../../data/hr-extended-records";
import { LogOut, ClipboardList, MessageSquare, IdCard, FileEdit, Wallet } from "lucide-react";
import { useIMS } from "../../../ims-context";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

const fmtMWK = (n: number) => `MWK ${n.toLocaleString()}`;

export function ExitClearanceTab() {
  const { currentUser } = useIMS();
  const [separations, setSeparations] = useState<SeparationClearanceHR22[]>(INITIAL_SEPARATIONS);
  const [handovers, setHandovers] = useState<HandoverNotesHR23[]>(INITIAL_HANDOVER_NOTES);
  const [exitInterviews, setExitInterviews] =
    useState<ExitInterviewHR24[]>(INITIAL_EXIT_INTERVIEWS);
  const [finalEnt, setFinalEnt] = useState<FinalEntitlements[]>(INITIAL_FINAL_ENTITLEMENTS);
  const [idCards, setIdCards] = useState<IdCardRecordHR25[]>(INITIAL_ID_CARDS);
  const [amendments, setAmendments] = useState<PolicyAmendmentHR26[]>(INITIAL_POLICY_AMENDMENTS);
  const [showSepForm, setShowSepForm] = useState(false);
  const [showAmdForm, setShowAmdForm] = useState(false);
  const [sepForm, setSepForm] = useState({
    employeeId: "",
    employeeName: "",
    reason: "Resignation" as SeparationReason,
    effectiveDate: "",
    isDeathCase: false,
    authorizedRepresentative: "",
    authorityReference: "",
  });
  const [amdForm, setAmdForm] = useState({
    policyId: "",
    policyTitle: "",
    currentVersion: "",
    newVersion: "",
    amendmentSummary: "",
  });

  const now = () => new Date().toISOString().replace("T", " ").substring(0, 16);

  const handleAddSeparation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sepForm.employeeId.trim() || !sepForm.effectiveDate) return;
    const isDeath = sepForm.reason === "Death";
    const newRec: SeparationClearanceHR22 = {
      id: `sc22-${Date.now()}`,
      reference: `E2S-MW-HR22-2025-${Math.floor(2200 + Math.random() * 800)}`,
      entityId: "E2S-MW",
      employeeId: sepForm.employeeId,
      employeeName: sepForm.employeeName,
      reason: sepForm.reason,
      effectiveDate: sepForm.effectiveDate,
      isDeathCase: isDeath,
      ...(isDeath && sepForm.authorizedRepresentative
        ? { authorizedRepresentative: sepForm.authorizedRepresentative }
        : {}),
      ...(isDeath && sepForm.authorityReference
        ? { authorityReference: sepForm.authorityReference }
        : {}),
      clearanceTasks: [
        { id: "t1", label: "Handover of project files", owner: "Supervisor", done: false },
        { id: "t2", label: "Return of equipment", owner: "ICT", done: false },
        { id: "t3", label: "Return of Staff ID card", owner: "HR", done: false },
        { id: "t4", label: "Records transfer", owner: "Records", done: false },
        { id: "t5", label: "Access closure (system accounts)", owner: "Lead Admin", done: false },
        {
          id: "t6",
          label: "Financial clearance (outstanding advances)",
          owner: "Finance",
          done: false,
        },
      ],
      outstandingAdvances: 0,
      accessDisabled: false,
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
    setSeparations([newRec, ...separations]);
    setShowSepForm(false);
    setSepForm({
      employeeId: "",
      employeeName: "",
      reason: "Resignation",
      effectiveDate: "",
      isDeathCase: false,
      authorizedRepresentative: "",
      authorityReference: "",
    });
  };

  const handleToggleTask = (id: string, taskId: string) => {
    setSeparations((prev) =>
      prev.map((s): SeparationClearanceHR22 =>
        s.id === id
          ? {
              ...s,
              clearanceTasks: s.clearanceTasks.map((t) =>
                t.id === taskId ? { ...t, done: !t.done } : t,
              ),
            }
          : s,
      ),
    );
  };

  const handleDisableAccess = (id: string) => {
    setSeparations((prev) =>
      prev.map((s): SeparationClearanceHR22 =>
        s.id === id ? { ...s, accessDisabled: true, status: "Filed" } : s,
      ),
    );
  };

  const handleAddAmendment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amdForm.policyId.trim() || !amdForm.newVersion.trim()) return;
    const newRec: PolicyAmendmentHR26 = {
      id: `pa26-${Date.now()}`,
      reference: `E2S-MW-HR26-2025-${Math.floor(2600 + Math.random() * 400)}`,
      entityId: "E2S-MW",
      policyId: amdForm.policyId,
      policyTitle: amdForm.policyTitle,
      currentVersion: amdForm.currentVersion,
      newVersion: amdForm.newVersion,
      amendmentSummary: amdForm.amendmentSummary,
      approvedBy: currentUser.name,
      approvalDate: new Date().toISOString().substring(0, 10),
      triggersReAcknowledgement: true,
      status: "Approved",
      signOff: {
        preparedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          signedAt: now(),
        },
        decidedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          decision: "Approved",
          signedAt: now(),
          comments: "New version published — re-acknowledgement required.",
        },
      },
      createdAt: new Date().toISOString().substring(0, 10),
    };
    setAmendments([newRec, ...amendments]);
    setShowAmdForm(false);
    setAmdForm({
      policyId: "",
      policyTitle: "",
      currentVersion: "",
      newVersion: "",
      amendmentSummary: "",
    });
  };

  return (
    <div className="space-y-4">
      <InfoCallout tone="info" icon={LogOut}>
        Separation opens on confirmed resignation, contract expiry, termination, retirement, death
        or other. Access is disabled on the effective date. Death cases skip employee signatures and
        exit interview, and require an authorized representative with a recorded authority reference
        before any payment.
      </InfoCallout>

      <SectionCard
        title="HR 22 — Separation & Clearance"
        description="Tasks for handover, equipment/ID return, records transfer, access closure and financial clearance (showing outstanding advances). Access disabled on effective date."
        icon={LogOut}
        actions={
          <PrimaryButton onClick={() => setShowSepForm(!showSepForm)}>
            <LogOut className="w-4 h-4" /> Open Separation
          </PrimaryButton>
        }
        bodyClassName="space-y-3"
      >
        {showSepForm && (
          <form
            onSubmit={handleAddSeparation}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
          >
            <Field label="Employee ID" required>
              <input
                className={inputCls}
                value={sepForm.employeeId}
                onChange={(e) => setSepForm({ ...sepForm, employeeId: e.target.value })}
                required
              />
            </Field>
            <Field label="Employee Name">
              <input
                className={inputCls}
                value={sepForm.employeeName}
                onChange={(e) => setSepForm({ ...sepForm, employeeName: e.target.value })}
              />
            </Field>
            <Field label="Reason" required>
              <select
                className={inputCls}
                value={sepForm.reason}
                onChange={(e) =>
                  setSepForm({
                    ...sepForm,
                    reason: e.target.value as SeparationReason,
                    isDeathCase: e.target.value === "Death",
                  })
                }
              >
                <option value="Resignation">Resignation</option>
                <option value="Contract Expiry">Contract Expiry</option>
                <option value="Termination">Termination</option>
                <option value="Retirement">Retirement</option>
                <option value="Death">Death</option>
                <option value="Other">Other</option>
              </select>
            </Field>
            <Field label="Effective Date" required>
              <input
                type="date"
                className={inputCls}
                value={sepForm.effectiveDate}
                onChange={(e) => setSepForm({ ...sepForm, effectiveDate: e.target.value })}
                required
              />
            </Field>
            {sepForm.reason === "Death" && (
              <>
                <Field label="Authorized Representative">
                  <input
                    className={inputCls}
                    value={sepForm.authorizedRepresentative}
                    onChange={(e) =>
                      setSepForm({ ...sepForm, authorizedRepresentative: e.target.value })
                    }
                  />
                </Field>
                <Field label="Authority Reference">
                  <input
                    className={inputCls}
                    value={sepForm.authorityReference}
                    onChange={(e) => setSepForm({ ...sepForm, authorityReference: e.target.value })}
                  />
                </Field>
              </>
            )}
            <div className="col-span-full">
              <PrimaryButton type="submit">
                <LogOut className="w-4 h-4" /> Create Separation
              </PrimaryButton>
            </div>
          </form>
        )}
        {separations.length === 0 ? (
          <EmptyState message="No separation records." />
        ) : (
          separations.map((s) => (
            <div key={s.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RefChip>{s.reference}</RefChip>
                  <span className="font-bold text-foreground">{s.employeeName}</span>
                  <span className="text-muted-foreground">({s.employeeId})</span>
                </div>
                <StatusBadge status={s.status} />
              </div>
              <div className="text-[14px] text-muted-foreground">
                Reason: <span className="text-foreground">{s.reason}</span> · Effective:{" "}
                <span className="text-foreground">{s.effectiveDate}</span>
                {s.isDeathCase && (
                  <span className="text-amber-600">
                    {" "}
                    · Death case — authorized rep: {s.authorizedRepresentative ?? "required"} (
                    {s.authorityReference ?? "ref required"})
                  </span>
                )}
              </div>
              <div className="space-y-1 pt-1 border-t border-border/60">
                {s.clearanceTasks.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => handleToggleTask(s.id, t.id)}
                    className="flex items-center gap-2 text-[13px] text-left w-full"
                  >
                    <span className={t.done ? "text-emerald-600" : "text-amber-600"}>
                      {t.done ? "✓" : "○"}
                    </span>
                    <span
                      className={t.done ? "line-through text-muted-foreground" : "text-foreground"}
                    >
                      {t.label}
                    </span>
                    <span className="text-muted-foreground">— {t.owner}</span>
                  </button>
                ))}
              </div>
              <div className="text-[13px] text-muted-foreground">
                Outstanding advances:{" "}
                <span className="text-foreground font-semibold">
                  {fmtMWK(s.outstandingAdvances)}
                </span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {!s.accessDisabled && (
                  <PrimaryButton onClick={() => handleDisableAccess(s.id)}>
                    Disable Access (Effective Date)
                  </PrimaryButton>
                )}
                {s.accessDisabled && (
                  <span className="text-emerald-600 font-semibold text-[13px] self-center">
                    ✓ Access disabled
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="HR 23 — Handover Notes"
        description="Templated handover notes from the separating employee to the receiver."
        icon={ClipboardList}
        bodyClassName="space-y-3"
      >
        {handovers.length === 0 ? (
          <EmptyState message="No handover notes." />
        ) : (
          handovers.map((h) => (
            <div key={h.id} className="p-4 rounded-lg border border-border bg-card space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <RefChip>{h.reference}</RefChip>
                <StatusBadge status={h.status} />
              </div>
              <div className="text-[14px] text-muted-foreground">
                From <span className="text-foreground">{h.employeeName}</span> to{" "}
                <span className="text-foreground">{h.receiverName}</span>
              </div>
              <div className="text-[13px] text-muted-foreground pt-1 border-t border-border/60">
                {h.notes}
              </div>
              <div className="text-[12px] text-muted-foreground">
                Template: <span className="font-mono text-foreground">{h.template}</span>
              </div>
            </div>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="HR 24 — Exit Interview"
        description="Offered, not forced, and not held by the employee's own manager."
        icon={MessageSquare}
        bodyClassName="space-y-3"
      >
        {exitInterviews.length === 0 ? (
          <EmptyState message="No exit interviews." />
        ) : (
          exitInterviews.map((e) => (
            <div key={e.id} className="p-4 rounded-lg border border-border bg-card space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <RefChip>{e.reference}</RefChip>
                <StatusBadge status={e.status} />
              </div>
              <div className="text-[14px] text-muted-foreground">
                Employee: <span className="text-foreground">{e.employeeName}</span> · Interviewer:{" "}
                <span className="text-foreground">{e.interviewerName}</span>
              </div>
              <div className="text-[13px] text-muted-foreground">
                Offered:{" "}
                <span className={e.isOffered ? "text-emerald-600" : "text-muted-foreground"}>
                  {e.isOffered ? "✓" : "—"}
                </span>
                {" · "}Conducted by non-manager:{" "}
                <span
                  className={e.conductedByNotOwnManager ? "text-emerald-600" : "text-destructive"}
                >
                  {e.conductedByNotOwnManager ? "✓" : "✗"}
                </span>
              </div>
              {e.responses && (
                <div className="text-[13px] text-muted-foreground pt-1 border-t border-border/60">
                  {e.responses}
                </div>
              )}
            </div>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="HR 21 (part 2) — Final Entitlements"
        description="Calculated from payroll and leave balances. Any deduction needs HR Admin and ED approval with a recorded reason. Death cases require an authorized representative."
        icon={Wallet}
        bodyClassName="space-y-3"
      >
        {finalEnt.length === 0 ? (
          <EmptyState message="No final entitlement records." />
        ) : (
          finalEnt.map((f) => (
            <div key={f.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <RefChip>{f.reference}</RefChip>
                <StatusBadge status={f.status} />
              </div>
              <div className="text-[14px] text-muted-foreground">
                Employee: <span className="text-foreground">{f.employeeName}</span>
                {f.isDeathCase && (
                  <span className="text-amber-600">
                    {" "}
                    · Death case — authorized rep: {f.authorizedRepresentative} (
                    {f.authorityReference})
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[13px] bg-muted/30 rounded-lg p-3">
                <div>
                  <div className="text-muted-foreground">Final salary</div>
                  <div className="font-semibold text-foreground">{fmtMWK(f.finalSalary)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Accrued leave</div>
                  <div className="font-semibold text-foreground">
                    {fmtMWK(f.accruedLeavePayment)}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Deductions</div>
                  <div className="font-semibold text-foreground">{fmtMWK(f.deductions)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Net payable</div>
                  <div className="font-semibold text-emerald-600">{fmtMWK(f.netPayable)}</div>
                </div>
              </div>
              {f.deductionApproved && (
                <div className="text-[13px] text-muted-foreground">
                  Deduction approved by{" "}
                  <span className="text-foreground">{f.deductionApprovedBy}</span> —{" "}
                  {f.deductionReason}
                </div>
              )}
            </div>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="HR 25 — Identity & Business Card Register"
        description="Issue, replace and return. Return is a clearance task."
        icon={IdCard}
        bodyClassName="space-y-3"
      >
        {idCards.length === 0 ? (
          <EmptyState message="No ID/business card records." />
        ) : (
          idCards.map((c) => (
            <div
              key={c.id}
              className="p-3 rounded-lg border border-border bg-card flex flex-wrap items-center justify-between gap-2 text-[14px]"
            >
              <div className="flex flex-wrap items-center gap-2">
                <RefChip>{c.reference}</RefChip>
                <span className="font-semibold text-foreground">{c.action}</span>
                <span className="text-muted-foreground">
                  {c.cardType} — {c.employeeName} ({c.employeeId})
                </span>
              </div>
              <div className="flex items-center gap-2">
                {c.isClearanceTask && (
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-700">
                    CLEARANCE
                  </span>
                )}
                <StatusBadge status={c.status} />
              </div>
            </div>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="HR 26 — Policy Review & Amendment"
        description="Versioned policy library. An approved amendment creates a new version and triggers re-acknowledgement for all staff."
        icon={FileEdit}
        actions={
          <PrimaryButton onClick={() => setShowAmdForm(!showAmdForm)}>
            <FileEdit className="w-4 h-4" /> New Amendment
          </PrimaryButton>
        }
        bodyClassName="space-y-3"
      >
        {showAmdForm && (
          <form
            onSubmit={handleAddAmendment}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
          >
            <Field label="Policy ID" required>
              <input
                className={inputCls}
                value={amdForm.policyId}
                onChange={(e) => setAmdForm({ ...amdForm, policyId: e.target.value })}
                required
              />
            </Field>
            <Field label="Policy Title" required>
              <input
                className={inputCls}
                value={amdForm.policyTitle}
                onChange={(e) => setAmdForm({ ...amdForm, policyTitle: e.target.value })}
                required
              />
            </Field>
            <Field label="Current Version" required>
              <input
                className={inputCls}
                value={amdForm.currentVersion}
                onChange={(e) => setAmdForm({ ...amdForm, currentVersion: e.target.value })}
                required
              />
            </Field>
            <Field label="New Version" required>
              <input
                className={inputCls}
                value={amdForm.newVersion}
                onChange={(e) => setAmdForm({ ...amdForm, newVersion: e.target.value })}
                required
              />
            </Field>
            <div className="col-span-full">
              <Field label="Amendment Summary">
                <textarea
                  className={inputCls}
                  rows={2}
                  value={amdForm.amendmentSummary}
                  onChange={(e) => setAmdForm({ ...amdForm, amendmentSummary: e.target.value })}
                />
              </Field>
            </div>
            <div className="col-span-full">
              <PrimaryButton type="submit">
                <FileEdit className="w-4 h-4" /> Publish New Version
              </PrimaryButton>
            </div>
          </form>
        )}
        {amendments.length === 0 ? (
          <EmptyState message="No policy amendments." />
        ) : (
          amendments.map((a) => (
            <div key={a.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RefChip>{a.reference}</RefChip>
                  <span className="font-bold text-foreground">{a.policyTitle}</span>
                </div>
                <StatusBadge status={a.status} />
              </div>
              <div className="text-[14px] text-muted-foreground">
                Version: <span className="font-mono text-foreground">{a.currentVersion}</span> →{" "}
                <span className="font-mono text-foreground font-semibold">{a.newVersion}</span>
                {" · "}Approved by <span className="text-foreground">{a.approvedBy}</span> on{" "}
                {a.approvalDate}
              </div>
              {a.amendmentSummary && (
                <div className="text-[13px] text-muted-foreground pt-1 border-t border-border/60">
                  {a.amendmentSummary}
                </div>
              )}
              {a.triggersReAcknowledgement && (
                <div className="text-[13px] text-amber-600 font-semibold">
                  ⚠ Re-acknowledgement required for all staff
                </div>
              )}
            </div>
          ))
        )}
      </SectionCard>
    </div>
  );
}

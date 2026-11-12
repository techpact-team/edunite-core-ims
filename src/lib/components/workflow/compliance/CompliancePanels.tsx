import React, { useState } from "react";
import { usePersistedState } from "../../../use-persisted-state";
import {
  SectionCard,
  StatusBadge,
  EmptyState,
  RefChip,
  Field,
  PrimaryButton,
  SecondaryButton,
} from "../../ui-primitives";
import {
  CalendarClock,
  ClipboardCheck,
  Landmark,
  Link2,
  ListChecks,
  KeySquare,
  CalendarDays,
  Gauge,
  Settings,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import {
  StatutoryComplianceEntryF45,
  PayrollStatutoryVerificationF41,
  BoardOversightF42,
  ProcToPayEvidenceF43,
  InternalComplianceReviewF33,
  SoDAccessReviewF47,
  AuditCalendar,
  ReadinessAssessment,
  ComplianceAuditSettings,
} from "../../../types/compliance-audit-records";
import {
  INITIAL_STATUTORY,
  INITIAL_PAYROLL_VERIFICATION,
  INITIAL_BOARD_OVERSIGHT,
  INITIAL_PROC_TO_PAY,
  INITIAL_INTERNAL_REVIEWS,
  INITIAL_SOD_REVIEWS,
  INITIAL_AUDIT_CALENDARS,
  INITIAL_READINESS,
  INITIAL_COMPLIANCE_SETTINGS,
} from "../../../data/compliance-audit-records";
import { LegalEntityId } from "../../../types/master-workflow";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

type EntityFilter = <T extends { entityId: LegalEntityId }>(l: T[]) => T[];

export function StatutoryPanel({
  filter,
  isAuditor,
}: {
  filter: EntityFilter;
  isAuditor: boolean;
}) {
  const [items, setItems] = usePersistedState<StatutoryComplianceEntryF45[]>(
    "statutory",
    INITIAL_STATUTORY,
  );
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    obligation: "",
    source: "",
    effectivePeriod: "",
    rateOrBasis: "",
    deadline: "",
    owner: "",
    verifierName: "",
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.obligation.trim() || !form.verifierName.trim()) {
      toast.error(
        "Entries are created only after verification by an adviser or responsible officer.",
      );
      return;
    }
    const rec: StatutoryComplianceEntryF45 = {
      id: `sc45-${Date.now()}`,
      reference: `E2S-MW-F45-2025-${Math.floor(1000 + Math.random() * 9000)}`,
      entityId: "E2S-MW",
      obligation: form.obligation,
      source: form.source,
      effectivePeriod: form.effectivePeriod,
      rateOrBasis: form.rateOrBasis,
      deadline: form.deadline,
      owner: form.owner,
      evidenceRef: "",
      verifiedByAdviser: true,
      verifierName: form.verifierName,
      status: "Upcoming",
      createdAt: new Date().toISOString().substring(0, 10),
    };
    setItems([rec, ...items]);
    setShowForm(false);
    setForm({
      obligation: "",
      source: "",
      effectivePeriod: "",
      rateOrBasis: "",
      deadline: "",
      owner: "",
      verifierName: "",
    });
    toast.success("Statutory obligation added (verified).");
  };

  const list = filter(items);

  return (
    <SectionCard
      title="F45 — Statutory Compliance Calendar"
      description="Per entity. Entries created only after verification by an adviser. Reminders before each deadline; overdue items escalate."
      icon={CalendarClock}
      actions={
        !isAuditor && (
          <PrimaryButton onClick={() => setShowForm(!showForm)}>
            <Plus className="w-4 h-4" /> Add Obligation
          </PrimaryButton>
        )
      }
      bodyClassName="space-y-3"
    >
      {showForm && (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
        >
          <Field label="Obligation" required>
            <input
              className={inputCls}
              value={form.obligation}
              onChange={(e) => setForm({ ...form, obligation: e.target.value })}
              required
            />
          </Field>
          <Field label="Source">
            <input
              className={inputCls}
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
            />
          </Field>
          <Field label="Effective Period">
            <input
              className={inputCls}
              value={form.effectivePeriod}
              onChange={(e) => setForm({ ...form, effectivePeriod: e.target.value })}
            />
          </Field>
          <Field label="Rate / Basis">
            <input
              className={inputCls}
              value={form.rateOrBasis}
              onChange={(e) => setForm({ ...form, rateOrBasis: e.target.value })}
            />
          </Field>
          <Field label="Deadline">
            <input
              type="date"
              className={inputCls}
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </Field>
          <Field label="Owner">
            <input
              className={inputCls}
              value={form.owner}
              onChange={(e) => setForm({ ...form, owner: e.target.value })}
            />
          </Field>
          <Field label="Verifier (adviser)" required className="md:col-span-2">
            <input
              className={inputCls}
              value={form.verifierName}
              onChange={(e) => setForm({ ...form, verifierName: e.target.value })}
              required
            />
          </Field>
          <div className="col-span-full">
            <PrimaryButton type="submit">Add (Verified)</PrimaryButton>
          </div>
        </form>
      )}
      {list.length === 0 ? (
        <EmptyState message="No statutory obligations." />
      ) : (
        list.map((s) => (
          <div key={s.id} className="p-4 rounded-lg border border-border bg-card space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <RefChip>{s.reference}</RefChip>
              <StatusBadge status={s.status} />
            </div>
            <div className="font-semibold text-foreground text-[15px]">{s.obligation}</div>
            <div className="text-[14px] text-muted-foreground">
              Source: {s.source} · Period: {s.effectivePeriod} · Deadline: {s.deadline} · Owner:{" "}
              {s.owner}
            </div>
            <div className="text-[13px] text-muted-foreground">
              Verified by: {s.verifierName || "Not verified"} {s.verifiedByAdviser ? "✓" : "⚠"}
            </div>
          </div>
        ))
      )}
    </SectionCard>
  );
}

export function PayrollVerifyPanel({ filter }: { filter: EntityFilter }) {
  const [items, setItems] = usePersistedState<PayrollStatutoryVerificationF41[]>(
    "payrollVerification",
    INITIAL_PAYROLL_VERIFICATION,
  );

  const toggle = (id: string, itemId: string, field: "evidenceAttached" | "accepted") => {
    setItems((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              checklist: p.checklist.map((c) =>
                c.id === itemId ? { ...c, [field]: !c[field] } : c,
              ),
            }
          : p,
      ),
    );
  };

  const list = filter(items);

  return (
    <SectionCard
      title="F41 — Payroll & Statutory Verification"
      description="Checklist per payroll month and filing, with evidence and acceptance confirmations."
      icon={ClipboardCheck}
      bodyClassName="space-y-3"
    >
      {list.length === 0 ? (
        <EmptyState message="No payroll verification records." />
      ) : (
        list.map((p) => (
          <div key={p.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <RefChip>{p.reference}</RefChip>
              <StatusBadge status={p.status} />
            </div>
            <div className="text-[14px] text-muted-foreground">
              Month: <span className="text-foreground">{p.payrollMonth}</span> · Filing:{" "}
              {p.filingType}
            </div>
            <div className="space-y-1.5 pt-1 border-t border-border/60">
              {p.checklist.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 text-[14px]">
                  <span className="text-foreground">{c.label}</span>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1 text-[13px]">
                      <input
                        type="checkbox"
                        checked={c.evidenceAttached}
                        onChange={() => toggle(p.id, c.id, "evidenceAttached")}
                      />{" "}
                      Evidence
                    </label>
                    <label className="flex items-center gap-1 text-[13px]">
                      <input
                        type="checkbox"
                        checked={c.accepted}
                        onChange={() => toggle(p.id, c.id, "accepted")}
                      />{" "}
                      Accepted
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </SectionCard>
  );
}

export function BoardPanel({ filter }: { filter: EntityFilter }) {
  const [items] = usePersistedState<BoardOversightF42[]>("boardOversight", INITIAL_BOARD_OVERSIGHT);
  const list = filter(items);

  return (
    <SectionCard
      title="F42 — Board Oversight & Related-Party Register"
      description="Board decisions, minutes, declared related parties (used by conflict checks) and liquidity forecast review."
      icon={Landmark}
      bodyClassName="space-y-3"
    >
      {list.length === 0 ? (
        <EmptyState message="No board oversight records." />
      ) : (
        list.map((b) => (
          <div key={b.id} className="p-4 rounded-lg border border-border bg-card space-y-3">
            <RefChip>{b.reference}</RefChip>
            <div>
              <div className="font-semibold text-foreground text-[15px] mb-1">Board Decisions</div>
              {b.decisions.map((d) => (
                <div key={d.id} className="text-[14px] text-muted-foreground ml-2">
                  · {d.title} ({d.meetingDate}) — {d.decision} · Ref: {d.minutesRef}
                </div>
              ))}
            </div>
            <div>
              <div className="font-semibold text-foreground text-[15px] mb-1">
                Related Parties (used in conflict checks)
              </div>
              {b.relatedParties.map((rp) => (
                <div key={rp.id} className="text-[14px] text-muted-foreground ml-2">
                  · {rp.name} — {rp.relationship} (declared {rp.declaredAt}){" "}
                  {rp.usedInConflictChecks ? "✓ in COI checks" : ""}
                </div>
              ))}
            </div>
            <div className="text-[14px] text-muted-foreground pt-1 border-t border-border/60">
              Liquidity forecast reviewed:{" "}
              <span className="text-foreground">
                {b.liquidityForecastReviewed ? "Yes ✓" : "No"}
              </span>
              {b.liquidityForecastNotes && ` — ${b.liquidityForecastNotes}`}
            </div>
          </div>
        ))
      )}
    </SectionCard>
  );
}

export function ProcToPayPanel({ filter }: { filter: EntityFilter }) {
  const [items] = usePersistedState<ProcToPayEvidenceF43[]>("procToPay", INITIAL_PROC_TO_PAY);
  const list = filter(items);

  return (
    <SectionCard
      title="F43 — Procurement-to-Payment Evidence Checklist"
      description="Generated from each purchase chain. A missing stage needs an explanation."
      icon={Link2}
      bodyClassName="space-y-3"
    >
      {list.length === 0 ? (
        <EmptyState message="No procurement-to-payment evidence records." />
      ) : (
        list.map((p) => (
          <div key={p.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <RefChip>{p.reference}</RefChip>
              <StatusBadge status={p.status} />
            </div>
            <div className="text-[14px] text-muted-foreground">
              Purchase chain: {p.purchaseChainRef}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 border-t border-border/60">
              {p.stages.map((s) => (
                <div key={s.id} className="text-[14px] flex items-start gap-2">
                  <span className={s.exists ? "text-emerald-600" : "text-red-600"}>
                    {s.exists ? "✓" : "✗"}
                  </span>
                  <div>
                    <span className="text-foreground font-medium">{s.stage}</span>
                    {s.exists ? (
                      <span className="text-muted-foreground ml-1">· {s.reference}</span>
                    ) : (
                      <span className="text-red-600 ml-1">· {s.missingExplanation}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </SectionCard>
  );
}

export function InternalReviewPanel({ filter }: { filter: EntityFilter }) {
  const [items] = usePersistedState<InternalComplianceReviewF33[]>(
    "internalReviews",
    INITIAL_INTERNAL_REVIEWS,
  );
  const list = filter(items);

  return (
    <SectionCard
      title="F33 — Internal Compliance Review (Quarterly)"
      description="Saves the full transaction list, sample method, sample drawn and results."
      icon={ListChecks}
      bodyClassName="space-y-3"
    >
      {list.length === 0 ? (
        <EmptyState message="No internal compliance reviews." />
      ) : (
        list.map((r) => (
          <div key={r.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <RefChip>{r.reference}</RefChip>
              <StatusBadge status={r.status} />
            </div>
            <div className="text-[14px] text-muted-foreground">
              Quarter: <span className="text-foreground">{r.quarter}</span> · Transactions:{" "}
              {r.transactionListSummary}
            </div>
            <div className="text-[14px] text-muted-foreground">
              Sample method: {r.sampleMethod} · Drawn: {r.sampleDrawn} · Exceptions:{" "}
              {r.exceptionsFound}
            </div>
            <div className="text-[14px] text-foreground pt-1 border-t border-border/60">
              {r.results}
            </div>
          </div>
        ))
      )}
    </SectionCard>
  );
}

export function SoDPanel({ filter }: { filter: EntityFilter }) {
  const [items, setItems] = usePersistedState<SoDAccessReviewF47[]>(
    "sodReviews",
    INITIAL_SOD_REVIEWS,
  );

  const sign = (id: string, field: "financeManagementSigned" | "independentReviewerSigned") => {
    setItems((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: true } : r)));
    toast.success("Signed off.");
  };

  const list = filter(items);

  return (
    <SectionCard
      title="F47 — Segregation of Duties & Access Review (Quarterly)"
      description="All users, roles, role combinations that break separation rules, and recent changes. Signed by Finance Management and the Independent Reviewer."
      icon={KeySquare}
      bodyClassName="space-y-3"
    >
      {list.length === 0 ? (
        <EmptyState message="No SoD reviews." />
      ) : (
        list.map((r) => (
          <div key={r.id} className="p-4 rounded-lg border border-border bg-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <RefChip>{r.reference}</RefChip>
              <span className="text-[14px] text-muted-foreground">
                {r.quarter} · {r.totalUsers} users
              </span>
            </div>
            <div>
              <div className="font-semibold text-foreground text-[15px] mb-1">SoD Breaches</div>
              {r.breaches.length === 0 ? (
                <div className="text-[14px] text-emerald-600">No breaches detected ✓</div>
              ) : (
                r.breaches.map((b) => (
                  <div key={b.id} className="text-[14px] text-red-600 ml-2">
                    · {b.userName}: {b.roleCombination} — {b.breachRule}
                  </div>
                ))
              )}
            </div>
            <div>
              <div className="font-semibold text-foreground text-[15px] mb-1">Recent Changes</div>
              {r.recentChanges.map((c) => (
                <div key={c.id} className="text-[14px] text-muted-foreground ml-2">
                  · {c.userName}: {c.change} ({c.date})
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1 border-t border-border/60">
              <span
                className={`text-[14px] ${r.financeManagementSigned ? "text-emerald-600" : "text-muted-foreground"}`}
              >
                Finance Management: {r.financeManagementSigned ? "Signed ✓" : "Pending"}
              </span>
              <span
                className={`text-[14px] ${r.independentReviewerSigned ? "text-emerald-600" : "text-muted-foreground"}`}
              >
                Independent Reviewer: {r.independentReviewerSigned ? "Signed ✓" : "Pending"}
              </span>
              {!r.financeManagementSigned && (
                <SecondaryButton onClick={() => sign(r.id, "financeManagementSigned")}>
                  Sign (Finance Mgmt)
                </SecondaryButton>
              )}
              {!r.independentReviewerSigned && (
                <SecondaryButton onClick={() => sign(r.id, "independentReviewerSigned")}>
                  Sign (Indep. Reviewer)
                </SecondaryButton>
              )}
            </div>
          </div>
        ))
      )}
    </SectionCard>
  );
}

export function AuditCalendarPanel({ filter }: { filter: EntityFilter }) {
  const [calendars] = usePersistedState<AuditCalendar[]>("auditCalendars", INITIAL_AUDIT_CALENDARS);
  const list = filter(calendars);

  return (
    <SectionCard
      title="Audit Calendar"
      description="From each entity's year-end date: Y−90 (confirm auditor), Y−60 (agree requests), Y (counts), Y+30 (reconciliations & TB), Y+45 (management review), fieldwork, signing & filing."
      icon={CalendarDays}
      bodyClassName="space-y-3"
    >
      {list.length === 0 ? (
        <EmptyState message="No audit calendars." />
      ) : (
        list.map((c) => (
          <div key={c.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-foreground">{c.fiscalYear}</span>
              <span className="text-[14px] text-muted-foreground">Year-end: {c.yearEndDate}</span>
            </div>
            <div className="space-y-1.5 pt-1 border-t border-border/60">
              {c.tasks.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-2 text-[14px]">
                  <div>
                    <span className="text-foreground font-medium">{t.label}</span>
                    <span className="text-muted-foreground ml-2">
                      · offset {t.offsetDays >= 0 ? `Y+${t.offsetDays}` : t.offsetDays} · due{" "}
                      {t.dueDate} · {t.owner}
                    </span>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </SectionCard>
  );
}

export function ReadinessPanel({ filter }: { filter: EntityFilter }) {
  const [items] = usePersistedState<ReadinessAssessment[]>("readiness", INITIAL_READINESS);
  const list = filter(items);

  return (
    <SectionCard
      title="Readiness Assessment"
      description="Seven checks: governance, ledger & trial balance, bank, grants, payroll & assets, requests, prior findings. Result cannot be set higher than the evidence supports."
      icon={Gauge}
      bodyClassName="space-y-3"
    >
      {list.length === 0 ? (
        <EmptyState message="No readiness assessments." />
      ) : (
        list.map((a) => (
          <div key={a.id} className="p-4 rounded-lg border border-border bg-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <RefChip>{a.reference}</RefChip>
              <span
                className={`text-[14px] px-3 py-1 rounded-md font-bold ${
                  a.overallResult === "Ready"
                    ? "bg-emerald-100 text-emerald-700"
                    : a.overallResult === "Ready with disclosed gaps"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-red-100 text-red-700"
                }`}
              >
                Overall: {a.overallResult}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-border/60">
              {a.checks.map((c) => (
                <div key={c.id} className="text-[14px] flex items-center justify-between gap-2">
                  <div>
                    <span className="text-foreground font-medium">{c.category}</span>
                    <span className="text-muted-foreground ml-1">({c.openItems} open)</span>
                  </div>
                  <span
                    className={`text-[12px] px-2 py-0.5 rounded font-semibold ${
                      c.result === "Ready"
                        ? "bg-emerald-100 text-emerald-700"
                        : c.result === "Ready with disclosed gaps"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-red-100 text-red-700"
                    }`}
                  >
                    {c.result}
                  </span>
                </div>
              ))}
            </div>
            {a.cannotExceedEvidence && (
              <div className="text-[13px] text-muted-foreground italic">
                Result capped by weakest evidence — cannot be set higher than the evidence supports.
              </div>
            )}
          </div>
        ))
      )}
    </SectionCard>
  );
}

export function SettingsPanel() {
  const [settings] = usePersistedState<ComplianceAuditSettings>(
    "complianceSettings",
    INITIAL_COMPLIANCE_SETTINGS,
  );

  return (
    <>
      <SectionCard
        title="Retention Schedule by Record Class"
        description="Retention periods configured from approved legal, employment and donor requirements."
        icon={Settings}
        bodyClassName="space-y-2"
      >
        {settings.retentionSchedule.map((r) => (
          <div
            key={r.id}
            className="flex items-center justify-between gap-2 p-3 rounded-lg border border-border bg-card text-[14px]"
          >
            <div>
              <span className="text-foreground font-medium">{r.recordClass}</span>
              <span className="text-muted-foreground ml-2">· {r.legalBasis}</span>
            </div>
            <span className="text-foreground font-semibold">{r.retentionPeriod}</span>
          </div>
        ))}
      </SectionCard>

      <SectionCard
        title="Backup Test Log (Quarterly)"
        description="Database and document backup recovery testing."
        icon={Settings}
        bodyClassName="space-y-2"
      >
        {settings.backupTestLogs.map((b) => (
          <div
            key={b.id}
            className="flex items-center justify-between gap-2 p-3 rounded-lg border border-border bg-card text-[14px]"
          >
            <div>
              <span className="text-foreground font-medium">{b.testDate}</span>
              <span className="text-muted-foreground ml-2">· {b.testedBy}</span>
              {b.notes && <span className="text-muted-foreground ml-2">· {b.notes}</span>}
            </div>
            <StatusBadge status={b.result} />
          </div>
        ))}
      </SectionCard>

      <SectionCard
        title="Evidence Folder Structure"
        description="Curated folders for audit evidence organisation."
        icon={Settings}
        bodyClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
      >
        {settings.evidenceFolders.map((f) => (
          <div key={f.id} className="p-3 rounded-lg border border-border bg-card space-y-1">
            <div className="font-semibold text-foreground text-[15px]">{f.name}</div>
            <div className="text-[13px] text-muted-foreground">{f.description}</div>
          </div>
        ))}
      </SectionCard>
    </>
  );
}

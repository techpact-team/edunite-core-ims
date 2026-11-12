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
  GrievanceReportHR14,
  InvestigationCaseHR15,
  DisciplinaryOutcomeHR16,
  DisciplinaryAppealHR17,
} from "../../../types/hr-extended-records";
import {
  INITIAL_GRIEVANCE_REPORTS,
  INITIAL_INVESTIGATION_CASES,
  INITIAL_DISCIPLINARY_OUTCOMES,
  INITIAL_DISCIPLINARY_APPEALS,
  APPEAL_DAYS,
} from "../../../data/hr-extended-records";
import { ShieldAlert, Gavel, FileText, Scale } from "lucide-react";
import { useIMS } from "../../../ims-context";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

export function GrievanceDisciplineTab() {
  const { currentUser } = useIMS();
  const [grievances, setGrievances] = useState<GrievanceReportHR14[]>(INITIAL_GRIEVANCE_REPORTS);
  const [cases, setCases] = useState<InvestigationCaseHR15[]>(INITIAL_INVESTIGATION_CASES);
  const [outcomes, setOutcomes] = useState<DisciplinaryOutcomeHR16[]>(
    INITIAL_DISCIPLINARY_OUTCOMES,
  );
  const [appeals, setAppeals] = useState<DisciplinaryAppealHR17[]>(INITIAL_DISCIPLINARY_APPEALS);
  const [showGrvForm, setShowGrvForm] = useState(false);
  const [showAppealForm, setShowAppealForm] = useState(false);
  const [grvForm, setGrvForm] = useState({
    subjectEmployeeId: "",
    allegationCategory: "",
    allegationSummary: "",
    incidentDate: "",
  });
  const [appealForm, setAppealForm] = useState({
    caseRef: "",
    outcomeRef: "",
    decisionReceivedDate: "",
    appealReason: "",
  });

  const now = () => new Date().toISOString().replace("T", " ").substring(0, 16);

  const handleAddGrievance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grvForm.allegationSummary.trim()) return;
    const newRec: GrievanceReportHR14 = {
      id: `gr14-${Date.now()}`,
      reference: `E2S-MW-HR14-2025-${Math.floor(1400 + Math.random() * 600)}`,
      entityId: "E2S-MW",
      reporterId: currentUser.id,
      reporterName: "Confidential Reporter",
      subjectEmployeeId: grvForm.subjectEmployeeId,
      subjectEmployeeName: "Subject employee (name redacted)",
      allegationCategory: grvForm.allegationCategory || "Workplace Misconduct",
      allegationSummary: grvForm.allegationSummary,
      incidentDate: grvForm.incidentDate,
      isConfidential: true,
      legalHold: true,
      status: "Submitted",
      signOff: {
        preparedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          signedAt: now(),
        },
      },
      createdAt: new Date().toISOString().replace("T", " ").substring(0, 10),
    };
    setGrievances([newRec, ...grievances]);
    setShowGrvForm(false);
    setGrvForm({
      subjectEmployeeId: "",
      allegationCategory: "",
      allegationSummary: "",
      incidentDate: "",
    });
  };

  const handleGenerateLetter = (id: string) => {
    setOutcomes((prev) =>
      prev.map((o): DisciplinaryOutcomeHR16 =>
        o.id === id ? { ...o, letterGenerated: true, status: "Filed" } : o,
      ),
    );
  };

  const daysRemaining = (deadline: string) => {
    const d = new Date(deadline).getTime();
    const today = Date.now();
    return Math.ceil((d - today) / 86400000);
  };

  const handleAddAppeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appealForm.appealReason.trim() || !appealForm.decisionReceivedDate) return;
    const received = new Date(appealForm.decisionReceivedDate);
    const deadline = new Date(received);
    deadline.setDate(deadline.getDate() + APPEAL_DAYS);
    const newRec: DisciplinaryAppealHR17 = {
      id: `da17-${Date.now()}`,
      reference: `E2S-MW-HR17-2025-${Math.floor(1700 + Math.random() * 300)}`,
      entityId: "E2S-MW",
      caseRef: appealForm.caseRef,
      employeeId: currentUser.employeeId,
      employeeName: "Appellant",
      outcomeRef: appealForm.outcomeRef,
      decisionReceivedDate: appealForm.decisionReceivedDate,
      appealDeadline: deadline.toISOString().substring(0, 10),
      appealSubmittedDate: new Date().toISOString().substring(0, 10),
      appealReason: appealForm.appealReason,
      appealAuthorityId: "E2S-COO",
      appealAuthorityName: "COO (Acting HR) — not involved in the case",
      conflictRecordedBeforeDecision: true,
      outcome: "Pending",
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
    setAppeals([newRec, ...appeals]);
    setShowAppealForm(false);
    setAppealForm({ caseRef: "", outcomeRef: "", decisionReceivedDate: "", appealReason: "" });
  };

  const handleAppealDecision = (id: string, outcome: "Upheld" | "Overturned" | "Varied") => {
    setAppeals((prev) =>
      prev.map((a): DisciplinaryAppealHR17 =>
        a.id === id
          ? {
              ...a,
              outcome,
              status: "Filed",
              signOff: {
                ...a.signOff,
                decidedBy: {
                  name: currentUser.name,
                  role: currentUser.role,
                  userId: currentUser.id,
                  decision: outcome === "Overturned" ? "Declined" : "Approved",
                  signedAt: now(),
                  comments: `Appeal ${outcome.toLowerCase()}.`,
                },
              },
            }
          : a,
      ),
    );
  };

  return (
    <div className="space-y-4">
      <InfoCallout tone="danger" icon={ShieldAlert}>
        Grievance and disciplinary records are restricted to case participants. Nobody involved in a
        case — including an HR Admin who is a witness — can view or decide it. A legal hold blocks
        deletion. Roles are kept separate: investigator ≠ decision-maker ≠ appeal reviewer.
      </InfoCallout>

      <SectionCard
        title="HR 14 — Grievance or Misconduct Report (Confidential)"
        description="A confidential report labelled as an allegation, not a finding."
        icon={ShieldAlert}
        actions={
          <PrimaryButton onClick={() => setShowGrvForm(!showGrvForm)}>
            <ShieldAlert className="w-4 h-4" /> New Report
          </PrimaryButton>
        }
        bodyClassName="space-y-3"
      >
        {showGrvForm && (
          <form
            onSubmit={handleAddGrievance}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
          >
            <Field label="Subject Employee ID">
              <input
                className={inputCls}
                value={grvForm.subjectEmployeeId}
                onChange={(e) => setGrvForm({ ...grvForm, subjectEmployeeId: e.target.value })}
              />
            </Field>
            <Field label="Allegation Category" required>
              <input
                className={inputCls}
                placeholder="e.g. Workplace Misconduct"
                value={grvForm.allegationCategory}
                onChange={(e) => setGrvForm({ ...grvForm, allegationCategory: e.target.value })}
                required
              />
            </Field>
            <Field label="Incident Date">
              <input
                type="date"
                className={inputCls}
                value={grvForm.incidentDate}
                onChange={(e) => setGrvForm({ ...grvForm, incidentDate: e.target.value })}
              />
            </Field>
            <div className="col-span-full">
              <Field label="Allegation Summary (allegation, not a finding)" required>
                <textarea
                  className={inputCls}
                  rows={3}
                  value={grvForm.allegationSummary}
                  onChange={(e) => setGrvForm({ ...grvForm, allegationSummary: e.target.value })}
                  required
                />
              </Field>
            </div>
            <div className="col-span-full">
              <PrimaryButton type="submit">
                <ShieldAlert className="w-4 h-4" /> Submit Confidential Report
              </PrimaryButton>
            </div>
          </form>
        )}
        {grievances.length === 0 ? (
          <EmptyState message="No grievance reports." />
        ) : (
          grievances.map((g) => (
            <div
              key={g.id}
              className="p-4 rounded-lg border border-destructive/20 bg-destructive/5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RefChip>{g.reference}</RefChip>
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-700">
                    CONFIDENTIAL
                  </span>
                  {g.legalHold && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-red-500/10 text-red-700">
                      LEGAL HOLD
                    </span>
                  )}
                </div>
                <StatusBadge status={g.status} />
              </div>
              <div className="text-[14px] text-muted-foreground">
                Category:{" "}
                <span className="text-foreground font-semibold">{g.allegationCategory}</span> ·
                Incident: <span className="text-foreground">{g.incidentDate || "—"}</span>
              </div>
              <div className="text-[13px] text-muted-foreground pt-1 border-t border-border/60">
                <span className="font-semibold text-foreground">Allegation:</span>{" "}
                {g.allegationSummary}
              </div>
            </div>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="HR 15 — Investigation & Disciplinary Case"
        description="One case per matter. Appointing authority names the investigator, conflict check recorded, interim measures need recorded authority, evidence (including contradicting) attached."
        icon={Gavel}
        bodyClassName="space-y-3"
      >
        {cases.length === 0 ? (
          <EmptyState message="No investigation cases." />
        ) : (
          cases.map((c) => (
            <div key={c.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RefChip>{c.reference}</RefChip>
                  {c.legalHold && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-red-500/10 text-red-700">
                      LEGAL HOLD
                    </span>
                  )}
                </div>
                <StatusBadge status={c.status} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[14px] text-muted-foreground">
                <div>
                  Appointing authority:{" "}
                  <span className="text-foreground">{c.appointingAuthorityName}</span>
                </div>
                <div>
                  Investigator: <span className="text-foreground">{c.investigatorName}</span>
                </div>
                <div>
                  Conflict check:{" "}
                  <span
                    className={c.conflictCheckRecorded ? "text-emerald-600" : "text-destructive"}
                  >
                    {c.conflictCheckRecorded ? "✓ Recorded" : "✗ Missing"}
                  </span>
                </div>
                <div>
                  Interim measures authorised by:{" "}
                  <span className="text-foreground">{c.interimMeasuresAuthorizedBy}</span>
                </div>
                <div>
                  Allegation communicated:{" "}
                  <span className="text-foreground">{c.allegationCommunicatedDate}</span>
                </div>
                <div>
                  Response due: <span className="text-foreground">{c.responseDueDate}</span>
                </div>
              </div>
              {c.interimMeasures && (
                <div className="text-[13px] text-muted-foreground">
                  Interim measures: {c.interimMeasures}
                </div>
              )}
              {c.evidenceAttachments.length > 0 && (
                <div className="text-[13px] text-muted-foreground pt-1 border-t border-border/60">
                  <span className="font-semibold text-foreground">Evidence:</span>{" "}
                  {c.evidenceAttachments.map((ev, i) => (
                    <span key={ev.id}>
                      {i > 0 && " · "}
                      {ev.name}
                      {ev.contradictsAllegation && (
                        <span className="text-amber-600"> (contradicts)</span>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="HR 16 — Disciplinary Outcome"
        description="Outcome letters generated from templates for the decision-maker to sign."
        icon={FileText}
        bodyClassName="space-y-3"
      >
        {outcomes.length === 0 ? (
          <EmptyState message="No disciplinary outcomes." />
        ) : (
          outcomes.map((o) => (
            <div key={o.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RefChip>{o.reference}</RefChip>
                  <span className="text-muted-foreground">Case: {o.caseRef}</span>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <div className="text-[14px] text-muted-foreground">
                Decision-maker: <span className="text-foreground">{o.decisionMakerName}</span>
              </div>
              <div className="text-[13px] text-muted-foreground pt-1 border-t border-border/60">
                <span className="font-semibold text-foreground">Decision:</span> {o.decision}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[13px]">
                  Template:{" "}
                  <span className="font-mono text-foreground">{o.outcomeLetterTemplate}</span>
                </span>
                {o.letterGenerated ? (
                  <span className="text-emerald-600 font-semibold text-[13px]">
                    ✓ Letter generated & signed
                  </span>
                ) : (
                  <PrimaryButton onClick={() => handleGenerateLetter(o.id)}>
                    <FileText className="w-4 h-4" /> Generate & Sign Letter
                  </PrimaryButton>
                )}
              </div>
            </div>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="HR 17 — Disciplinary Appeal"
        description={`Employee may appeal within ${APPEAL_DAYS} days of receiving the decision. Countdown shown. Appeal goes to an authority not involved in the case; conflict recorded first.`}
        icon={Scale}
        actions={
          <PrimaryButton onClick={() => setShowAppealForm(!showAppealForm)}>
            <Scale className="w-4 h-4" /> Lodge Appeal
          </PrimaryButton>
        }
        bodyClassName="space-y-3"
      >
        {showAppealForm && (
          <form
            onSubmit={handleAddAppeal}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
          >
            <Field label="Case Reference" required>
              <input
                className={inputCls}
                value={appealForm.caseRef}
                onChange={(e) => setAppealForm({ ...appealForm, caseRef: e.target.value })}
                required
              />
            </Field>
            <Field label="Outcome Reference" required>
              <input
                className={inputCls}
                value={appealForm.outcomeRef}
                onChange={(e) => setAppealForm({ ...appealForm, outcomeRef: e.target.value })}
                required
              />
            </Field>
            <Field label="Decision Received Date" required>
              <input
                type="date"
                className={inputCls}
                value={appealForm.decisionReceivedDate}
                onChange={(e) =>
                  setAppealForm({ ...appealForm, decisionReceivedDate: e.target.value })
                }
                required
              />
            </Field>
            <div className="col-span-full">
              <Field label="Appeal Reason" required>
                <textarea
                  className={inputCls}
                  rows={2}
                  value={appealForm.appealReason}
                  onChange={(e) => setAppealForm({ ...appealForm, appealReason: e.target.value })}
                  required
                />
              </Field>
            </div>
            <div className="col-span-full">
              <PrimaryButton type="submit">
                <Scale className="w-4 h-4" /> Submit Appeal
              </PrimaryButton>
            </div>
          </form>
        )}
        {appeals.length === 0 ? (
          <EmptyState message="No disciplinary appeals." />
        ) : (
          appeals.map((a) => {
            const remaining = daysRemaining(a.appealDeadline);
            return (
              <div key={a.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <RefChip>{a.reference}</RefChip>
                    <span className="text-muted-foreground">Case: {a.caseRef}</span>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[14px] text-muted-foreground">
                  <div>
                    Decision received:{" "}
                    <span className="text-foreground">{a.decisionReceivedDate}</span>
                  </div>
                  <div>
                    Appeal deadline: <span className="text-foreground">{a.appealDeadline}</span>
                  </div>
                  <div>
                    Appeal authority:{" "}
                    <span className="text-foreground">{a.appealAuthorityName}</span>
                  </div>
                  <div>
                    Conflict recorded:{" "}
                    <span
                      className={
                        a.conflictRecordedBeforeDecision ? "text-emerald-600" : "text-destructive"
                      }
                    >
                      {a.conflictRecordedBeforeDecision ? "✓" : "✗"}
                    </span>
                  </div>
                </div>
                {a.outcome === "Pending" && (
                  <div
                    className={`text-[13px] font-semibold ${remaining < 0 ? "text-destructive" : "text-amber-600"}`}
                  >
                    {remaining < 0
                      ? "⏰ Appeal window elapsed"
                      : `⏳ ${remaining} day${remaining === 1 ? "" : "s"} remaining to lodge the appeal`}
                  </div>
                )}
                <div className="text-[13px] text-muted-foreground pt-1 border-t border-border/60">
                  <span className="font-semibold text-foreground">Reason:</span> {a.appealReason}
                </div>
                {a.outcome === "Pending" && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <PrimaryButton onClick={() => handleAppealDecision(a.id, "Upheld")}>
                      Upheld
                    </PrimaryButton>
                    <PrimaryButton onClick={() => handleAppealDecision(a.id, "Overturned")}>
                      Overturned
                    </PrimaryButton>
                    <PrimaryButton onClick={() => handleAppealDecision(a.id, "Varied")}>
                      Varied
                    </PrimaryButton>
                  </div>
                )}
                {a.outcome !== "Pending" && (
                  <div className="text-[13px] font-semibold text-foreground">
                    Outcome: {a.outcome}
                  </div>
                )}
              </div>
            );
          })
        )}
      </SectionCard>
    </div>
  );
}

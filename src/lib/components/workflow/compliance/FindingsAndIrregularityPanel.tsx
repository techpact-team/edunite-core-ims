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
import { AlertTriangle, Plus, Lock } from "lucide-react";
import { toast } from "sonner";
import {
  AuditFindingF46,
  FindingStatus,
  FinancialIrregularityF34,
} from "../../../types/compliance-audit-records";
import {
  INITIAL_AUDIT_FINDINGS,
  INITIAL_IRREGULARITIES,
} from "../../../data/compliance-audit-records";
import { LegalEntityId } from "../../../types/master-workflow";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

type EntityFilter = <T extends { entityId: LegalEntityId }>(l: T[]) => T[];

export function FindingsPanel({ filter, isAuditor }: { filter: EntityFilter; isAuditor: boolean }) {
  const [items, setItems] = usePersistedState<AuditFindingF46[]>(
    "auditFindings",
    INITIAL_AUDIT_FINDINGS,
  );
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    finding: "",
    criteria: "",
    cause: "",
    impact: "",
    riskLevel: "Medium" as AuditFindingF46["riskLevel"],
    correctiveAction: "",
    owner: "",
    implementer: "",
    retester: "",
    dueDate: "",
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.finding.trim()) return;
    if (form.implementer === form.retester) {
      toast.error("Retester must be a different person from the implementer.");
      return;
    }
    const rec: AuditFindingF46 = {
      id: `af46-${Date.now()}`,
      reference: `E2S-MW-F46-2025-${Math.floor(1000 + Math.random() * 9000)}`,
      entityId: "E2S-MW",
      finding: form.finding,
      criteria: form.criteria,
      cause: form.cause,
      impact: form.impact,
      riskLevel: form.riskLevel,
      response: "Management accepted.",
      correctiveAction: form.correctiveAction,
      owner: form.owner,
      implementer: form.implementer,
      retester: form.retester,
      originalDueDate: form.dueDate,
      currentDueDate: form.dueDate,
      retestPassed: false,
      status: "Open",
      escalatedToBoard: form.riskLevel === "Critical",
      createdAt: new Date().toISOString().substring(0, 10),
    };
    setItems([rec, ...items]);
    setShowForm(false);
    setForm({
      finding: "",
      criteria: "",
      cause: "",
      impact: "",
      riskLevel: "Medium",
      correctiveAction: "",
      owner: "",
      implementer: "",
      retester: "",
      dueDate: "",
    });
    toast.success("Finding logged.");
  };

  const setStatus = (id: string, status: FindingStatus) => {
    setItems((prev) => prev.map((f) => (f.id === id ? { ...f, status } : f)));
    toast.success(`Finding marked ${status}.`);
  };

  const retest = (id: string) => {
    setItems((prev) =>
      prev.map((f) => (f.id === id ? { ...f, retestPassed: true, status: "Closed" } : f)),
    );
    toast.success("Retest passed — finding closed.");
  };

  const extendDue = (id: string) => {
    const newDate = prompt("New due date (YYYY-MM-DD):");
    if (!newDate) return;
    setItems((prev) => prev.map((f) => (f.id === id ? { ...f, currentDueDate: newDate } : f)));
    toast.success("Due date extended (original due date preserved).");
  };

  const list = filter(items);

  return (
    <SectionCard
      title="F46 — Audit Findings & Corrective Actions"
      description="A different person from the implementer retests before closing. Original due date preserved. Overdue high-risk items escalate to the Board."
      icon={AlertTriangle}
      actions={
        !isAuditor && (
          <PrimaryButton onClick={() => setShowForm(!showForm)}>
            <Plus className="w-4 h-4" /> New Finding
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
          <Field label="Finding" required className="md:col-span-2">
            <input
              className={inputCls}
              value={form.finding}
              onChange={(e) => setForm({ ...form, finding: e.target.value })}
              required
            />
          </Field>
          <Field label="Criteria">
            <input
              className={inputCls}
              value={form.criteria}
              onChange={(e) => setForm({ ...form, criteria: e.target.value })}
            />
          </Field>
          <Field label="Cause">
            <input
              className={inputCls}
              value={form.cause}
              onChange={(e) => setForm({ ...form, cause: e.target.value })}
            />
          </Field>
          <Field label="Impact">
            <input
              className={inputCls}
              value={form.impact}
              onChange={(e) => setForm({ ...form, impact: e.target.value })}
            />
          </Field>
          <Field label="Risk Level" required>
            <select
              className={inputCls}
              value={form.riskLevel}
              onChange={(e) =>
                setForm({ ...form, riskLevel: e.target.value as AuditFindingF46["riskLevel"] })
              }
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
              <option>Critical</option>
            </select>
          </Field>
          <Field label="Corrective Action" className="md:col-span-2">
            <input
              className={inputCls}
              value={form.correctiveAction}
              onChange={(e) => setForm({ ...form, correctiveAction: e.target.value })}
            />
          </Field>
          <Field label="Owner">
            <input
              className={inputCls}
              value={form.owner}
              onChange={(e) => setForm({ ...form, owner: e.target.value })}
            />
          </Field>
          <Field label="Due Date">
            <input
              type="date"
              className={inputCls}
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </Field>
          <Field label="Implementer" required>
            <input
              className={inputCls}
              value={form.implementer}
              onChange={(e) => setForm({ ...form, implementer: e.target.value })}
              required
            />
          </Field>
          <Field label="Retester (must differ)" required>
            <input
              className={inputCls}
              value={form.retester}
              onChange={(e) => setForm({ ...form, retester: e.target.value })}
              required
            />
          </Field>
          <div className="col-span-full">
            <PrimaryButton type="submit">Log Finding</PrimaryButton>
          </div>
        </form>
      )}
      {list.length === 0 ? (
        <EmptyState message="No findings." />
      ) : (
        list.map((f) => (
          <div key={f.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <RefChip>{f.reference}</RefChip>
              <div className="flex items-center gap-2">
                <span
                  className={`text-[12px] px-2 py-0.5 rounded font-bold ${
                    f.riskLevel === "Critical"
                      ? "bg-red-100 text-red-700"
                      : f.riskLevel === "High"
                        ? "bg-orange-100 text-orange-700"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {f.riskLevel}
                </span>
                <StatusBadge status={f.status} />
              </div>
            </div>
            <div className="font-semibold text-foreground text-[15px]">{f.finding}</div>
            <div className="text-[14px] text-muted-foreground">
              Owner: <span className="text-foreground">{f.owner}</span> · Implementer:{" "}
              <span className="text-foreground">{f.implementer}</span> · Retester:{" "}
              <span className="text-foreground">{f.retester}</span>
            </div>
            <div className="text-[13px] text-muted-foreground">
              Original due: {f.originalDueDate} · Current due: {f.currentDueDate}
              {f.escalatedToBoard && (
                <span className="ml-2 text-red-600 font-semibold">· Escalated to Board</span>
              )}
            </div>
            {!isAuditor && (
              <div className="flex flex-wrap gap-2 pt-1">
                {f.status !== "Closed" && (
                  <SecondaryButton onClick={() => setStatus(f.id, "In progress")}>
                    Mark In Progress
                  </SecondaryButton>
                )}
                {f.status === "Implemented awaiting test" && (
                  <SecondaryButton onClick={() => retest(f.id)}>Retest & Close</SecondaryButton>
                )}
                <SecondaryButton onClick={() => extendDue(f.id)}>Extend Due Date</SecondaryButton>
              </div>
            )}
          </div>
        ))
      )}
    </SectionCard>
  );
}

export function IrregularityPanel({ filter }: { filter: EntityFilter }) {
  const [items, setItems] = usePersistedState<FinancialIrregularityF34[]>(
    "irregularities",
    INITIAL_IRREGULARITIES,
  );
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ summary: "", incidentDate: "", implicatedPerson: "" });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.summary.trim()) return;
    const rec: FinancialIrregularityF34 = {
      id: `fi34-${Date.now()}`,
      reference: `E2S-MW-F34-2025-${Math.floor(1000 + Math.random() * 9000)}`,
      entityId: "E2S-MW",
      reportedBy: "Confidential Reporter",
      incidentDate: form.incidentDate,
      summary: form.summary,
      ...(form.implicatedPerson ? { implicatedPerson: form.implicatedPerson } : {}),
      routedAroundImplicated: true,
      boardDesignatedRecipient: "Board Audit Committee Chair",
      participants: ["Board Audit Committee Chair", "Finance Management", "Independent Reviewer"],
      status: "Confidential - Logged",
      originalDocumentsPreserved: true,
      createdAt: new Date().toISOString().substring(0, 10),
    };
    setItems([rec, ...items]);
    setShowForm(false);
    setForm({ summary: "", incidentDate: "", implicatedPerson: "" });
    toast.success("Confidential irregularity report filed — routed around implicated person.");
  };

  const list = filter(items);

  return (
    <SectionCard
      title="F34 — Financial Irregularity Report (Confidential)"
      description="Anyone can submit confidentially. Routed around any implicated person to a Board-designated recipient. Access restricted to named participants."
      icon={AlertTriangle}
      actions={
        <PrimaryButton onClick={() => setShowForm(!showForm)}>
          <Plus className="w-4 h-4" /> Report
        </PrimaryButton>
      }
      bodyClassName="space-y-3"
    >
      <div className="flex items-start gap-2 p-3 rounded-lg border border-destructive/20 bg-destructive/5 text-[14px] text-foreground">
        <Lock className="w-4 h-4 mt-0.5 shrink-0 text-destructive" />
        Access is restricted to named participants only. Original documents are preserved and cannot
        be deleted.
      </div>
      {showForm && (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
        >
          <Field label="Summary" required className="md:col-span-2">
            <textarea
              className={inputCls}
              rows={3}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              required
            />
          </Field>
          <Field label="Incident Date">
            <input
              type="date"
              className={inputCls}
              value={form.incidentDate}
              onChange={(e) => setForm({ ...form, incidentDate: e.target.value })}
            />
          </Field>
          <Field label="Implicated Person (optional)">
            <input
              className={inputCls}
              value={form.implicatedPerson}
              onChange={(e) => setForm({ ...form, implicatedPerson: e.target.value })}
            />
          </Field>
          <div className="col-span-full">
            <PrimaryButton type="submit">Submit Confidentially</PrimaryButton>
          </div>
        </form>
      )}
      {list.length === 0 ? (
        <EmptyState message="No irregularity reports." />
      ) : (
        list.map((r) => (
          <div
            key={r.id}
            className="p-4 rounded-lg border border-destructive/20 bg-destructive/5 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <RefChip>{r.reference}</RefChip>
              <StatusBadge status={r.status} />
            </div>
            <div className="text-[14px] text-muted-foreground">
              Incident: {r.incidentDate} · Routed to:{" "}
              <span className="text-foreground">{r.boardDesignatedRecipient}</span>
            </div>
            <p className="text-[14px] text-foreground">{r.summary}</p>
            <div className="text-[13px] text-muted-foreground">
              Participants: {r.participants.join(", ")} · Original docs preserved:{" "}
              {r.originalDocumentsPreserved ? "Yes ✓" : "No"}
            </div>
          </div>
        ))
      )}
    </SectionCard>
  );
}

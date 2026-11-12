import React, { useState } from "react";
import {
  SectionCard,
  StatusBadge,
  EmptyState,
  RefChip,
  Field,
  PrimaryButton,
} from "../../ui-primitives";
import type { ProbationReviewHR05, ProbationOutcome } from "../../../types/hr-records";
import { INITIAL_PROBATION } from "../../../data/hr-records";
import { UserCheck } from "lucide-react";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

export function ProbationHR05() {
  const [records, setRecords] = useState<ProbationReviewHR05[]>(INITIAL_PROBATION);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    employeeId: "",
    employeeName: "",
    reviewDate: "",
    outcome: "Confirmed" as ProbationOutcome,
    notes: "",
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employeeId.trim()) return;
    const newRec: ProbationReviewHR05 = {
      id: `hr05-${Date.now()}`,
      reference: `E2S-MW-HR05-2025-${Math.floor(500 + Math.random() * 500)}`,
      entityId: "E2S-MW",
      employeeId: form.employeeId,
      employeeName: form.employeeName,
      reviewDate: form.reviewDate || new Date().toISOString().substring(0, 10),
      supervisorCompleted: true,
      supervisorCompletedBy: "Supervisor",
      outcome: form.outcome,
      notes: form.notes,
      hrConfirmed: false,
      status: "In Review",
      signOff: {
        preparedBy: {
          name: "Supervisor",
          role: "line_manager",
          userId: "sup",
          signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
        },
      },
      createdAt: new Date().toISOString().replace("T", " ").substring(0, 10),
    };
    setRecords([newRec, ...records]);
    setShowForm(false);
    setForm({
      employeeId: "",
      employeeName: "",
      reviewDate: "",
      outcome: "Confirmed",
      notes: "",
    });
  };

  const handleHrConfirm = (id: string) => {
    setRecords((prev) =>
      prev.map((r): ProbationReviewHR05 =>
        r.id === id
          ? {
              ...r,
              hrConfirmed: true,
              hrConfirmedBy: "HR Admin",
              status: "Approved",
              signOff: {
                ...r.signOff,
                reviewedBy: {
                  name: "HR Admin",
                  role: "hr_admin",
                  userId: "hr",
                  signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
                  comments: "HR confirmed probation outcome on file.",
                },
              },
            }
          : r,
      ),
    );
  };

  return (
    <SectionCard
      title="HR 05 — Probation Review"
      description="Scheduled review, supervisor completes it, HR Admin records confirm, extend or end."
      icon={UserCheck}
      actions={
        <PrimaryButton onClick={() => setShowForm(!showForm)}>
          <UserCheck className="w-4 h-4" /> New Probation Review
        </PrimaryButton>
      }
      bodyClassName="space-y-3"
    >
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
          <Field label="Review Date" required>
            <input
              type="date"
              className={inputCls}
              value={form.reviewDate}
              onChange={(e) => setForm({ ...form, reviewDate: e.target.value })}
              required
            />
          </Field>
          <Field label="Outcome" required>
            <select
              className={inputCls}
              value={form.outcome}
              onChange={(e) => setForm({ ...form, outcome: e.target.value as ProbationOutcome })}
            >
              <option value="Confirmed">Confirmed</option>
              <option value="Extended">Extended</option>
              <option value="Ended">Ended</option>
            </select>
          </Field>
          <div className="col-span-full">
            <Field label="Notes">
              <textarea
                className={inputCls}
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </Field>
          </div>
          <div className="col-span-full">
            <PrimaryButton type="submit">
              <UserCheck className="w-4 h-4" /> Submit Review
            </PrimaryButton>
          </div>
        </form>
      )}
      {records.length === 0 ? (
        <EmptyState message="No probation reviews." />
      ) : (
        records.map((r) => (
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
                Review date: <span className="text-foreground">{r.reviewDate}</span>
              </div>
              <div>
                Outcome: <span className="text-foreground font-semibold">{r.outcome}</span>
              </div>
              <div>
                Supervisor:{" "}
                <span className={r.supervisorCompleted ? "text-emerald-600" : "text-amber-600"}>
                  {r.supervisorCompleted ? "✓ Completed" : "Pending"}
                </span>
              </div>
              <div>
                HR:{" "}
                <span className={r.hrConfirmed ? "text-emerald-600" : "text-amber-600"}>
                  {r.hrConfirmed ? `✓ Confirmed by ${r.hrConfirmedBy}` : "Pending HR confirmation"}
                </span>
              </div>
            </div>
            {r.notes && (
              <div className="text-[14px] text-muted-foreground pt-1 border-t border-border/60">
                {r.notes}
              </div>
            )}
            {!r.hrConfirmed && r.supervisorCompleted && (
              <div className="pt-1">
                <PrimaryButton onClick={() => handleHrConfirm(r.id)}>
                  <UserCheck className="w-4 h-4" /> HR Confirm Outcome
                </PrimaryButton>
              </div>
            )}
          </div>
        ))
      )}
    </SectionCard>
  );
}

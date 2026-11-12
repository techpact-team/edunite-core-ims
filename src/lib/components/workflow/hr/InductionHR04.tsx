import React, { useState } from "react";
import {
  SectionCard,
  StatusBadge,
  EmptyState,
  RefChip,
  Field,
  PrimaryButton,
} from "../../ui-primitives";
import type { InductionChecklistHR04, InductionTask } from "../../../types/hr-records";
import { INITIAL_INDUCTION } from "../../../data/hr-records";
import { ListChecks } from "lucide-react";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

export function InductionHR04() {
  const [records, setRecords] = useState<InductionChecklistHR04[]>(INITIAL_INDUCTION);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    employeeId: "",
    employeeName: "",
    startDate: "",
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employeeId.trim()) return;
    const newRec: InductionChecklistHR04 = {
      id: `hr04-${Date.now()}`,
      reference: `E2S-MW-HR04-2025-${Math.floor(400 + Math.random() * 600)}`,
      entityId: "E2S-MW",
      employeeId: form.employeeId,
      employeeName: form.employeeName,
      startDate: form.startDate || new Date().toISOString().substring(0, 10),
      tasks: [
        { id: "t1", label: "Issue Staff ID & system account", ownerRole: "HR", done: false },
        { id: "t2", label: "Payroll & bank details setup", ownerRole: "Finance", done: false },
        {
          id: "t3",
          label: "System access & email provisioning",
          ownerRole: "Lead Admin",
          done: false,
        },
        { id: "t4", label: "Departmental orientation", ownerRole: "Supervisor", done: false },
      ],
      progressPct: 0,
      completed: false,
      status: "Draft",
      signOff: {},
      createdAt: new Date().toISOString().replace("T", " ").substring(0, 10),
    };
    setRecords([newRec, ...records]);
    setShowForm(false);
    setForm({ employeeId: "", employeeName: "", startDate: "" });
  };

  const handleToggleTask = (recId: string, taskId: string) => {
    setRecords((prev) =>
      prev.map((r): InductionChecklistHR04 => {
        if (r.id !== recId) return r;
        const updatedTasks = r.tasks.map((t) => {
          if (t.id !== taskId) return t;
          if (t.done) {
            // unsetting — omit optional props entirely
            const rest: InductionTask = {
              id: t.id,
              label: t.label,
              ownerRole: t.ownerRole,
              done: false,
            };
            return rest;
          }
          return {
            ...t,
            done: true,
            doneBy: "Current User",
            doneAt: new Date().toISOString().replace("T", " ").substring(0, 16),
          };
        });
        const doneCount = updatedTasks.filter((t) => t.done).length;
        return {
          ...r,
          tasks: updatedTasks,
          progressPct: Math.round((doneCount / r.tasks.length) * 100),
          completed: doneCount === r.tasks.length,
          status: doneCount === r.tasks.length ? "Approved" : "In Review",
        };
      }),
    );
  };

  return (
    <SectionCard
      title="HR 04 — Induction Checklist"
      description="Task list on the start date with owners in HR, Finance, Lead Admin and the supervisor."
      icon={ListChecks}
      actions={
        <PrimaryButton onClick={() => setShowForm(!showForm)}>
          <ListChecks className="w-4 h-4" /> New Induction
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
          <Field label="Start Date" required>
            <input
              type="date"
              className={inputCls}
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              required
            />
          </Field>
          <div className="col-span-full">
            <PrimaryButton type="submit">
              <ListChecks className="w-4 h-4" /> Create Induction Checklist
            </PrimaryButton>
          </div>
        </form>
      )}
      {records.length === 0 ? (
        <EmptyState message="No induction checklists." />
      ) : (
        records.map((r) => (
          <div key={r.id} className="p-4 rounded-lg border border-border bg-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <RefChip>{r.reference}</RefChip>
                <span className="font-bold text-foreground">{r.employeeName}</span>
                <span className="text-muted-foreground">({r.employeeId})</span>
              </div>
              <StatusBadge status={r.status} />
            </div>
            <div className="text-[14px] text-muted-foreground">
              Start date: <span className="text-foreground">{r.startDate}</span> · Progress:{" "}
              <span className="text-foreground font-semibold">{r.progressPct}%</span>
            </div>
            <div className="divide-y divide-border border border-border rounded-lg overflow-hidden bg-background">
              {r.tasks.map((t: InductionTask) => (
                <div
                  key={t.id}
                  className="p-3 flex flex-wrap justify-between items-center gap-2 hover:bg-muted/20"
                >
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleToggleTask(r.id, t.id)}
                      className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                        t.done
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "border-border bg-background hover:bg-muted"
                      }`}
                    >
                      {t.done && "✓"}
                    </button>
                    <div>
                      <div className="text-[14px] font-medium text-foreground">{t.label}</div>
                      <div className="text-[12px] text-muted-foreground">
                        Owner: {t.ownerRole}
                        {t.doneBy && ` · Completed by ${t.doneBy}`}
                        {t.doneAt && ` · ${t.doneAt}`}
                      </div>
                    </div>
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

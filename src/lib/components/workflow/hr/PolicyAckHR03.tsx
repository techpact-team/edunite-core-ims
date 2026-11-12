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
import type { PolicyAcknowledgementHR03 } from "../../../types/hr-records";
import { INITIAL_POLICY_ACKS } from "../../../data/hr-records";
import { ClipboardCheck } from "lucide-react";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

export function PolicyAckHR03() {
  const [records, setRecords] = useState<PolicyAcknowledgementHR03[]>(INITIAL_POLICY_ACKS);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    policyTitle: "",
    policyVersion: "",
    employeeId: "",
    employeeName: "",
  });

  const handleAck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.policyTitle.trim() || !form.employeeId.trim()) return;
    const newRec: PolicyAcknowledgementHR03 = {
      id: `hr03-${Date.now()}`,
      reference: `E2S-MW-HR03-2025-${Math.floor(300 + Math.random() * 700)}`,
      entityId: "E2S-MW",
      policyId: `pol-${Date.now()}`,
      policyTitle: form.policyTitle,
      policyVersion: form.policyVersion || "v1.0",
      employeeId: form.employeeId,
      employeeName: form.employeeName,
      acknowledged: true,
      acknowledgedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
      status: "Acknowledged",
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
    setRecords([newRec, ...records]);
    setShowForm(false);
    setForm({ policyTitle: "", policyVersion: "", employeeId: "", employeeName: "" });
  };

  return (
    <SectionCard
      title="HR 03 — Policy Acknowledgement"
      description="Employee accepts each policy version. A new policy version reopens acknowledgement for all staff."
      icon={ClipboardCheck}
      actions={
        <PrimaryButton onClick={() => setShowForm(!showForm)}>
          <ClipboardCheck className="w-4 h-4" /> Record Acknowledgement
        </PrimaryButton>
      }
      bodyClassName="space-y-3"
    >
      <InfoCallout tone="info">
        When a new policy version is published, all prior acknowledgements are marked as superseded
        and each employee must re-acknowledge the new version.
      </InfoCallout>
      {showForm && (
        <form
          onSubmit={handleAck}
          className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
        >
          <Field label="Policy Title" required>
            <input
              className={inputCls}
              value={form.policyTitle}
              onChange={(e) => setForm({ ...form, policyTitle: e.target.value })}
              required
            />
          </Field>
          <Field label="Policy Version" required>
            <input
              className={inputCls}
              value={form.policyVersion}
              onChange={(e) => setForm({ ...form, policyVersion: e.target.value })}
              placeholder="v3.2"
              required
            />
          </Field>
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
          <div className="col-span-full">
            <PrimaryButton type="submit">
              <ClipboardCheck className="w-4 h-4" /> Submit Acknowledgement
            </PrimaryButton>
          </div>
        </form>
      )}
      {records.length === 0 ? (
        <EmptyState message="No policy acknowledgements recorded." />
      ) : (
        records.map((r) => (
          <div key={r.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <RefChip>{r.reference}</RefChip>
                <span className="font-bold text-foreground">{r.policyTitle}</span>
                <span className="text-muted-foreground">({r.policyVersion})</span>
              </div>
              <StatusBadge status={r.status === "Acknowledged" ? "Approved" : "Returned"} />
            </div>
            <div className="text-[14px] text-muted-foreground">
              Employee: <span className="text-foreground">{r.employeeName}</span> ({r.employeeId})
              {r.acknowledgedAt && (
                <span className="ml-2">· Acknowledged at {r.acknowledgedAt}</span>
              )}
            </div>
          </div>
        ))
      )}
    </SectionCard>
  );
}

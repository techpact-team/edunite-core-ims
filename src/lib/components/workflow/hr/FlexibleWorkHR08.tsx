import React, { useState } from "react";
import {
  SectionCard,
  StatusBadge,
  EmptyState,
  RefChip,
  Field,
  PrimaryButton,
} from "../../ui-primitives";
import type { FlexibleWorkRequestHR08 } from "../../../types/hr-records";
import { INITIAL_FLEX_WORK } from "../../../data/hr-records";
import { Briefcase } from "lucide-react";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

export function FlexibleWorkHR08() {
  const [records, setRecords] = useState<FlexibleWorkRequestHR08[]>(INITIAL_FLEX_WORK);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    employeeId: "",
    employeeName: "",
    requestedArrangement: "",
    reason: "",
    requestedStartDate: "",
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employeeId.trim() || !form.requestedArrangement.trim()) return;
    const reviewDate = new Date(
      form.requestedStartDate || new Date().toISOString().substring(0, 10),
    );
    reviewDate.setMonth(reviewDate.getMonth() + 3);
    const newRec: FlexibleWorkRequestHR08 = {
      id: `fw-${Date.now()}`,
      reference: `E2S-MW-HR08-2025-${Math.floor(800 + Math.random() * 200)}`,
      entityId: "E2S-MW",
      employeeId: form.employeeId,
      employeeName: form.employeeName,
      requestedArrangement: form.requestedArrangement,
      reason: form.reason,
      requestedStartDate: form.requestedStartDate,
      supervisorDecision: "Pending",
      hrRecorded: false,
      reviewDate: reviewDate.toISOString().substring(0, 10),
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
    setRecords([newRec, ...records]);
    setShowForm(false);
    setForm({
      employeeId: "",
      employeeName: "",
      requestedArrangement: "",
      reason: "",
      requestedStartDate: "",
    });
  };

  const handleSupervisorDecision = (id: string, decision: "Approved" | "Not Approved") => {
    setRecords((prev) =>
      prev.map((r): FlexibleWorkRequestHR08 =>
        r.id === id
          ? {
              ...r,
              supervisorDecision: decision,
              supervisorDecisionBy: "Supervisor",
              status: decision === "Approved" ? "In Review" : "Declined",
              signOff: {
                ...r.signOff,
                reviewedBy: {
                  name: "Supervisor",
                  role: "line_manager",
                  userId: "sup",
                  signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
                  comments:
                    decision === "Approved" ? "Approved with review date." : "Not approved.",
                },
              },
            }
          : r,
      ),
    );
  };

  const handleHrRecord = (id: string) => {
    setRecords((prev) =>
      prev.map((r): FlexibleWorkRequestHR08 =>
        r.id === id && r.supervisorDecision === "Approved"
          ? {
              ...r,
              hrRecorded: true,
              hrRecordedBy: "HR Admin",
              status: "Approved",
              signOff: {
                ...r.signOff,
                decidedBy: {
                  name: "HR Admin",
                  role: "hr_admin",
                  userId: "hr",
                  decision: "Approved",
                  signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
                  comments: "Recorded on HR file with review date.",
                },
              },
            }
          : r,
      ),
    );
  };

  return (
    <SectionCard
      title="HR 08 — Flexible Working Request"
      description="Employee requests, supervisor decides, HR records it with a review date."
      icon={Briefcase}
      actions={
        <PrimaryButton onClick={() => setShowForm(!showForm)}>
          <Briefcase className="w-4 h-4" /> New Request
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
          <Field label="Requested Arrangement" required>
            <input
              className={inputCls}
              value={form.requestedArrangement}
              onChange={(e) => setForm({ ...form, requestedArrangement: e.target.value })}
              placeholder="e.g. 4-day work week, remote Fridays"
              required
            />
          </Field>
          <Field label="Requested Start Date" required>
            <input
              type="date"
              className={inputCls}
              value={form.requestedStartDate}
              onChange={(e) => setForm({ ...form, requestedStartDate: e.target.value })}
              required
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
            <PrimaryButton type="submit">
              <Briefcase className="w-4 h-4" /> Submit Request
            </PrimaryButton>
          </div>
        </form>
      )}
      {records.length === 0 ? (
        <EmptyState message="No flexible working requests." />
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
                Arrangement: <span className="text-foreground">{r.requestedArrangement}</span>
              </div>
              <div>
                Start: <span className="text-foreground">{r.requestedStartDate}</span>
              </div>
              <div>
                Review date: <span className="text-foreground">{r.reviewDate}</span>
              </div>
              <div>
                Supervisor:{" "}
                <span
                  className={
                    r.supervisorDecision === "Approved"
                      ? "text-emerald-600"
                      : r.supervisorDecision === "Not Approved"
                        ? "text-destructive"
                        : "text-amber-600"
                  }
                >
                  {r.supervisorDecision}
                </span>
              </div>
              <div>
                HR:{" "}
                <span className={r.hrRecorded ? "text-emerald-600" : "text-amber-600"}>
                  {r.hrRecorded ? `✓ Recorded by ${r.hrRecordedBy}` : "Pending HR recording"}
                </span>
              </div>
            </div>
            {r.reason && (
              <div className="text-[14px] text-muted-foreground pt-1 border-t border-border/60">
                {r.reason}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {r.supervisorDecision === "Pending" && (
                <>
                  <PrimaryButton onClick={() => handleSupervisorDecision(r.id, "Approved")}>
                    Supervisor Approve
                  </PrimaryButton>
                  <PrimaryButton onClick={() => handleSupervisorDecision(r.id, "Not Approved")}>
                    Supervisor Decline
                  </PrimaryButton>
                </>
              )}
              {r.supervisorDecision === "Approved" && !r.hrRecorded && (
                <PrimaryButton onClick={() => handleHrRecord(r.id)}>
                  HR Record on File
                </PrimaryButton>
              )}
            </div>
          </div>
        ))
      )}
    </SectionCard>
  );
}

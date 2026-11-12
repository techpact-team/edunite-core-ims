import React, { useState } from "react";
import { useIMS } from "../../../ims-context";
import {
  SectionCard,
  StatusBadge,
  EmptyState,
  RefChip,
  Field,
  PrimaryButton,
} from "../../ui-primitives";
import type { EmploymentContractHR02 } from "../../../types/hr-records";
import { INITIAL_EMPLOYMENT_CONTRACTS } from "../../../data/hr-records";
import { FileSignature, ShieldCheck } from "lucide-react";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

const fmtRef = (code: string) => `E2S-MW-${code}-2025-${Math.floor(100 + Math.random() * 900)}`;

export function ContractHR02() {
  const { currentUser } = useIMS();
  const [contracts, setContracts] = useState<EmploymentContractHR02[]>(
    INITIAL_EMPLOYMENT_CONTRACTS,
  );
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    employeeId: "",
    employeeName: "",
    contractType: "Fixed Term" as EmploymentContractHR02["contractType"],
    startDate: "",
    endDate: "",
    position: "",
    department: "",
    salaryCurrency: "MWK" as "MWK" | "USD",
    grossSalary: 0,
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employeeId.trim()) return;
    const allTermsFilled =
      !!form.position && form.grossSalary > 0 && !!form.startDate && !!form.endDate;
    const newContract: EmploymentContractHR02 = {
      id: `hr02-${Date.now()}`,
      reference: fmtRef("HR02"),
      entityId: "E2S-MW",
      employeeId: form.employeeId,
      employeeName: form.employeeName,
      contractType: form.contractType,
      startDate: form.startDate,
      endDate: form.endDate,
      position: form.position,
      department: form.department,
      salaryCurrency: form.salaryCurrency,
      grossSalary: form.grossSalary,
      requiredTerms: {
        jobTitle: !!form.position,
        remuneration: form.grossSalary > 0,
        startDate: !!form.startDate,
        endDate: !!form.endDate,
        noticePeriod: true,
        duties: true,
        placeOfWork: true,
      },
      templateRef: "TPL-CONTRACT-FIXED-V2",
      allTermsFilled,
      reminderDays90: false,
      reminderDays60: false,
      reminderDays30: false,
      edSigned: false,
      status: "Draft",
      signOff: {
        preparedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
        },
      },
      createdAt: new Date().toISOString().replace("T", " ").substring(0, 10),
    };
    setContracts([newContract, ...contracts]);
    setShowForm(false);
    setForm({
      employeeId: "",
      employeeName: "",
      contractType: "Fixed Term",
      startDate: "",
      endDate: "",
      position: "",
      department: "",
      salaryCurrency: "MWK",
      grossSalary: 0,
    });
  };

  const handleEdSign = (id: string) => {
    setContracts((prev) =>
      prev.map((c): EmploymentContractHR02 =>
        c.id === id && c.allTermsFilled
          ? {
              ...c,
              edSigned: true,
              edSignedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
              edSignedBy: currentUser.name,
              status: "Approved",
              signOff: {
                ...c.signOff,
                decidedBy: {
                  name: currentUser.name,
                  role: currentUser.role,
                  userId: currentUser.id,
                  decision: "Approved",
                  signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
                  comments: "ED sign-off — contract terms verified.",
                },
              },
            }
          : c,
      ),
    );
  };

  return (
    <SectionCard
      title="HR 02 — Employment Contract & Renewal"
      description="Generated from templates, all required terms checked, ED approves & signs. Reminders 90/60/30 days before expiry."
      icon={FileSignature}
      actions={
        <PrimaryButton onClick={() => setShowForm(!showForm)}>
          <FileSignature className="w-4 h-4" /> New Contract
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
              placeholder="E2S-030"
              required
            />
          </Field>
          <Field label="Employee Name" required>
            <input
              className={inputCls}
              value={form.employeeName}
              onChange={(e) => setForm({ ...form, employeeName: e.target.value })}
              required
            />
          </Field>
          <Field label="Contract Type" required>
            <select
              className={inputCls}
              value={form.contractType}
              onChange={(e) =>
                setForm({
                  ...form,
                  contractType: e.target.value as EmploymentContractHR02["contractType"],
                })
              }
            >
              <option value="Fixed Term">Fixed Term</option>
              <option value="Open Ended">Open Ended</option>
              <option value="Internship">Internship</option>
              <option value="Consultancy">Consultancy</option>
            </select>
          </Field>
          <Field label="Position" required>
            <input
              className={inputCls}
              value={form.position}
              onChange={(e) => setForm({ ...form, position: e.target.value })}
            />
          </Field>
          <Field label="Start Date" required>
            <input
              type="date"
              className={inputCls}
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
          </Field>
          <Field label="End Date" required>
            <input
              type="date"
              className={inputCls}
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            />
          </Field>
          <Field label="Department">
            <input
              className={inputCls}
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            />
          </Field>
          <Field label="Currency" required>
            <select
              className={inputCls}
              value={form.salaryCurrency}
              onChange={(e) =>
                setForm({ ...form, salaryCurrency: e.target.value as "MWK" | "USD" })
              }
            >
              <option value="MWK">MWK</option>
              <option value="USD">USD</option>
            </select>
          </Field>
          <Field label="Gross Salary" required>
            <input
              type="number"
              className={inputCls}
              value={form.grossSalary}
              onChange={(e) => setForm({ ...form, grossSalary: Number(e.target.value) })}
            />
          </Field>
          <div className="col-span-full">
            <PrimaryButton type="submit">
              <FileSignature className="w-4 h-4" /> Generate Contract
            </PrimaryButton>
          </div>
        </form>
      )}
      {contracts.length === 0 ? (
        <EmptyState message="No employment contracts." />
      ) : (
        contracts.map((c) => (
          <div key={c.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <RefChip>{c.reference}</RefChip>
                <span className="font-bold text-foreground">{c.employeeName}</span>
                <span className="text-muted-foreground">({c.employeeId})</span>
              </div>
              <StatusBadge status={c.status} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[14px] text-muted-foreground">
              <div>
                Type: <span className="text-foreground">{c.contractType}</span>
              </div>
              <div>
                Position: <span className="text-foreground">{c.position}</span>
              </div>
              <div>
                Period:{" "}
                <span className="text-foreground">
                  {c.startDate} → {c.endDate}
                </span>
              </div>
              <div>
                Salary:{" "}
                <span className="text-foreground">
                  {c.salaryCurrency} {c.grossSalary.toLocaleString()}
                </span>
              </div>
            </div>
            <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
              <div className="text-[13px]">
                {c.allTermsFilled ? (
                  <span className="text-emerald-600 font-semibold">
                    ✓ All required terms filled
                  </span>
                ) : (
                  <span className="text-amber-600 font-semibold">⚠ Required terms incomplete</span>
                )}
                {c.edSigned && (
                  <span className="ml-3 text-emerald-600 font-semibold">
                    ✓ ED signed by {c.edSignedBy} ({c.edSignedAt})
                  </span>
                )}
              </div>
              {!c.edSigned && c.allTermsFilled && (
                <PrimaryButton onClick={() => handleEdSign(c.id)}>
                  <ShieldCheck className="w-4 h-4" /> ED Sign-Off
                </PrimaryButton>
              )}
            </div>
          </div>
        ))
      )}
    </SectionCard>
  );
}

import React, { useState } from "react";
import { useIMS } from "../../../ims-context";
import {
  SectionCard,
  StatusBadge,
  EmptyState,
  RefChip,
  Field,
  PrimaryButton,
  SecondaryButton,
  InfoCallout,
} from "../../ui-primitives";
import type { EmployeeInformationHR01 } from "../../../types/hr-records";
import { INITIAL_EMPLOYEE_INFORMATION } from "../../../data/hr-records";
import { UserPlus } from "lucide-react";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

const fmtRef = (code: string) => `E2S-MW-${code}-2025-${Math.floor(100 + Math.random() * 900)}`;

export function EmployeeInfoHR01() {
  const { currentUser } = useIMS();
  const [records, setRecords] = useState<EmployeeInformationHR01[]>(INITIAL_EMPLOYEE_INFORMATION);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    staffId: "",
    fullName: "",
    phone: "",
    personalEmail: "",
    address: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    emergencyContactRelationship: "",
    jobTitle: "",
    department: "",
    bankName: "",
    accountNumber: "",
    accountName: "",
    branchSwift: "",
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.staffId.trim() || !form.fullName.trim()) return;
    const newRec: EmployeeInformationHR01 = {
      id: `hr01-${Date.now()}`,
      reference: fmtRef("HR01"),
      entityId: "E2S-MW",
      staffId: form.staffId,
      fullName: form.fullName,
      dateOfBirth: "",
      nationalId: "",
      gender: "Other",
      personalEmail: form.personalEmail,
      phone: form.phone,
      address: form.address,
      emergencyContactName: form.emergencyContactName,
      emergencyContactPhone: form.emergencyContactPhone,
      emergencyContactRelationship: form.emergencyContactRelationship,
      jobTitle: form.jobTitle,
      department: form.department,
      supervisorId: "",
      supervisorName: "",
      bankDetails: {
        bankName: form.bankName,
        accountNumber: form.accountNumber,
        accountName: form.accountName,
        branchSwift: form.branchSwift,
        verified: false,
      },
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
    setRecords([newRec, ...records]);
    setShowForm(false);
    setForm({
      staffId: "",
      fullName: "",
      phone: "",
      personalEmail: "",
      address: "",
      emergencyContactName: "",
      emergencyContactPhone: "",
      emergencyContactRelationship: "",
      jobTitle: "",
      department: "",
      bankName: "",
      accountNumber: "",
      accountName: "",
      branchSwift: "",
    });
  };

  const handleVerifyBank = (id: string) => {
    setRecords((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              bankDetails: {
                ...r.bankDetails,
                verified: true,
                verifiedBy: currentUser.name,
                verifiedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
              },
            }
          : r,
      ),
    );
  };

  return (
    <SectionCard
      title="HR 01 — Employee Information"
      description="Master personnel record with personal details, emergency contact, job assignment and bank details (second-user verification required)"
      icon={UserPlus}
      actions={
        <PrimaryButton onClick={() => setShowForm(!showForm)}>
          <UserPlus className="w-4 h-4" /> New Employee Record
        </PrimaryButton>
      }
      bodyClassName="space-y-3"
    >
      <InfoCallout tone="info">
        Bank details require independent second-user verification before being used for payroll.
        Restricted to HR Admin and the employee (own record only).
      </InfoCallout>
      {showForm && (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
        >
          <Field label="Staff ID" required>
            <input
              className={inputCls}
              value={form.staffId}
              onChange={(e) => setForm({ ...form, staffId: e.target.value })}
              placeholder="E2S-001"
              required
            />
          </Field>
          <Field label="Full Name" required>
            <input
              className={inputCls}
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />
          </Field>
          <Field label="Phone">
            <input
              className={inputCls}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </Field>
          <Field label="Personal Email">
            <input
              className={inputCls}
              value={form.personalEmail}
              onChange={(e) => setForm({ ...form, personalEmail: e.target.value })}
            />
          </Field>
          <Field label="Address">
            <input
              className={inputCls}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </Field>
          <Field label="Job Title">
            <input
              className={inputCls}
              value={form.jobTitle}
              onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
            />
          </Field>
          <Field label="Department">
            <input
              className={inputCls}
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            />
          </Field>
          <Field label="Emergency Contact Name">
            <input
              className={inputCls}
              value={form.emergencyContactName}
              onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })}
            />
          </Field>
          <Field label="Emergency Contact Phone">
            <input
              className={inputCls}
              value={form.emergencyContactPhone}
              onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })}
            />
          </Field>
          <Field label="Emergency Contact Relationship">
            <input
              className={inputCls}
              value={form.emergencyContactRelationship}
              onChange={(e) => setForm({ ...form, emergencyContactRelationship: e.target.value })}
            />
          </Field>
          <div className="col-span-full pt-2 border-t border-border">
            <p className="text-[14px] font-semibold text-foreground mb-2">Bank Details</p>
          </div>
          <Field label="Bank Name">
            <input
              className={inputCls}
              value={form.bankName}
              onChange={(e) => setForm({ ...form, bankName: e.target.value })}
            />
          </Field>
          <Field label="Account Number">
            <input
              className={inputCls}
              value={form.accountNumber}
              onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
            />
          </Field>
          <Field label="Account Name">
            <input
              className={inputCls}
              value={form.accountName}
              onChange={(e) => setForm({ ...form, accountName: e.target.value })}
            />
          </Field>
          <Field label="Branch / SWIFT">
            <input
              className={inputCls}
              value={form.branchSwift}
              onChange={(e) => setForm({ ...form, branchSwift: e.target.value })}
            />
          </Field>
          <div className="col-span-full">
            <PrimaryButton type="submit">
              <UserPlus className="w-4 h-4" /> Register Employee
            </PrimaryButton>
          </div>
        </form>
      )}
      {records.length === 0 ? (
        <EmptyState message="No employee records." />
      ) : (
        records.map((emp) => (
          <div key={emp.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <RefChip>{emp.reference}</RefChip>
                <span className="font-bold text-foreground">{emp.fullName}</span>
                <span className="text-muted-foreground">({emp.staffId})</span>
              </div>
              <StatusBadge status={emp.status} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[14px] text-muted-foreground">
              <div>
                Phone: <span className="text-foreground">{emp.phone || "—"}</span>
              </div>
              <div>
                Email: <span className="text-foreground">{emp.personalEmail || "—"}</span>
              </div>
              <div>
                Job: <span className="text-foreground">{emp.jobTitle || "—"}</span>
              </div>
              <div>
                Dept: <span className="text-foreground">{emp.department || "—"}</span>
              </div>
              <div>
                Emergency:{" "}
                <span className="text-foreground">{emp.emergencyContactName || "—"}</span>
              </div>
              <div>
                Emergency Phone:{" "}
                <span className="text-foreground">{emp.emergencyContactPhone || "—"}</span>
              </div>
            </div>
            <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
              <div className="text-[13px]">
                Bank:{" "}
                <span className="font-medium text-foreground">
                  {emp.bankDetails.bankName || "—"}
                </span>
                {" · Acc: "}
                <span className="font-mono text-foreground">{emp.bankDetails.accountNumber}</span>
                {emp.bankDetails.verified ? (
                  <span className="ml-2 text-emerald-600 font-semibold">
                    ✓ Verified by {emp.bankDetails.verifiedBy}
                  </span>
                ) : (
                  <span className="ml-2 text-amber-600 font-semibold">Pending verification</span>
                )}
              </div>
              {!emp.bankDetails.verified && (
                <SecondaryButton onClick={() => handleVerifyBank(emp.id)}>
                  Verify Bank Details (2nd User)
                </SecondaryButton>
              )}
            </div>
          </div>
        ))
      )}
    </SectionCard>
  );
}

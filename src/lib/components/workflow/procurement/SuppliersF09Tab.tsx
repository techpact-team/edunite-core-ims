import React, { useState } from "react";
import { useIMS } from "../../../ims-context";
import { LegalEntityId, SupplierRecordF09 } from "../../../types/master-workflow";
import { INITIAL_SUPPLIERS_F09 } from "../../../data/procurement-records";
import { Plus, AlertTriangle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export function SuppliersF09Tab({ selectedEntity }: { selectedEntity: LegalEntityId | "ALL" }) {
  const { currentUser } = useIMS();
  const [suppliers, setSuppliers] = useState<SupplierRecordF09[]>(INITIAL_SUPPLIERS_F09);
  const [showModal, setShowModal] = useState(false);

  const [supplierName, setSupplierName] = useState("");
  const [regNo, setRegNo] = useState("");
  const [taxPin, setTaxPin] = useState("");
  const [category, setCategory] = useState("IT Hardware & Equipment");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [bankName, setBankName] = useState("National Bank of Malawi");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");

  const filtered = suppliers.filter(
    (s) => selectedEntity === "ALL" || !s.entityId || s.entityId === selectedEntity,
  );

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const isMatched = suppliers.some((s) => s.accountNumber === accountNumber);
    const created: SupplierRecordF09 = {
      id: `sup-${Date.now()}`,
      reference: `E2S-MW-F09-2025-00${suppliers.length + 4}`,
      entityId: "E2S-MW",
      supplierName,
      registrationNumber: regNo,
      taxPin,
      category,
      contactPerson,
      email,
      phone,
      bankName,
      accountNumber,
      accountName,
      branchSwift: "NBMAMWMW",
      registeredBy: currentUser.name,
      ...(isMatched
        ? {
            bankMatchWarning:
              "WARNING: Bank account matches an existing registered supplier or staff account!",
          }
        : {}),
      status: "Pending Verification",
      createdAt: new Date().toISOString().substring(0, 10),
    };
    setSuppliers([created, ...suppliers]);
    setShowModal(false);
    toast.success(
      `Supplier ${created.supplierName} registered. Status: Pending Verification. A second independent user must verify bank details.`,
    );
  };

  const handleVerify = (id: string) => {
    setSuppliers(
      suppliers.map((s) =>
        s.id === id
          ? {
              ...s,
              status: "Active",
              verifiedBy: currentUser.name,
              verificationDate: new Date().toISOString().substring(0, 10),
            }
          : s,
      ),
    );
    toast.success(
      `Bank details independently verified by ${currentUser.name}. Supplier is now Active.`,
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-xs text-muted-foreground">
          Suppliers cannot receive payment vouchers until an independent 2nd user verifies bank
          details.
        </p>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-semibold rounded-lg shadow-xs hover:bg-primary/90"
        >
          <Plus className="w-4 h-4" /> Register Supplier (F09)
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {filtered.map((s) => (
          <div
            key={s.id}
            className="bg-card border border-border rounded-xl p-4 shadow-xs space-y-2"
          >
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="font-bold text-foreground text-sm">{s.supplierName}</span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  s.status === "Active"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                }`}
              >
                {s.status}
              </span>
            </div>
            <div className="text-xs space-y-1 text-muted-foreground">
              <div>
                <strong>Category:</strong> {s.category} · PIN: {s.taxPin}
              </div>
              <div>
                <strong>Contact:</strong> {s.contactPerson} ({s.phone} · {s.email})
              </div>
              <div className="p-2 rounded bg-muted/40 font-mono text-[11px] text-foreground">
                Bank: {s.bankName} · Acc: {s.accountNumber} ({s.accountName})
              </div>
              {s.bankMatchWarning && (
                <div className="text-[11px] text-rose-600 font-bold flex items-center gap-1 p-1 bg-rose-50 dark:bg-rose-950/20 rounded">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {s.bankMatchWarning}
                </div>
              )}
              {s.status === "Active" && (
                <div className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified by {s.verifiedBy} on{" "}
                  {s.verificationDate}
                </div>
              )}
              {s.status === "Pending Verification" && (
                <button
                  onClick={() => handleVerify(s.id)}
                  className="mt-2 w-full py-1.5 rounded bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-700 transition-colors"
                >
                  Independent 2nd User Verification & Activate
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl p-5 max-w-md w-full shadow-lg space-y-3 text-xs">
            <h4 className="text-sm font-bold text-foreground">Register Supplier (F09)</h4>
            <form onSubmit={handleRegister} className="space-y-2.5">
              <div>
                <label className="font-semibold block mb-0.5">Supplier / Company Name</label>
                <input
                  type="text"
                  required
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-border rounded bg-card text-foreground"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-0.5">Reg Number</label>
                  <input
                    type="text"
                    required
                    value={regNo}
                    onChange={(e) => setRegNo(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-border rounded bg-card text-foreground font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-0.5">Tax PIN</label>
                  <input
                    type="text"
                    required
                    value={taxPin}
                    onChange={(e) => setTaxPin(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-border rounded bg-card text-foreground font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-0.5">Bank Name</label>
                  <input
                    type="text"
                    required
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-border rounded bg-card text-foreground"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-0.5">Account Number</label>
                  <input
                    type="text"
                    required
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-border rounded bg-card text-foreground font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold block mb-0.5">
                  Account Name (Must match certificate)
                </label>
                <input
                  type="text"
                  required
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-border rounded bg-card text-foreground"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 border border-border rounded text-muted-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary text-primary-foreground font-semibold rounded"
                >
                  Register F09
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

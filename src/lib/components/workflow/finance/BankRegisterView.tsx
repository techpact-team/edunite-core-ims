import React, { useState } from "react";
import { usePersistedState } from "../../../use-persisted-state";
import { useIMS } from "../../../ims-context";
import { LegalEntityId } from "../../../types/master-workflow";
import {
  INITIAL_BANK_ACCOUNTS_F38,
  INITIAL_SIGNATORY_CHANGES_F17,
} from "../../../data/finance-banking-records";
import { BankAccountWalletF38, SignatoryChangeRequestF17 } from "../../../types/finance-extended";
import { Landmark, Shield, UserCheck, Plus, AlertCircle, FileText } from "lucide-react";
import { toast } from "sonner";

export function BankRegisterView({ selectedEntity }: { selectedEntity: LegalEntityId | "ALL" }) {
  const { currentUser } = useIMS();
  const [subTab, setSubTab] = useState<"f38" | "f17">("f38");

  const [accounts, setAccounts] = usePersistedState<BankAccountWalletF38[]>(
    "bankAccounts",
    INITIAL_BANK_ACCOUNTS_F38,
  );
  const [signatoryRequests, setSignatoryRequests] = usePersistedState<SignatoryChangeRequestF17[]>(
    "signatoryChanges",
    INITIAL_SIGNATORY_CHANGES_F17,
  );

  const [showSignatoryModal, setShowSignatoryModal] = useState(false);
  const [signatoryForm, setSignatoryForm] = useState({
    accountId: accounts[0]?.id || "acc-01",
    personName: "",
    personRole: "",
    category: "Category A" as "Category A" | "Category B",
    changeType: "Add Signatory" as "Add Signatory" | "Remove Signatory" | "Update Category",
    boardResolutionRef: "BR-2025-004",
    boardApprovalDate: new Date().toISOString().substring(0, 10),
  });

  const filterByEntity = <T extends { entityId: LegalEntityId }>(list: T[]): T[] => {
    if (selectedEntity === "ALL") return list;
    return list.filter((item) => item.entityId === selectedEntity);
  };

  const handleCreateSignatoryRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!signatoryForm.boardResolutionRef.trim()) {
      toast.error("Board Approval Reference is mandatory for any signatory amendment!");
      return;
    }

    const targetAccount = accounts.find((a) => a.id === signatoryForm.accountId);
    const newRequest: SignatoryChangeRequestF17 = {
      id: `f17-${Date.now()}`,
      reference: `${targetAccount?.entityId || "E2S-MW"}-F17-2025-00${signatoryRequests.length + 2}`,
      entityId: targetAccount?.entityId || "E2S-MW",
      accountId: signatoryForm.accountId,
      accountName: targetAccount?.accountName || "Operational Account",
      changeType: signatoryForm.changeType,
      personName: signatoryForm.personName,
      personRole: signatoryForm.personRole,
      category: signatoryForm.category,
      boardResolutionRef: signatoryForm.boardResolutionRef,
      boardApprovalDate: signatoryForm.boardApprovalDate,
      status: "Submitted",
      signOff: {
        preparedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
        },
      },
      createdAt: new Date().toISOString().substring(0, 10),
    };

    setSignatoryRequests([newRequest, ...signatoryRequests]);
    setShowSignatoryModal(false);
    toast.success(
      `Signatory change request ${newRequest.reference} logged. Requires formal Board sign-off.`,
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-card border border-border rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-foreground text-sm">
              Bank Account, Wallet & Signatory Register (F38 & F17)
            </h4>
            <p className="text-xs text-muted-foreground">
              Official institutional accounts, masked numbers, auditor confirmation contacts, and
              Board-approved dual signatories.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowSignatoryModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-semibold rounded-lg shadow-xs hover:bg-primary/90"
        >
          <Plus className="w-3.5 h-3.5" /> Signatory Change (F17)
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 border-b border-border pb-2 text-xs font-semibold">
        <button
          onClick={() => setSubTab("f38")}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            subTab === "f38"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          F38 Accounts & Wallets ({filterByEntity(accounts).length})
        </button>
        <button
          onClick={() => setSubTab("f17")}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            subTab === "f17"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          F17 Signatory Board Register ({filterByEntity(signatoryRequests).length})
        </button>
      </div>

      {subTab === "f38" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filterByEntity(accounts).map((acc) => (
            <div
              key={acc.id}
              className="bg-card border border-border rounded-xl p-4 shadow-xs space-y-3 text-xs"
            >
              <div className="flex items-start justify-between border-b border-border pb-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary">{acc.reference}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-muted text-muted-foreground">
                      {acc.type}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      {acc.status}
                    </span>
                  </div>
                  <h5 className="font-bold text-foreground text-sm mt-1">{acc.institutionName}</h5>
                  <p className="text-muted-foreground text-[11px]">{acc.accountName}</p>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-muted-foreground block">Ledger Balance</span>
                  <span className="font-mono font-extrabold text-foreground text-sm">
                    {acc.currency} {acc.currentLedgerBalance.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-muted-foreground block">Masked Account:</span>
                  <span className="font-mono font-bold text-foreground">
                    {acc.maskedAccountNumber}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Auditor Contact:</span>
                  <span className="font-mono text-muted-foreground truncate block">
                    {acc.auditorConfirmationContact}
                  </span>
                </div>
              </div>

              {/* Signatories */}
              <div className="pt-2 border-t border-border space-y-1.5">
                <span className="font-bold text-foreground flex items-center gap-1.5 text-[11px]">
                  <UserCheck className="w-3.5 h-3.5 text-primary" /> Board-Approved Signatories
                  (Dual Sign-Off Required):
                </span>
                <div className="space-y-1">
                  {acc.signatories.map(
                    (sig: {
                      userId: string;
                      name: string;
                      role: string;
                      category: string;
                      boardApprovalRef: string;
                    }) => (
                      <div
                        key={sig.userId}
                        className="p-1.5 rounded bg-muted/40 flex items-center justify-between text-[11px]"
                      >
                        <div>
                          <strong className="text-foreground">{sig.name}</strong> ({sig.role})
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-mono text-[10px] font-bold">
                            {sig.category}
                          </span>
                          <span className="text-muted-foreground text-[10px]">
                            Ref: {sig.boardApprovalRef}
                          </span>
                        </div>
                      </div>
                    ),
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === "f17" && (
        <div className="bg-card border border-border rounded-xl shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted text-muted-foreground uppercase text-[11px] border-b border-border">
              <tr>
                <th className="p-3">Reference</th>
                <th className="p-3">Account</th>
                <th className="p-3">Change Type</th>
                <th className="p-3">Person & Role</th>
                <th className="p-3">Category</th>
                <th className="p-3">Board Resolution</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filterByEntity(signatoryRequests).map((r) => (
                <tr key={r.id} className="hover:bg-muted/30">
                  <td className="p-3 font-mono font-bold text-primary">{r.reference}</td>
                  <td className="p-3 font-medium">{r.accountName}</td>
                  <td className="p-3">{r.changeType}</td>
                  <td className="p-3 font-semibold">
                    {r.personName} <span className="text-muted-foreground">({r.personRole})</span>
                  </td>
                  <td className="p-3 font-mono font-bold text-primary">{r.category}</td>
                  <td className="p-3 font-mono text-[11px]">
                    {r.boardResolutionRef} ({r.boardApprovalDate})
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal: New Signatory Change F17 */}
      {showSignatoryModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl p-5 max-w-md w-full shadow-lg space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h4 className="font-bold text-foreground flex items-center gap-1.5 text-sm">
                <Shield className="w-4 h-4 text-primary" /> Signatory Change Request (F17)
              </h4>
              <span className="text-[10px] text-muted-foreground uppercase font-bold">
                Board Sign-off
              </span>
            </div>

            <form onSubmit={handleCreateSignatoryRequest} className="space-y-3">
              <div>
                <label className="font-semibold block mb-1">Target Account</label>
                <select
                  value={signatoryForm.accountId}
                  onChange={(e) =>
                    setSignatoryForm({ ...signatoryForm, accountId: e.target.value })
                  }
                  className="w-full p-2 border border-border rounded bg-background text-foreground text-xs"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.institutionName} - {a.accountName} ({a.currency})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">Change Type</label>
                  <select
                    value={signatoryForm.changeType}
                    onChange={(e) =>
                      setSignatoryForm({
                        ...signatoryForm,
                        changeType: e.target.value as any,
                      })
                    }
                    className="w-full p-2 border border-border rounded bg-background text-foreground text-xs"
                  >
                    <option value="Add Signatory">Add Signatory</option>
                    <option value="Remove Signatory">Remove Signatory</option>
                    <option value="Update Category">Update Category</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold block mb-1">Signatory Category</label>
                  <select
                    value={signatoryForm.category}
                    onChange={(e) =>
                      setSignatoryForm({
                        ...signatoryForm,
                        category: e.target.value as any,
                      })
                    }
                    className="w-full p-2 border border-border rounded bg-background text-foreground text-xs"
                  >
                    <option value="Category A">Category A (Executive / COO)</option>
                    <option value="Category B">Category B (Finance Management)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold block mb-1">Person Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Grace Mtambo"
                  value={signatoryForm.personName}
                  onChange={(e) =>
                    setSignatoryForm({ ...signatoryForm, personName: e.target.value })
                  }
                  className="w-full px-3 py-1.5 border border-border rounded bg-background text-foreground"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Official Position / Role</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chief Operating Officer"
                  value={signatoryForm.personRole}
                  onChange={(e) =>
                    setSignatoryForm({ ...signatoryForm, personRole: e.target.value })
                  }
                  className="w-full px-3 py-1.5 border border-border rounded bg-background text-foreground"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">Board Resolution Ref *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BR-2025-004"
                    value={signatoryForm.boardResolutionRef}
                    onChange={(e) =>
                      setSignatoryForm({ ...signatoryForm, boardResolutionRef: e.target.value })
                    }
                    className="w-full px-3 py-1.5 border border-border rounded bg-background text-foreground font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Resolution Date</label>
                  <input
                    type="date"
                    required
                    value={signatoryForm.boardApprovalDate}
                    onChange={(e) =>
                      setSignatoryForm({ ...signatoryForm, boardApprovalDate: e.target.value })
                    }
                    className="w-full px-3 py-1.5 border border-border rounded bg-background text-foreground"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 text-[11px]">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 inline mr-1" />
                Rule: Signatory powers can only be enacted with recorded Board approval and signed
                bank mandates.
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowSignatoryModal(false)}
                  className="px-3 py-1.5 border border-border rounded hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary text-primary-foreground font-semibold rounded hover:bg-primary/90"
                >
                  Submit for Board Approval
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

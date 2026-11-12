import React, { useState } from "react";
import { usePersistedState } from "../../use-persisted-state";
import { useIMS } from "../../ims-context";
import { LegalEntityId } from "../../types/master-workflow";
import {
  INITIAL_BUDGET_LINES,
  INITIAL_DETAILED_F01,
  INITIAL_BUDGET_REALLOCATIONS_F04,
  INITIAL_EXPENSE_REIMBURSEMENTS_F05,
  INITIAL_CASH_ADVANCES_F06,
  INITIAL_EMERGENCY_EXPENDITURES_F07,
  INITIAL_PAYMENT_VOUCHERS_F02,
} from "../../data/spending-records";
import {
  DetailedFinancialRequestF01,
  BudgetReallocationF04,
  ExpenseReimbursementF05,
  CashAdvanceF06,
  EmergencyExpenditureF07,
  PaymentVoucherF02,
} from "../../types/master-workflow";
import {
  CreditCard,
  Plus,
  AlertTriangle,
  FileCheck2,
  Clock,
  CheckCircle2,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

export function SpendingFlowView({ selectedEntity }: { selectedEntity: LegalEntityId | "ALL" }) {
  const { currentUser } = useIMS();
  const [subTab, setSubTab] = useState<"f01" | "f02" | "f04" | "f05" | "f06" | "f07" | "budgets">(
    "f01",
  );

  const [budgetLines, setBudgetLines] = usePersistedState("budgetLines", INITIAL_BUDGET_LINES);
  const [f01Requests, setF01Requests] = usePersistedState<DetailedFinancialRequestF01[]>(
    "f01Requests",
    INITIAL_DETAILED_F01,
  );
  const [f04Reallocations, setF04Reallocations] = usePersistedState<BudgetReallocationF04[]>(
    "f04Reallocations",
    INITIAL_BUDGET_REALLOCATIONS_F04,
  );
  const [f05Claims, setF05Claims] = usePersistedState<ExpenseReimbursementF05[]>(
    "f05Claims",
    INITIAL_EXPENSE_REIMBURSEMENTS_F05,
  );
  const [f06Advances, setF06Advances] = usePersistedState<CashAdvanceF06[]>(
    "f06Advances",
    INITIAL_CASH_ADVANCES_F06,
  );
  const [f07Emergencies, setF07Emergencies] = usePersistedState<EmergencyExpenditureF07[]>(
    "f07Emergencies",
    INITIAL_EMERGENCY_EXPENDITURES_F07,
  );
  const [f02Vouchers, setF02Vouchers] = usePersistedState<PaymentVoucherF02[]>(
    "f02Vouchers",
    INITIAL_PAYMENT_VOUCHERS_F02,
  );

  const [showF01Modal, setShowF01Modal] = useState(false);
  const [showF02Modal, setShowF02Modal] = useState(false);
  const [showF05Modal, setShowF05Modal] = useState(false);
  const [showF06Modal, setShowF06Modal] = useState(false);
  const [showF07Modal, setShowF07Modal] = useState(false);

  const [f01Form, setF01Form] = useState({
    purpose: "",
    beneficiaries: "",
    requiredDate: new Date(Date.now() + 7 * 86400000).toISOString().substring(0, 10),
    currency: "MWK" as "MWK" | "USD",
    budgetLineCode: "BL-FARM-201",
    grantCode: "GNT-DANIDA-2024-01",
    itemDesc: "Seed packs & demonstration kits",
    itemQty: 1,
    itemCost: 150000,
    hasAttachment: true,
    missingReason: "",
  });

  const filterByEntity = <T extends { entityId?: LegalEntityId }>(list: T[]): T[] => {
    if (selectedEntity === "ALL") return list;
    return list.filter((item) => !item.entityId || item.entityId === selectedEntity);
  };

  const getAvailableBalance = (code: string) => {
    const b = budgetLines.find((x) => x.code === code);
    return b ? b.allocated - b.committed - b.spent : 0;
  };

  const hasOverdueAdvance = f06Advances.some(
    (a) =>
      a.employeeName === currentUser.name &&
      a.outstandingBalance > 0 &&
      new Date(a.retirementDeadline) < new Date(),
  );

  const handleF01Submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cost = f01Form.itemQty * f01Form.itemCost;
    const avail = getAvailableBalance(f01Form.budgetLineCode);
    if (cost > avail) {
      toast.error(
        `Budget line ${f01Form.budgetLineCode} available balance is ${f01Form.currency} ${avail.toLocaleString()}. Insufficient balance! Attach an F04 reallocation or reduce amount.`,
      );
      return;
    }
    if (!f01Form.hasAttachment && !f01Form.missingReason) {
      toast.error(
        "Evidence required: please attach quote/budget or enter written reason for exception.",
      );
      return;
    }
    const created: DetailedFinancialRequestF01 = {
      id: `f01-${Date.now()}`,
      reference: `E2S-MW-F01-2025-00${f01Requests.length + 14}`,
      entityId: "E2S-MW",
      version: 1,
      requesterId: currentUser.id,
      requesterName: currentUser.name,
      departmentOrProject: currentUser.departmentId,
      purpose: f01Form.purpose,
      beneficiaries: f01Form.beneficiaries || "Community partners",
      requiredDate: f01Form.requiredDate,
      currency: f01Form.currency,
      items: [
        {
          id: "it-1",
          description: f01Form.itemDesc,
          quantity: f01Form.itemQty,
          unitCost: f01Form.itemCost,
          total: cost,
        },
      ],
      totalAmount: cost,
      budgetLineCode: f01Form.budgetLineCode,
      fundingRestrictionOrGrantCode: f01Form.grantCode,
      attachments: f01Form.hasAttachment
        ? [{ id: "att-1", name: "Vendor Invoice / Budget.pdf" }]
        : [],
      missingEvidenceReason: f01Form.missingReason,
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
      updatedAt: new Date().toISOString().substring(0, 10),
    };
    setBudgetLines((prev) =>
      prev.map((b) =>
        b.code === f01Form.budgetLineCode ? { ...b, committed: b.committed + cost } : b,
      ),
    );
    setF01Requests([created, ...f01Requests]);
    setShowF01Modal(false);
    toast.success(
      `F01 Request ${created.reference} submitted. Committed ${f01Form.currency} ${cost.toLocaleString()} to budget line.`,
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-primary" />
            Spending Flow (F01 - F07)
          </h3>
          <p className="text-xs text-muted-foreground">
            Strict separation of duties, automatic budget line commitment, receipt checklists, and
            voucher releases.
          </p>
        </div>
        {hasOverdueAdvance && (
          <div className="flex items-center gap-2 px-3 py-1 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 text-xs font-semibold rounded-lg">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>Overdue Cash Advance detected: New advance requests blocked until retired.</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-border pb-2 text-xs font-semibold">
        {(["f01", "f02", "f04", "f05", "f06", "f07", "budgets"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setSubTab(tab)}
            className={`px-3 py-1.5 rounded-lg transition-colors uppercase ${
              subTab === tab
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted"
            }`}
          >
            {tab === "f01"
              ? `F01 Requests (${filterByEntity(f01Requests).length})`
              : tab === "f02"
                ? `F02 Vouchers (${filterByEntity(f02Vouchers).length})`
                : tab === "f04"
                  ? `F04 Realloc (${filterByEntity(f04Reallocations).length})`
                  : tab === "f05"
                    ? `F05 Claims (${filterByEntity(f05Claims).length})`
                    : tab === "f06"
                      ? `F06 Advances (${filterByEntity(f06Advances).length})`
                      : tab === "f07"
                        ? `F07 Emergency (${filterByEntity(f07Emergencies).length})`
                        : "Live Budgets"}
          </button>
        ))}
      </div>

      {subTab === "f01" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">
              Requires Finance Management review and ED approval.
            </span>
            <button
              onClick={() => setShowF01Modal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-semibold rounded-lg shadow-xs hover:bg-primary/90"
            >
              <Plus className="w-4 h-4" /> New Financial Request (F01)
            </button>
          </div>
          <div className="bg-card border border-border rounded-xl shadow-xs overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted text-muted-foreground uppercase text-[11px] p-2 border-b border-border">
                <tr>
                  <th className="p-3">Reference</th>
                  <th className="p-3">Requester</th>
                  <th className="p-3">Budget Line</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Sign-off</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filterByEntity(f01Requests).map((r) => (
                  <tr key={r.id} className="hover:bg-muted/30">
                    <td className="p-3 font-mono font-bold text-primary">{r.reference}</td>
                    <td className="p-3 font-medium">{r.requesterName}</td>
                    <td className="p-3 font-mono text-[11px]">{r.budgetLineCode}</td>
                    <td className="p-3 font-mono font-bold">
                      {r.currency} {r.totalAmount.toLocaleString()}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {r.status}
                      </span>
                    </td>
                    <td className="p-3 text-[11px] text-muted-foreground">
                      Prep: {r.signOff.preparedBy?.name || "—"} · Appr:{" "}
                      {r.signOff.decidedBy?.name || "Pending"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === "f02" && (
        <div className="space-y-4">
          <div className="bg-card border border-border rounded-xl shadow-xs overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted text-muted-foreground uppercase text-[11px] border-b border-border">
                <tr>
                  <th className="p-3">Voucher Ref</th>
                  <th className="p-3">Payee</th>
                  <th className="p-3">Gross / Net</th>
                  <th className="p-3">Tax Treatment</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Release & Proof</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filterByEntity(f02Vouchers).map((v) => (
                  <tr key={v.id} className="hover:bg-muted/30">
                    <td className="p-3 font-mono font-bold text-primary">{v.reference}</td>
                    <td className="p-3 font-semibold">{v.payee}</td>
                    <td className="p-3 font-mono">
                      <div className="font-bold">
                        {v.currency} {v.netPayable.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        Gross: {v.amount.toLocaleString()}
                      </div>
                    </td>
                    <td className="p-3 text-[11px]">{v.taxTreatment}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                        {v.status}
                      </span>
                    </td>
                    <td className="p-3 text-[11px]">
                      {v.releasedAt ? (
                        <span className="text-emerald-600 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Released ({v.paymentProofUrl})
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            setF02Vouchers(
                              f02Vouchers.map((item) =>
                                item.id === v.id
                                  ? {
                                      ...item,
                                      status: "Released",
                                      releasedAt: new Date().toISOString().substring(0, 10),
                                      paymentProofUrl: `EFT-TXN-${v.reference}.pdf`,
                                      signOff: {
                                        ...item.signOff,
                                        executedBy: {
                                          name: currentUser.name,
                                          role: currentUser.role,
                                          userId: currentUser.id,
                                          signedAt: new Date().toISOString(),
                                        },
                                      },
                                    }
                                  : item,
                              ),
                            );
                            toast.success(`Voucher ${v.reference} released with EFT proof.`);
                          }}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold text-[11px]"
                        >
                          Release Payment
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === "budgets" && (
        <div className="bg-card border border-border rounded-xl p-4 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted text-muted-foreground uppercase text-[11px]">
              <tr>
                <th className="p-3">Line Code</th>
                <th className="p-3">Name</th>
                <th className="p-3">Allocated</th>
                <th className="p-3">Committed</th>
                <th className="p-3">Spent</th>
                <th className="p-3">Available Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {budgetLines.map((b) => (
                <tr key={b.code}>
                  <td className="p-3 font-mono font-bold text-primary">{b.code}</td>
                  <td className="p-3 font-medium">{b.name}</td>
                  <td className="p-3 font-mono">
                    {b.currency} {b.allocated.toLocaleString()}
                  </td>
                  <td className="p-3 font-mono text-amber-600">
                    {b.currency} {b.committed.toLocaleString()}
                  </td>
                  <td className="p-3 font-mono">
                    {b.currency} {b.spent.toLocaleString()}
                  </td>
                  <td className="p-3 font-mono font-bold text-emerald-600">
                    {b.currency} {(b.allocated - b.committed - b.spent).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal F01 */}
      {showF01Modal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl p-5 max-w-md w-full shadow-lg space-y-3 text-xs">
            <h4 className="text-sm font-bold text-foreground">New Financial Request (F01)</h4>
            <form onSubmit={handleF01Submit} className="space-y-3">
              <div>
                <label className="font-semibold block mb-1">Purpose of Expenditure</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Literacy materials"
                  value={f01Form.purpose}
                  onChange={(e) => setF01Form({ ...f01Form, purpose: e.target.value })}
                  className="w-full px-3 py-1.5 border border-border rounded bg-card text-foreground"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">Budget Line</label>
                  <select
                    value={f01Form.budgetLineCode}
                    onChange={(e) => setF01Form({ ...f01Form, budgetLineCode: e.target.value })}
                    className="w-full px-2 py-1.5 border border-border rounded bg-card text-foreground font-mono"
                  >
                    {budgetLines.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.code} (Avail: {(b.allocated - b.committed - b.spent).toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1">
                    Estimated Cost ({f01Form.currency})
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={f01Form.itemCost}
                    onChange={(e) => setF01Form({ ...f01Form, itemCost: Number(e.target.value) })}
                    className="w-full px-2 py-1.5 border border-border rounded bg-card text-foreground font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowF01Modal(false)}
                  className="px-3 py-1.5 border border-border rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary text-primary-foreground font-semibold rounded"
                >
                  Submit F01
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

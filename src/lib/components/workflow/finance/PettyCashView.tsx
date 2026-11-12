import React, { useState } from "react";
import { usePersistedState } from "../../../use-persisted-state";
import { useIMS } from "../../../ims-context";
import { LegalEntityId } from "../../../types/master-workflow";
import {
  INITIAL_PETTY_CASH_SETTINGS,
  INITIAL_PETTY_CASH_VOUCHERS_F14,
  INITIAL_PETTY_CASH_COUNTS_F15,
} from "../../../data/finance-banking-records";
import {
  PettyCashVoucherF14,
  PettyCashCountF15,
  PettyCashCountDenomination,
  PettyCashSettings,
} from "../../../types/finance-extended";
import {
  Wallet,
  Plus,
  AlertOctagon,
  CheckCircle2,
  FileCheck2,
  Calculator,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";

export function PettyCashView({ selectedEntity }: { selectedEntity: LegalEntityId | "ALL" }) {
  const { currentUser } = useIMS();
  const [subTab, setSubTab] = useState<"f14" | "f15">("f14");

  const effectiveEntity: LegalEntityId = selectedEntity === "ALL" ? "E2S-MW" : selectedEntity;
  const currentSettings: PettyCashSettings =
    INITIAL_PETTY_CASH_SETTINGS.find((s: PettyCashSettings) => s.entityId === effectiveEntity) ??
    INITIAL_PETTY_CASH_SETTINGS[0]!;

  const [vouchers, setVouchers] = usePersistedState<PettyCashVoucherF14[]>(
    "pettyCashVouchers",
    INITIAL_PETTY_CASH_VOUCHERS_F14,
  );
  const [counts, setCounts] = usePersistedState<PettyCashCountF15[]>(
    "pettyCashCounts",
    INITIAL_PETTY_CASH_COUNTS_F15,
  );

  // New F14 Voucher Form state
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [voucherForm, setVoucherForm] = useState({
    payee: "",
    purpose: "",
    amount: 15000,
    budgetLine: "BL-ADM-101",
    receiptAttached: true,
  });

  // New F15 Count Form state
  const [showCountModal, setShowCountModal] = useState(false);
  const [countForm, setCountForm] = useState<{
    denominations: PettyCashCountDenomination[];
    explanation: string;
  }>({
    denominations: [
      { denomination: "MWK 5,000", count: 80, value: 400000 },
      { denomination: "MWK 2,000", count: 30, value: 60000 },
      { denomination: "MWK 1,000", count: 7, value: 7000 },
      { denomination: "MWK 500", count: 1, value: 500 },
    ],
    explanation: "",
  });

  const activeVouchersTotal = vouchers
    .filter((v) => v.entityId === effectiveEntity && v.status === "Approved")
    .reduce((sum, v) => sum + v.amount, 0);

  const expectedCashInSafe = currentSettings.floatAmount - activeVouchersTotal;

  const totalCountedCash = countForm.denominations.reduce((sum, d) => sum + d.value, 0);
  const countVariance = totalCountedCash - expectedCashInSafe;

  const handleCreateVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    // Ceiling check rule: block if above ceiling
    if (voucherForm.amount > currentSettings.voucherCeiling) {
      toast.error(
        `Petty cash ceiling exceeded! The maximum allowable voucher is ${currentSettings.currency} ${currentSettings.voucherCeiling.toLocaleString()}. Please raise a formal Financial Request (F01).`,
      );
      return;
    }
    if (voucherForm.amount > expectedCashInSafe) {
      toast.error(
        `Insufficient cash in safe! Available: ${currentSettings.currency} ${expectedCashInSafe.toLocaleString()}. Reimbursing float is required.`,
      );
      return;
    }

    const newVoucher: PettyCashVoucherF14 = {
      id: `pcv-${Date.now()}`,
      reference: `${effectiveEntity}-F14-2025-00${vouchers.length + 1}`,
      entityId: effectiveEntity,
      version: 1,
      custodianId: currentUser.employeeId || currentUser.id,
      custodianName: currentUser.name,
      payee: voucherForm.payee,
      purpose: voucherForm.purpose,
      amount: voucherForm.amount,
      currency: currentSettings.currency,
      budgetLine: voucherForm.budgetLine,
      receiptAttached: voucherForm.receiptAttached,
      receiptRef: voucherForm.receiptAttached ? "Attached_Receipt.pdf" : undefined,
      status: "Approved",
      signOff: {
        preparedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
        },
        decidedBy: {
          name: "Finance Manager",
          role: "management_finance",
          userId: "u-fin-mgmt",
          decision: "Approved",
          signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
        },
      },
      createdAt: new Date().toISOString().substring(0, 10),
    };

    setVouchers([newVoucher, ...vouchers]);
    setShowVoucherModal(false);
    toast.success(
      `Petty Cash Voucher ${newVoucher.reference} (${currentSettings.currency} ${voucherForm.amount.toLocaleString()}) approved and issued.`,
    );
  };

  const handleCreateCount = (e: React.FormEvent) => {
    e.preventDefault();
    if (countVariance !== 0 && !countForm.explanation.trim()) {
      toast.error(
        "A physical count difference exists! An explicit explanation must be provided before submission.",
      );
      return;
    }

    const newCount: PettyCashCountF15 = {
      id: `pcc-${Date.now()}`,
      reference: `${effectiveEntity}-F15-2025-00${counts.length + 1}`,
      entityId: effectiveEntity,
      countDate: new Date().toISOString().substring(0, 10),
      custodianName: currentSettings.custodianName,
      counterName: `${currentUser.name} (${currentUser.role})`,
      floatAmount: currentSettings.floatAmount,
      vouchersTotal: activeVouchersTotal,
      expectedCash: expectedCashInSafe,
      countedCash: totalCountedCash,
      difference: countVariance,
      currency: currentSettings.currency,
      denominations: countForm.denominations,
      explanationIfDifference: countForm.explanation,
      reviewerNotes:
        "Physical notes and coins verified independently. Differences never auto-adjusted.",
      status: countVariance === 0 ? "Approved" : "In Review",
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

    setCounts([newCount, ...counts]);
    setShowCountModal(false);
    toast.success(
      `Petty cash count ${newCount.reference} recorded. Variance: ${currentSettings.currency} ${countVariance.toLocaleString()}.`,
    );
  };

  return (
    <div className="space-y-4">
      {/* Header Info Banner */}
      <div className="bg-card border border-border rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-foreground text-sm flex items-center gap-2">
              Petty Cash Management (F14 & F15)
              <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground font-mono">
                {effectiveEntity}
              </span>
            </h4>
            <p className="text-xs text-muted-foreground">
              Configured Float:{" "}
              <strong className="text-foreground">
                {currentSettings.currency} {currentSettings.floatAmount.toLocaleString()}
              </strong>{" "}
              · Per-Voucher Ceiling:{" "}
              <strong className="text-foreground">
                {currentSettings.currency} {currentSettings.voucherCeiling.toLocaleString()}
              </strong>{" "}
              · Custodian: {currentSettings.custodianName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-right text-xs pr-2 border-r border-border">
            <span className="text-muted-foreground block text-[11px]">Expected Safe Cash</span>
            <span className="font-mono font-extrabold text-emerald-600">
              {currentSettings.currency} {expectedCashInSafe.toLocaleString()}
            </span>
          </div>
          <button
            onClick={() => setShowVoucherModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-semibold rounded-lg shadow-xs hover:bg-primary/90"
          >
            <Plus className="w-3.5 h-3.5" /> New Voucher (F14)
          </button>
          <button
            onClick={() => setShowCountModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-secondary text-secondary-foreground text-xs font-semibold rounded-lg shadow-xs hover:bg-secondary/90 border border-border"
          >
            <Calculator className="w-3.5 h-3.5" /> Cash Count (F15)
          </button>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex gap-1.5 border-b border-border pb-2 text-xs font-semibold">
        <button
          onClick={() => setSubTab("f14")}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            subTab === "f14"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          F14 Vouchers ({vouchers.filter((v) => v.entityId === effectiveEntity).length})
        </button>
        <button
          onClick={() => setSubTab("f15")}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            subTab === "f15"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          F15 Physical Counts ({counts.filter((c) => c.entityId === effectiveEntity).length})
        </button>
      </div>

      {/* SubTab F14: Vouchers */}
      {subTab === "f14" && (
        <div className="bg-card border border-border rounded-xl shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted text-muted-foreground uppercase text-[11px] border-b border-border">
              <tr>
                <th className="p-3">Reference</th>
                <th className="p-3">Payee</th>
                <th className="p-3">Purpose</th>
                <th className="p-3">Budget Line</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Receipt</th>
                <th className="p-3">Status</th>
                <th className="p-3">Sign-off</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {vouchers
                .filter((v) => v.entityId === effectiveEntity)
                .map((v) => (
                  <tr key={v.id} className="hover:bg-muted/30">
                    <td className="p-3 font-mono font-bold text-primary">{v.reference}</td>
                    <td className="p-3 font-semibold">{v.payee}</td>
                    <td className="p-3 text-muted-foreground max-w-xs truncate">{v.purpose}</td>
                    <td className="p-3 font-mono text-[11px]">{v.budgetLine}</td>
                    <td className="p-3 font-mono font-bold">
                      {v.currency} {v.amount.toLocaleString()}
                    </td>
                    <td className="p-3">
                      {v.receiptAttached ? (
                        <span className="text-emerald-600 font-semibold text-[11px] flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Attached
                        </span>
                      ) : (
                        <span className="text-rose-600 font-semibold text-[11px]">Missing</span>
                      )}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {v.status}
                      </span>
                    </td>
                    <td className="p-3 text-[11px] text-muted-foreground">
                      Prep: {v.signOff.preparedBy?.name || "—"} · Appr:{" "}
                      {v.signOff.decidedBy?.name || "—"}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {/* SubTab F15: Physical Counts */}
      {subTab === "f15" && (
        <div className="bg-card border border-border rounded-xl shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted text-muted-foreground uppercase text-[11px] border-b border-border">
              <tr>
                <th className="p-3">Count Ref</th>
                <th className="p-3">Date</th>
                <th className="p-3">Independent Counter</th>
                <th className="p-3">Float / Vouchers</th>
                <th className="p-3">Expected Cash</th>
                <th className="p-3">Counted Cash</th>
                <th className="p-3">Variance</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {counts
                .filter((c) => c.entityId === effectiveEntity)
                .map((c) => (
                  <tr key={c.id} className="hover:bg-muted/30">
                    <td className="p-3 font-mono font-bold text-primary">{c.reference}</td>
                    <td className="p-3 font-medium">{c.countDate}</td>
                    <td className="p-3">{c.counterName}</td>
                    <td className="p-3 font-mono text-[11px]">
                      Float: {c.floatAmount.toLocaleString()} / Vouch:{" "}
                      {c.vouchersTotal.toLocaleString()}
                    </td>
                    <td className="p-3 font-mono font-semibold">
                      {c.currency} {c.expectedCash.toLocaleString()}
                    </td>
                    <td className="p-3 font-mono font-bold text-foreground">
                      {c.currency} {c.countedCash.toLocaleString()}
                    </td>
                    <td className="p-3 font-mono font-bold">
                      {c.difference === 0 ? (
                        <span className="text-emerald-600">0.00 (Balanced)</span>
                      ) : (
                        <span className="text-rose-600">
                          {c.difference > 0 ? "+" : ""}
                          {c.difference.toLocaleString()} (Needs Review)
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL: New Petty Cash Voucher F14 */}
      {showVoucherModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl p-5 max-w-md w-full shadow-lg space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h4 className="font-bold text-foreground flex items-center gap-1.5 text-sm">
                <Wallet className="w-4 h-4 text-primary" /> New Petty Cash Voucher (F14)
              </h4>
              <span className="font-mono text-[11px] text-muted-foreground">
                Ceiling: {currentSettings.currency}{" "}
                {currentSettings.voucherCeiling.toLocaleString()}
              </span>
            </div>

            <form onSubmit={handleCreateVoucher} className="space-y-3">
              <div>
                <label className="font-semibold block mb-1">Payee (Vendor / Person)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Area 14 Stationery Mart"
                  value={voucherForm.payee}
                  onChange={(e) => setVoucherForm({ ...voucherForm, payee: e.target.value })}
                  className="w-full px-3 py-1.5 border border-border rounded bg-background text-foreground"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Purpose / Items Description</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Receipt books & whiteboard markers for field training"
                  value={voucherForm.purpose}
                  onChange={(e) => setVoucherForm({ ...voucherForm, purpose: e.target.value })}
                  className="w-full px-3 py-1.5 border border-border rounded bg-background text-foreground"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">
                    Amount ({currentSettings.currency})
                  </label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={voucherForm.amount}
                    onChange={(e) =>
                      setVoucherForm({ ...voucherForm, amount: Number(e.target.value) })
                    }
                    className="w-full px-3 py-1.5 border border-border rounded bg-background text-foreground font-mono"
                  />
                  {voucherForm.amount > currentSettings.voucherCeiling && (
                    <span className="text-[10px] text-rose-600 block mt-1 font-semibold">
                      Exceeds ceiling! Must use F01.
                    </span>
                  )}
                </div>

                <div>
                  <label className="font-semibold block mb-1">Budget Line</label>
                  <select
                    value={voucherForm.budgetLine}
                    onChange={(e) => setVoucherForm({ ...voucherForm, budgetLine: e.target.value })}
                    className="w-full px-2 py-1.5 border border-border rounded bg-background text-foreground font-mono text-xs"
                  >
                    <option value="BL-ADM-101">BL-ADM-101 (Office Supplies)</option>
                    <option value="BL-OPS-102">BL-OPS-102 (Fuel & Utilities)</option>
                    <option value="BL-FARM-201">BL-FARM-201 (Demonstration Kits)</option>
                    <option value="BL-VLC-301">BL-VLC-301 (Curriculum Logistics)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="recAtt"
                  checked={voucherForm.receiptAttached}
                  onChange={(e) =>
                    setVoucherForm({ ...voucherForm, receiptAttached: e.target.checked })
                  }
                  className="rounded border-border"
                />
                <label htmlFor="recAtt" className="font-semibold text-xs">
                  Physical / scanned receipt attached
                </label>
              </div>

              <div className="p-2.5 rounded-lg bg-muted text-muted-foreground text-[11px]">
                <ShieldAlert className="w-3.5 h-3.5 text-primary inline mr-1" />
                Vouchers above the ceiling ({currentSettings.currency}{" "}
                {currentSettings.voucherCeiling.toLocaleString()}) are strictly blocked to enforce
                the financial authority matrix.
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowVoucherModal(false)}
                  className="px-3 py-1.5 border border-border rounded hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary text-primary-foreground font-semibold rounded hover:bg-primary/90"
                >
                  Authorize Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Scheduled Cash Count F15 */}
      {showCountModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl p-5 max-w-lg w-full shadow-lg space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h4 className="font-bold text-foreground flex items-center gap-1.5 text-sm">
                <Calculator className="w-4 h-4 text-primary" /> Scheduled Petty Cash Count (F15)
              </h4>
              <span className="font-mono text-xs">
                Expected: {currentSettings.currency} {expectedCashInSafe.toLocaleString()}
              </span>
            </div>

            <form onSubmit={handleCreateCount} className="space-y-3">
              <p className="text-muted-foreground text-[11px]">
                Count physical banknotes and coins in the cash box. Differences are never
                auto-adjusted and require independent review.
              </p>

              <div className="border border-border rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted text-[11px] border-b border-border">
                    <tr>
                      <th className="p-2">Denomination</th>
                      <th className="p-2">Quantity</th>
                      <th className="p-2 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {countForm.denominations.map((d, idx) => {
                      const unitVal = d.denomination.includes("5,000")
                        ? 5000
                        : d.denomination.includes("2,000")
                          ? 2000
                          : d.denomination.includes("1,000")
                            ? 1000
                            : 500;
                      return (
                        <tr key={d.denomination}>
                          <td className="p-2 font-mono">{d.denomination}</td>
                          <td className="p-2">
                            <input
                              type="number"
                              min={0}
                              value={d.count}
                              onChange={(e) => {
                                const newQty = Number(e.target.value);
                                const updated = [...countForm.denominations];
                                updated[idx] = {
                                  ...d,
                                  count: newQty,
                                  value: newQty * unitVal,
                                };
                                setCountForm({ ...countForm, denominations: updated });
                              }}
                              className="w-20 px-2 py-1 border border-border rounded font-mono text-xs bg-background"
                            />
                          </td>
                          <td className="p-2 text-right font-mono font-semibold">
                            {d.value.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="p-2.5 rounded-lg bg-muted flex items-center justify-between font-mono text-xs">
                <span>Total Counted Cash:</span>
                <span className="font-bold text-foreground">
                  {currentSettings.currency} {totalCountedCash.toLocaleString()}
                </span>
              </div>

              <div
                className={`p-2.5 rounded-lg flex items-center justify-between font-mono text-xs ${
                  countVariance === 0
                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200"
                }`}
              >
                <span>Count Variance (Counted - Expected):</span>
                <span className="font-extrabold">
                  {countVariance === 0 ? "Balanced (0.00)" : countVariance.toLocaleString()}
                </span>
              </div>

              {countVariance !== 0 && (
                <div>
                  <label className="font-semibold block mb-1 text-rose-600">
                    Mandatory Explanation of Difference *
                  </label>
                  <textarea
                    required
                    rows={2}
                    placeholder="Enter reason for variance and immediate corrective step..."
                    value={countForm.explanation}
                    onChange={(e) => setCountForm({ ...countForm, explanation: e.target.value })}
                    className="w-full p-2 border border-rose-300 rounded bg-background text-foreground text-xs"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowCountModal(false)}
                  className="px-3 py-1.5 border border-border rounded hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary text-primary-foreground font-semibold rounded hover:bg-primary/90"
                >
                  Submit Count (F15)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

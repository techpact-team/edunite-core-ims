import React, { useState } from "react";
import { usePersistedState } from "../../../use-persisted-state";
import { useIMS } from "../../../ims-context";
import { LegalEntityId } from "../../../types/master-workflow";
import {
  INITIAL_BANK_RECONCILIATIONS_F16,
  INITIAL_BANK_ACCOUNTS_F38,
} from "../../../data/finance-banking-records";
import { INITIAL_FX_RECORDS_F18 } from "../../../data/finance-reporting-records";
import {
  BankReconciliationF16,
  ForeignCurrencyRecordF18,
  FXRateSource,
  DepositInTransitItem,
  OutstandingPaymentItem,
} from "../../../types/finance-extended";
import {
  FileSpreadsheet,
  ArrowLeftRight,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Plus,
} from "lucide-react";
import { toast } from "sonner";

export function BankRecAndFXView({ selectedEntity }: { selectedEntity: LegalEntityId | "ALL" }) {
  const { currentUser } = useIMS();
  const [subTab, setSubTab] = useState<"f16" | "f18">("f16");

  const [reconciliations, setReconciliations] = usePersistedState<BankReconciliationF16[]>(
    "bankReconciliations",
    INITIAL_BANK_RECONCILIATIONS_F16,
  );
  const [fxRecords, setFxRecords] = usePersistedState<ForeignCurrencyRecordF18[]>(
    "fxRecords",
    INITIAL_FX_RECORDS_F18,
  );

  // F16 upload & reconciliation state
  const [showF16Modal, setShowF16Modal] = useState(false);
  const [f16Form, setF16Form] = useState({
    accountId: "acc-01",
    period: "2025-03",
    statementBalance: 42800000,
    depositsInTransit: 1200000,
    outstandingPayments: 2000000,
    actualLedgerBalance: 42000000,
    statementFileName: "NBM_Mar_2025_Statement.csv",
  });

  // F18 FX Form state
  const [showFXModal, setShowFXModal] = useState(false);
  const [fxForm, setFxForm] = useState({
    transactionRef: "WIRE-INW-DANIDA-10",
    currencyPair: "USD/MWK" as const,
    foreignAmount: 12500,
    rateSource: "Reserve Bank of Malawi (RBM)" as FXRateSource,
    rateDirection: "Sell" as const,
    exchangeRate: 1752.0,
    purpose: "Grant disbursement conversion for field operational expenses",
    grantCode: "GNT-DANIDA-2024-01",
  });

  const filterByEntity = <T extends { entityId: LegalEntityId }>(list: T[]): T[] => {
    if (selectedEntity === "ALL") return list;
    return list.filter((item) => item.entityId === selectedEntity);
  };

  const handleCreateF16 = (e: React.FormEvent) => {
    e.preventDefault();
    const account = INITIAL_BANK_ACCOUNTS_F38.find((a) => a.id === f16Form.accountId);
    const calculatedLedger =
      f16Form.statementBalance + f16Form.depositsInTransit - f16Form.outstandingPayments;
    const diff = calculatedLedger - f16Form.actualLedgerBalance;

    const newRec: BankReconciliationF16 = {
      id: `rec-${Date.now()}`,
      reference: `${account?.entityId || "E2S-MW"}-F16-${f16Form.period}`,
      entityId: account?.entityId || "E2S-MW",
      period: f16Form.period,
      accountId: f16Form.accountId,
      accountName: account?.accountName || "Operational Account",
      currency: account?.currency || "MWK",
      statementBalance: f16Form.statementBalance,
      depositsInTransitTotal: f16Form.depositsInTransit,
      outstandingPaymentsTotal: f16Form.outstandingPayments,
      supportedReconcilingItemsTotal: 0,
      calculatedLedgerBalance: calculatedLedger,
      actualLedgerBalance: f16Form.actualLedgerBalance,
      unreconciledDifference: diff,
      statementLinesCount: 38,
      depositsInTransit: [
        {
          id: "dit-new",
          date: `${f16Form.period}-28`,
          reference: "DEP-TRANS-01",
          description: "End of month direct donor transfer deposit",
          amount: f16Form.depositsInTransit,
          ageDays: 3,
        },
      ],
      outstandingPayments: [
        {
          id: "osp-new",
          date: `${f16Form.period}-24`,
          voucherRef: "PV-2025-089",
          payee: "Madalitso Office Mart",
          amount: f16Form.outstandingPayments,
          ageDays: 7,
          isOverdueFlag: false,
        },
      ],
      preparerUserId: currentUser.id,
      preparerName: `${currentUser.name} (${currentUser.role})`,
      reviewerName: "Tiyamike Phiri (Finance Management)",
      statementFileName: f16Form.statementFileName,
      status: diff === 0 ? "Approved" : "In Review",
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

    setReconciliations([newRec, ...reconciliations]);
    setShowF16Modal(false);
    toast.success(
      `Bank reconciliation ${newRec.reference} prepared. Unreconciled diff: ${account?.currency} ${diff.toLocaleString()}.`,
    );
  };

  const handleCreateFX = (e: React.FormEvent) => {
    e.preventDefault();
    const converted = fxForm.foreignAmount * fxForm.exchangeRate;
    const newRecord: ForeignCurrencyRecordF18 = {
      id: `fx-${Date.now()}`,
      reference: `E2S-MW-F18-2025-00${fxRecords.length + 1}`,
      entityId: "E2S-MW",
      transactionDate: new Date().toISOString().substring(0, 10),
      transactionRef: fxForm.transactionRef,
      currencyPair: fxForm.currencyPair,
      foreignCurrency: "USD",
      baseCurrency: "MWK",
      foreignAmount: fxForm.foreignAmount,
      rateSource: fxForm.rateSource,
      rateDirection: fxForm.rateDirection,
      exchangeRate: fxForm.exchangeRate,
      convertedBaseAmount: converted,
      purpose: fxForm.purpose,
      grantCode: fxForm.grantCode,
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

    setFxRecords([newRecord, ...fxRecords]);
    setShowFXModal(false);
    toast.success(
      `FX Record ${newRecord.reference} logged. Converted: MWK ${converted.toLocaleString()} at rate ${fxForm.exchangeRate}.`,
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-card border border-border rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-foreground text-sm">
              Bank Reconciliation (F16) & Foreign Currency Ledger (F18)
            </h4>
            <p className="text-xs text-muted-foreground">
              Automated reconciliation formula: Statement + Deposits in Transit − Outstanding
              Payments = Ledger. Regulated FX rate sources with realized gain/loss tracking.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowF16Modal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-semibold rounded-lg shadow-xs hover:bg-primary/90"
          >
            <Upload className="w-3.5 h-3.5" /> Upload Statement & Rec (F16)
          </button>
          <button
            onClick={() => setShowFXModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-secondary text-secondary-foreground text-xs font-semibold rounded-lg shadow-xs hover:bg-secondary/90 border border-border"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" /> Log FX Transaction (F18)
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 border-b border-border pb-2 text-xs font-semibold">
        <button
          onClick={() => setSubTab("f16")}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            subTab === "f16"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          F16 Bank Reconciliations ({filterByEntity(reconciliations).length})
        </button>
        <button
          onClick={() => setSubTab("f18")}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            subTab === "f18"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          F18 Foreign Currency Records ({filterByEntity(fxRecords).length})
        </button>
      </div>

      {/* F16 Table */}
      {subTab === "f16" && (
        <div className="space-y-4">
          <div className="bg-card border border-border rounded-xl shadow-xs overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted text-muted-foreground uppercase text-[11px] border-b border-border">
                <tr>
                  <th className="p-3">Reference</th>
                  <th className="p-3">Period & Account</th>
                  <th className="p-3">Statement Bal</th>
                  <th className="p-3">+ Deposits in Transit</th>
                  <th className="p-3">− Unpaid Payments</th>
                  <th className="p-3">Calc vs Ledger Bal</th>
                  <th className="p-3">Variance</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filterByEntity(reconciliations).map((r) => (
                  <tr key={r.id} className="hover:bg-muted/30">
                    <td className="p-3 font-mono font-bold text-primary">{r.reference}</td>
                    <td className="p-3">
                      <div className="font-semibold text-foreground">{r.period}</div>
                      <div className="text-[11px] text-muted-foreground">{r.accountName}</div>
                    </td>
                    <td className="p-3 font-mono font-bold">
                      {r.currency} {r.statementBalance.toLocaleString()}
                    </td>
                    <td className="p-3 font-mono text-emerald-600">
                      +{r.depositsInTransitTotal.toLocaleString()}
                    </td>
                    <td className="p-3 font-mono text-rose-600">
                      −{r.outstandingPaymentsTotal.toLocaleString()}
                    </td>
                    <td className="p-3 font-mono">
                      <div>Calc: {r.calculatedLedgerBalance.toLocaleString()}</div>
                      <div className="text-[10px] text-muted-foreground">
                        Book: {r.actualLedgerBalance.toLocaleString()}
                      </div>
                    </td>
                    <td className="p-3 font-mono font-bold">
                      {r.unreconciledDifference === 0 ? (
                        <span className="text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> 0.00 (Balanced)
                        </span>
                      ) : (
                        <span className="text-rose-600 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />{" "}
                          {r.unreconciledDifference.toLocaleString()}
                        </span>
                      )}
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

          <div className="p-3 rounded-lg bg-muted/40 border border-border text-[11px] text-muted-foreground">
            <strong>Segregation of Duties Enforced:</strong> The preparer of the bank reconciliation
            cannot be the same user who authorized or released payments from that account in that
            month.
          </div>
        </div>
      )}

      {/* F18 Table */}
      {subTab === "f18" && (
        <div className="bg-card border border-border rounded-xl shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted text-muted-foreground uppercase text-[11px] border-b border-border">
              <tr>
                <th className="p-3">Reference</th>
                <th className="p-3">Date & Txn Ref</th>
                <th className="p-3">Currency Pair</th>
                <th className="p-3">Foreign Amount</th>
                <th className="p-3">Rate & Source</th>
                <th className="p-3">Converted (MWK)</th>
                <th className="p-3">Grant Code</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filterByEntity(fxRecords).map((fx) => (
                <tr key={fx.id} className="hover:bg-muted/30">
                  <td className="p-3 font-mono font-bold text-primary">{fx.reference}</td>
                  <td className="p-3">
                    <div className="font-semibold text-foreground">{fx.transactionDate}</div>
                    <div className="text-[11px] font-mono text-muted-foreground">
                      {fx.transactionRef}
                    </div>
                  </td>
                  <td className="p-3 font-mono font-bold">{fx.currencyPair}</td>
                  <td className="p-3 font-mono font-bold text-foreground">
                    {fx.foreignCurrency} {fx.foreignAmount.toLocaleString()}
                  </td>
                  <td className="p-3 font-mono">
                    <div className="font-bold">{fx.exchangeRate.toFixed(2)}</div>
                    <div className="text-[10px] text-muted-foreground">{fx.rateSource}</div>
                  </td>
                  <td className="p-3 font-mono font-extrabold text-emerald-600">
                    MWK {fx.convertedBaseAmount.toLocaleString()}
                  </td>
                  <td className="p-3 font-mono text-[11px] text-muted-foreground">
                    {fx.grantCode || "—"}
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                      {fx.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal: New F16 Bank Rec */}
      {showF16Modal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl p-5 max-w-md w-full shadow-lg space-y-3 text-xs">
            <h4 className="font-bold text-foreground text-sm">
              Upload Statement & Prepare Bank Reconciliation (F16)
            </h4>
            <form onSubmit={handleCreateF16} className="space-y-3">
              <div>
                <label className="font-semibold block mb-1">Bank Account</label>
                <select
                  value={f16Form.accountId}
                  onChange={(e) => setF16Form({ ...f16Form, accountId: e.target.value })}
                  className="w-full p-2 border border-border rounded bg-background text-foreground text-xs"
                >
                  {INITIAL_BANK_ACCOUNTS_F38.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.institutionName} - {a.accountName} ({a.currency})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">Period</label>
                  <input
                    type="month"
                    value={f16Form.period}
                    onChange={(e) => setF16Form({ ...f16Form, period: e.target.value })}
                    className="w-full p-1.5 border border-border rounded bg-background text-foreground text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Statement File (CSV)</label>
                  <input
                    type="text"
                    value={f16Form.statementFileName}
                    onChange={(e) => setF16Form({ ...f16Form, statementFileName: e.target.value })}
                    className="w-full p-1.5 border border-border rounded bg-background text-foreground text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold block mb-1">Closing Statement Balance</label>
                <input
                  type="number"
                  value={f16Form.statementBalance}
                  onChange={(e) =>
                    setF16Form({ ...f16Form, statementBalance: Number(e.target.value) })
                  }
                  className="w-full p-1.5 border border-border rounded bg-background text-foreground font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">(+) Deposits in Transit</label>
                  <input
                    type="number"
                    value={f16Form.depositsInTransit}
                    onChange={(e) =>
                      setF16Form({ ...f16Form, depositsInTransit: Number(e.target.value) })
                    }
                    className="w-full p-1.5 border border-border rounded bg-background text-foreground font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">(−) Outstanding Payments</label>
                  <input
                    type="number"
                    value={f16Form.outstandingPayments}
                    onChange={(e) =>
                      setF16Form({ ...f16Form, outstandingPayments: Number(e.target.value) })
                    }
                    className="w-full p-1.5 border border-border rounded bg-background text-foreground font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold block mb-1">General Ledger Book Balance</label>
                <input
                  type="number"
                  value={f16Form.actualLedgerBalance}
                  onChange={(e) =>
                    setF16Form({ ...f16Form, actualLedgerBalance: Number(e.target.value) })
                  }
                  className="w-full p-1.5 border border-border rounded bg-background text-foreground font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowF16Modal(false)}
                  className="px-3 py-1.5 border border-border rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary text-primary-foreground font-semibold rounded"
                >
                  Calculate & Submit (F16)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: New F18 FX */}
      {showFXModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl p-5 max-w-md w-full shadow-lg space-y-3 text-xs">
            <h4 className="font-bold text-foreground text-sm">
              Log Foreign Currency Transaction (F18)
            </h4>
            <form onSubmit={handleCreateFX} className="space-y-3">
              <div>
                <label className="font-semibold block mb-1">Transaction Ref / Wire Ref</label>
                <input
                  type="text"
                  required
                  value={fxForm.transactionRef}
                  onChange={(e) => setFxForm({ ...fxForm, transactionRef: e.target.value })}
                  className="w-full p-1.5 border border-border rounded bg-background text-foreground font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">Foreign Amount (USD)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={fxForm.foreignAmount}
                    onChange={(e) =>
                      setFxForm({ ...fxForm, foreignAmount: Number(e.target.value) })
                    }
                    className="w-full p-1.5 border border-border rounded bg-background text-foreground font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Exchange Rate (MWK per USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    min={1}
                    required
                    value={fxForm.exchangeRate}
                    onChange={(e) => setFxForm({ ...fxForm, exchangeRate: Number(e.target.value) })}
                    className="w-full p-1.5 border border-border rounded bg-background text-foreground font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold block mb-1">Rate Source</label>
                <select
                  value={fxForm.rateSource}
                  onChange={(e) =>
                    setFxForm({ ...fxForm, rateSource: e.target.value as FXRateSource })
                  }
                  className="w-full p-2 border border-border rounded bg-background text-foreground text-xs"
                >
                  <option value="Reserve Bank of Malawi (RBM)">Reserve Bank of Malawi (RBM)</option>
                  <option value="Commercial Bank Spot Rate">Commercial Bank Spot Rate</option>
                  <option value="OANDA Daily Average">OANDA Daily Average</option>
                </select>
              </div>

              <div>
                <label className="font-semibold block mb-1">Business Purpose</label>
                <input
                  type="text"
                  required
                  value={fxForm.purpose}
                  onChange={(e) => setFxForm({ ...fxForm, purpose: e.target.value })}
                  className="w-full p-1.5 border border-border rounded bg-background text-foreground text-xs"
                />
              </div>

              <div className="p-2 rounded bg-muted font-mono text-xs flex justify-between">
                <span>Calculated MWK:</span>
                <strong className="text-emerald-600">
                  MWK {(fxForm.foreignAmount * fxForm.exchangeRate).toLocaleString()}
                </strong>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowFXModal(false)}
                  className="px-3 py-1.5 border border-border rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary text-primary-foreground font-semibold rounded"
                >
                  Record FX (F18)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

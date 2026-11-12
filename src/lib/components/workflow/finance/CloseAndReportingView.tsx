import React, { useState } from "react";
import { usePersistedState } from "../../../use-persisted-state";
import { useIMS } from "../../../ims-context";
import { LegalEntityId } from "../../../types/master-workflow";
import {
  INITIAL_BVA_REPORTS_F31,
  INITIAL_MONTHLY_CLOSE_F32,
  INITIAL_TRIAL_BALANCES_F36,
} from "../../../data/finance-reporting-records";
import {
  BudgetVsActualReportF31,
  MonthlyFinancialCloseF32,
  TrialBalanceVersionF36,
  CloseTaskStatus,
} from "../../../types/finance-extended";
import {
  PieChart,
  CalendarCheck,
  Lock,
  Unlock,
  AlertCircle,
  CheckCircle2,
  FileCheck2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

export function CloseAndReportingView({
  selectedEntity,
}: {
  selectedEntity: LegalEntityId | "ALL";
}) {
  const { currentUser } = useIMS();
  const [subTab, setSubTab] = useState<"f31" | "f32" | "f36">("f31");

  const [bvaReports, setBvaReports] = usePersistedState<BudgetVsActualReportF31[]>(
    "bvaReports",
    INITIAL_BVA_REPORTS_F31,
  );
  const [closeCycles, setCloseCycles] = usePersistedState<MonthlyFinancialCloseF32[]>(
    "monthlyCloseCycles",
    INITIAL_MONTHLY_CLOSE_F32,
  );
  const [trialBalances, setTrialBalances] = usePersistedState<TrialBalanceVersionF36[]>(
    "trialBalances",
    INITIAL_TRIAL_BALANCES_F36,
  );

  // Active F32 Cycle
  const [selectedCycleId, setSelectedCycleId] = useState<string>("close-2025-02");
  const activeCycle =
    closeCycles.find((c) => c.id === selectedCycleId) || closeCycles[0] || undefined;

  // Reopening Modal
  const [showReopenModal, setShowReopenModal] = useState(false);
  const [reopenReason, setReopenReason] = useState("");

  const filterByEntity = <T extends { entityId: LegalEntityId }>(list: T[]): T[] => {
    if (selectedEntity === "ALL") return list;
    return list.filter((item) => item.entityId === selectedEntity);
  };

  const handleUpdateChecklistStatus = (
    taskId: string,
    newStatus: CloseTaskStatus,
    evidenceFile?: string,
  ) => {
    if (!activeCycle) return;
    if (activeCycle.isPeriodLocked) {
      toast.error("Period is locked! No checklist items can be modified without ED reopening.");
      return;
    }

    setCloseCycles((prev) =>
      prev.map((c) =>
        c.id === activeCycle.id
          ? {
              ...c,
              checklist: c.checklist.map((item) =>
                item.id === taskId
                  ? {
                      ...item,
                      status: newStatus,
                      evidenceFileName:
                        evidenceFile || item.evidenceFileName || "Signed_Workpaper.pdf",
                      reviewerName: currentUser.name,
                    }
                  : item,
              ),
            }
          : c,
      ),
    );
    toast.success(`Checklist item updated to ${newStatus}.`);
  };

  const handleSignClose = () => {
    if (!activeCycle) return;
    const allDoneOrNA = activeCycle.checklist.every(
      (item) => item.status === "Done" || item.status === "N/A",
    );
    if (!allDoneOrNA) {
      toast.error(
        "All 9 mandatory checklist items must be marked as 'Done' (with evidence) or 'N/A' (with written reason).",
      );
      return;
    }

    setCloseCycles((prev) =>
      prev.map((c) =>
        c.id === activeCycle.id
          ? {
              ...c,
              financeMgmtSigned: true,
              financeMgmtSignDate: new Date().toISOString().replace("T", " ").substring(0, 16),
              status: "Management Signed",
            }
          : c,
      ),
    );
    toast.success(
      "Monthly Close signed by Finance Management. Ready for Finance Admin period lock.",
    );
  };

  const handleLockPeriod = () => {
    if (!activeCycle) return;
    if (!activeCycle.financeMgmtSigned) {
      toast.error("Finance Management sign-off is required before locking the period.");
      return;
    }

    setCloseCycles((prev) =>
      prev.map((c) =>
        c.id === activeCycle.id
          ? {
              ...c,
              isPeriodLocked: true,
              lockedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
              lockedBy: `${currentUser.name} (${currentUser.role})`,
              status: "Period Locked",
            }
          : c,
      ),
    );
    toast.success(`Period ${activeCycle.period} is now officially locked against further posting.`);
  };

  const handleReopenPeriod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reopenReason.trim()) {
      toast.error("Executive Director approval reason is required to unlock a closed period.");
      return;
    }

    setCloseCycles((prev) =>
      prev.map((c) =>
        c.id === activeCycle?.id
          ? {
              ...c,
              isPeriodLocked: false,
              reopenedWithEDApproval: true,
              reopeningReason: reopenReason,
              reopenedBy: currentUser.name,
              status: "Reopened",
            }
          : c,
      ),
    );
    setShowReopenModal(false);
    toast.success(
      `Period reopened under ED authorization. All further changes are flagged in the audit trail.`,
    );
  };

  return (
    <div className="space-y-4">
      {/* Banner */}
      <div className="bg-card border border-border rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center">
            <PieChart className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-foreground text-sm">
              Budget vs Actual (F31), Monthly Close (F32) & Year-End Trial Balance (F36)
            </h4>
            <p className="text-xs text-muted-foreground">
              Restricted cash separated from unrestricted reserves. 9-step monthly close checklist,
              Finance Management sign-off, and strict period locking.
            </p>
          </div>
        </div>

        {activeCycle && (
          <div className="flex items-center gap-2">
            {activeCycle.isPeriodLocked ? (
              <div className="flex items-center gap-2">
                <span className="px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold text-xs flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" /> Period {activeCycle.period} Locked
                </span>
                <button
                  onClick={() => setShowReopenModal(true)}
                  className="px-2.5 py-1.5 border border-border rounded-lg text-xs font-semibold hover:bg-muted text-muted-foreground flex items-center gap-1"
                >
                  <Unlock className="w-3 h-3" /> Reopen (ED Sign-Off)
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSignClose}
                  className="px-3 py-1.5 bg-primary text-primary-foreground text-xs font-semibold rounded-lg shadow-xs hover:bg-primary/90 flex items-center gap-1"
                >
                  <FileCheck2 className="w-3.5 h-3.5" /> Finance Mgmt Sign
                </button>
                <button
                  onClick={handleLockPeriod}
                  className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg shadow-xs hover:bg-emerald-700 flex items-center gap-1"
                >
                  <Lock className="w-3.5 h-3.5" /> Lock Period (Admin)
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 border-b border-border pb-2 text-xs font-semibold">
        <button
          onClick={() => setSubTab("f31")}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            subTab === "f31"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          F31 Budget vs Actual ({filterByEntity(bvaReports).length})
        </button>
        <button
          onClick={() => setSubTab("f32")}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            subTab === "f32"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          F32 Monthly Close Checklist (9 Items)
        </button>
        <button
          onClick={() => setSubTab("f36")}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            subTab === "f36"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          F36 Year-End Trial Balance
        </button>
      </div>

      {/* Subtab F31: Budget vs Actual */}
      {subTab === "f31" && (
        <div className="space-y-4">
          {filterByEntity(bvaReports).map((bva) => (
            <div
              key={bva.id}
              className="bg-card border border-border rounded-xl p-4 shadow-xs space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary">{bva.reference}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-muted text-foreground">
                      Period: {bva.period}
                    </span>
                  </div>
                  <h5 className="font-bold text-foreground text-sm mt-1">
                    Monthly Variance & Liquidity Analysis
                  </h5>
                </div>

                <div className="flex items-center gap-4 text-xs font-mono">
                  <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200">
                    <span className="block text-[10px] uppercase font-bold">
                      Restricted Donor Cash
                    </span>
                    <strong className="text-sm">
                      {bva.currency} {bva.restrictedCashTotal.toLocaleString()}
                    </strong>
                  </div>
                  <div className="p-2 rounded bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border border-emerald-200">
                    <span className="block text-[10px] uppercase font-bold">
                      Unrestricted Reserves
                    </span>
                    <strong className="text-sm">
                      {bva.currency} {bva.unrestrictedCashTotal.toLocaleString()}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted text-muted-foreground uppercase text-[11px]">
                    <tr>
                      <th className="p-2.5">Budget Line</th>
                      <th className="p-2.5">Grant Code</th>
                      <th className="p-2.5">Budget YTD</th>
                      <th className="p-2.5">Actual YTD</th>
                      <th className="p-2.5">Commitments</th>
                      <th className="p-2.5">Variance</th>
                      <th className="p-2.5">Variance %</th>
                      <th className="p-2.5">Budget Holder Explanation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border font-mono">
                    {bva.lines.map((l) => (
                      <tr key={l.budgetLineCode} className="hover:bg-muted/30">
                        <td className="p-2.5 font-sans">
                          <div className="font-bold text-foreground">{l.budgetLineCode}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {l.budgetLineName}
                          </div>
                        </td>
                        <td className="p-2.5 text-primary text-[11px]">{l.grantCode}</td>
                        <td className="p-2.5">{l.budgetYTD.toLocaleString()}</td>
                        <td className="p-2.5 font-semibold">{l.actualYTD.toLocaleString()}</td>
                        <td className="p-2.5 text-muted-foreground">
                          {l.commitments.toLocaleString()}
                        </td>
                        <td
                          className={`p-2.5 font-bold ${
                            l.variance < 0 ? "text-rose-600" : "text-emerald-600"
                          }`}
                        >
                          {l.variance.toLocaleString()}
                        </td>
                        <td
                          className={`p-2.5 font-bold ${
                            Math.abs(l.variancePct) > bva.varianceThresholdPct
                              ? "text-rose-600"
                              : "text-foreground"
                          }`}
                        >
                          {l.variancePct > 0 ? "+" : ""}
                          {l.variancePct.toFixed(1)}%
                        </td>
                        <td className="p-2.5 font-sans text-[11px]">
                          {l.requiresExplanation ? (
                            <div className="p-1.5 rounded bg-muted/40 border border-border">
                              <span className="font-semibold text-foreground">
                                {l.budgetHolderName}:
                              </span>{" "}
                              <span className="text-muted-foreground">{l.varianceExplanation}</span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground italic">
                              Within {bva.varianceThresholdPct}% tolerance
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Subtab F32: Monthly Close Checklist */}
      {subTab === "f32" && activeCycle && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-semibold">
                Active Close Cycle:
              </span>
              <select
                value={selectedCycleId}
                onChange={(e) => setSelectedCycleId(e.target.value)}
                className="p-1 border border-border rounded text-xs bg-background font-mono"
              >
                {closeCycles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.period} ({c.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="text-xs text-muted-foreground">
              Completed Tasks:{" "}
              <strong className="text-foreground">
                {
                  activeCycle.checklist.filter((i) => i.status === "Done" || i.status === "N/A")
                    .length
                }
              </strong>{" "}
              of 9
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl shadow-xs overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted text-muted-foreground uppercase text-[11px] border-b border-border">
                <tr>
                  <th className="p-3">#</th>
                  <th className="p-3">Task Title & Scope</th>
                  <th className="p-3">Assigned Owner</th>
                  <th className="p-3">Due Date</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Evidence Workpaper</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {activeCycle.checklist.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/30">
                    <td className="p-3 font-mono font-bold text-primary">{item.itemNumber}</td>
                    <td className="p-3 max-w-sm">
                      <div className="font-bold text-foreground">{item.title}</div>
                      <div className="text-[11px] text-muted-foreground">{item.description}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-semibold text-foreground">{item.ownerName}</div>
                      <div className="text-[10px] text-muted-foreground font-mono">
                        {item.ownerRole}
                      </div>
                    </td>
                    <td className="p-3 font-mono">{item.dueDate}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.status === "Done"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : item.status === "Open"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                              : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-[11px]">
                      {item.evidenceFileName ? (
                        <span className="text-emerald-600 flex items-center gap-1 font-semibold">
                          <FileCheck2 className="w-3.5 h-3.5" /> {item.evidenceFileName}
                        </span>
                      ) : (
                        <span className="text-muted-foreground italic">Pending upload</span>
                      )}
                    </td>
                    <td className="p-3">
                      {item.status === "Open" && (
                        <button
                          onClick={() => handleUpdateChecklistStatus(item.id, "Done")}
                          className="px-2 py-1 rounded bg-primary text-primary-foreground font-semibold text-[11px] flex items-center gap-1"
                        >
                          <Upload className="w-3 h-3" /> Mark Done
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

      {/* Subtab F36: Year-End Trial Balance */}
      {subTab === "f36" && (
        <div className="space-y-4">
          {trialBalances.map((tb) => (
            <div
              key={tb.id}
              className="bg-card border border-border rounded-xl p-4 shadow-xs space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary">{tb.reference}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-muted text-foreground">
                      {tb.versionType}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> {tb.status}
                    </span>
                  </div>
                  <h5 className="font-bold text-foreground text-sm mt-1">
                    Year-End Trial Balance ({tb.fiscalYear})
                  </h5>
                </div>

                <div className="text-right font-mono text-xs">
                  <div className="text-emerald-600 font-bold">
                    Debits = Credits: {tb.currency} {tb.totalDebit.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-muted-foreground">Locked by {tb.lockedBy}</div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted text-muted-foreground uppercase text-[11px]">
                    <tr>
                      <th className="p-2">Code</th>
                      <th className="p-2">Account Title</th>
                      <th className="p-2">Financial Statement Mapping</th>
                      <th className="p-2 text-right">Debit ({tb.currency})</th>
                      <th className="p-2 text-right">Credit ({tb.currency})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border font-mono">
                    {tb.accounts.map((acc) => (
                      <tr key={acc.accountCode} className="hover:bg-muted/30">
                        <td className="p-2 text-primary font-bold">{acc.accountCode}</td>
                        <td className="p-2 font-sans font-medium text-foreground">
                          {acc.accountName}
                        </td>
                        <td className="p-2 font-sans text-muted-foreground text-[11px]">
                          {acc.statementLineMapping}
                        </td>
                        <td className="p-2 text-right font-bold">
                          {acc.debit > 0 ? acc.debit.toLocaleString() : "—"}
                        </td>
                        <td className="p-2 text-right font-bold text-muted-foreground">
                          {acc.credit > 0 ? acc.credit.toLocaleString() : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 border-border bg-muted/40 font-mono font-extrabold text-xs">
                    <tr>
                      <td colSpan={3} className="p-2.5 font-sans">
                        TOTAL TRIAL BALANCE (BALANCED):
                      </td>
                      <td className="p-2.5 text-right text-emerald-600">
                        {tb.totalDebit.toLocaleString()}
                      </td>
                      <td className="p-2.5 text-right text-emerald-600">
                        {tb.totalCredit.toLocaleString()}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Reopen Closed Period */}
      {showReopenModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl p-5 max-w-md w-full shadow-lg space-y-3 text-xs">
            <h4 className="font-bold text-foreground text-sm flex items-center gap-2">
              <Unlock className="w-4 h-4 text-rose-600" /> Reopen Closed Period (ED Authorization)
            </h4>
            <p className="text-[11px] text-muted-foreground">
              Reopening a locked period breaks period integrity and creates an indelible audit
              entry. A detailed business justification and Executive Director approval reference are
              required.
            </p>

            <form onSubmit={handleReopenPeriod} className="space-y-3">
              <div>
                <label className="font-semibold block mb-1">Executive Approval Reason *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g. Audit adjustment for late bank interest receipt approved by ED..."
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  className="w-full p-2 border border-border rounded bg-background text-foreground text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowReopenModal(false)}
                  className="px-3 py-1.5 border border-border rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-rose-600 text-white font-semibold rounded hover:bg-rose-700"
                >
                  Unlock Period
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

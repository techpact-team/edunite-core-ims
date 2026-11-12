import React, { useState } from "react";
import { usePersistedState } from "../../../use-persisted-state";
import { useIMS } from "../../../ims-context";
import { LegalEntityId } from "../../../types/master-workflow";
import {
  INITIAL_GRANT_RECON_F37,
  INITIAL_INTER_ORG_F48,
  INITIAL_CLOSEOUTS_F25,
} from "../../../data/grants-extended-records";
import {
  GrantFundReconciliationF37,
  InterOrgTransferF48,
  GrantCloseoutF25,
} from "../../../types/grants-extended";
import {
  Scale,
  ArrowLeftRight,
  Archive,
  CheckCircle2,
  AlertTriangle,
  Layers,
  FileText,
} from "lucide-react";
import { toast } from "sonner";

export function ReconciliationsAndCloseoutTab({
  selectedEntity,
}: {
  selectedEntity: LegalEntityId | "ALL";
}) {
  const { currentUser } = useIMS();
  const [subTab, setSubTab] = useState<"f37" | "f48" | "f25">("f37");
  const [grantRecons, setGrantRecons] = usePersistedState<GrantFundReconciliationF37[]>(
    "grantFundReconciliations",
    INITIAL_GRANT_RECON_F37,
  );
  const [transfers, setTransfers] = usePersistedState<InterOrgTransferF48[]>(
    "interOrgTransfers",
    INITIAL_INTER_ORG_F48,
  );
  const [closeouts, setCloseouts] = usePersistedState<GrantCloseoutF25[]>(
    "grantCloseouts",
    INITIAL_CLOSEOUTS_F25,
  );

  const filterByEntity = <T extends { entityId: LegalEntityId }>(list: T[]): T[] => {
    if (selectedEntity === "ALL") return list;
    return list.filter((item) => item.entityId === selectedEntity);
  };

  const handleConfirmTransfer = (id: string) => {
    setTransfers(
      transfers.map((t) =>
        t.id === id
          ? {
              ...t,
              counterpartyConfirmed: true,
              counterpartyConfirmationDate: new Date().toISOString().substring(0, 10),
              status: "Confirmed Matched",
            }
          : t,
      ),
    );
    toast.success("Inter-entity transfer confirmed and matched between E2S-US and E2S-MW.");
  };

  const handleApproveCloseout = (id: string) => {
    if (currentUser.role !== "executive_director" && currentUser.role !== "system_admin") {
      toast.error("Grant Closeout requires final Executive Director approval!");
      return;
    }
    setCloseouts(
      closeouts.map((c) =>
        c.id === id
          ? {
              ...c,
              status: "Closed Out & Archived",
            }
          : c,
      ),
    );
    toast.success("Grant successfully closed out, assets transferred, and audit archive locked.");
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex justify-between items-center border-b border-border pb-2">
        <div className="flex gap-2">
          <button
            onClick={() => setSubTab("f37")}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
              subTab === "f37"
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted"
            }`}
          >
            <Scale className="w-3.5 h-3.5" /> 3-Way Grant Fund Recon (F37)
          </button>
          <button
            onClick={() => setSubTab("f48")}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
              subTab === "f48"
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted"
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" /> Inter-Org Transfers (F48)
          </button>
          <button
            onClick={() => setSubTab("f25")}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
              subTab === "f25"
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted"
            }`}
          >
            <Archive className="w-3.5 h-3.5" /> Grant Closeout (F25)
          </button>
        </div>
      </div>

      {/* 1. THREE-WAY GRANT RECON F37 */}
      {subTab === "f37" && (
        <div className="space-y-3">
          <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl flex items-start gap-2.5">
            <Layers className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-purple-900 dark:text-purple-300">
                3-Way Monthly Grant Reconciliation (F37):
              </span>{" "}
              Reconciles per grant: (1) Restricted Fund Ledger (opening + recognized income -
              eligible spend = closing), (2) Dedicated Cash View (opening + receipts - payments =
              closing), and (3) Donor Report Total with a formal bridge for timing and FX
              differences.
            </div>
          </div>

          <div className="grid gap-3">
            {filterByEntity(grantRecons).map((gr) => (
              <div key={gr.id} className="p-4 bg-card border border-border rounded-xl space-y-3">
                <div className="flex justify-between items-center border-b border-border/60 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                      F37
                    </span>
                    <span className="font-semibold text-foreground">{gr.reference}</span>
                    <span className="font-mono text-muted-foreground">({gr.grantCode})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground font-mono">Period: {gr.period}</span>
                    <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 rounded font-semibold text-[11px]">
                      {gr.status}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* View 1: Restricted Fund */}
                  <div className="p-3 bg-muted/30 rounded border border-border/60 space-y-1.5">
                    <div className="font-bold text-foreground flex items-center justify-between border-b border-border pb-1">
                      <span>View 1: Restricted Fund</span>
                      <span className="text-primary font-mono">{gr.currency}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Opening Fund:</span>{" "}
                      <span>{gr.fundOpeningBalance.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Recognized Income:</span>{" "}
                      <span>+{gr.fundRecognizedIncome.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-destructive">
                      <span>Eligible Spend:</span>{" "}
                      <span>-{gr.fundEligibleSpend.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between font-bold text-foreground pt-1 border-t border-border">
                      <span>Closing Fund Balance:</span>
                      <span className="text-primary">{gr.fundClosingBalance.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* View 2: Cash View */}
                  <div className="p-3 bg-muted/30 rounded border border-border/60 space-y-1.5">
                    <div className="font-bold text-foreground flex items-center justify-between border-b border-border pb-1">
                      <span>View 2: Dedicated Cash</span>
                      <span className="text-primary font-mono">{gr.currency}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Opening Bank Cash:</span>{" "}
                      <span>{gr.cashOpeningBalance.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Tranches Received:</span>{" "}
                      <span>+{gr.cashReceipts.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-destructive">
                      <span>Cash Disbursed:</span> <span>-{gr.cashPayments.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between font-bold text-foreground pt-1 border-t border-border">
                      <span>Closing Cash Balance:</span>
                      <span className="text-emerald-700 dark:text-emerald-300">
                        {gr.cashClosingBalance.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* View 3: Donor Report & Bridge */}
                  <div className="p-3 bg-muted/30 rounded border border-border/60 space-y-1.5">
                    <div className="font-bold text-foreground flex items-center justify-between border-b border-border pb-1">
                      <span>View 3: Donor Report & Bridge</span>
                      <span className="text-primary font-mono">{gr.currency}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Reported to Donor:</span>{" "}
                      <span>{gr.donorReportedTotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Timing Differences:</span>{" "}
                      <span>+{gr.timingDifferences.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>FX Differences:</span>{" "}
                      <span>{gr.exchangeRateDifferences.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between font-bold text-foreground pt-1 border-t border-border">
                      <span>Reconciled Bridge Total:</span>
                      <span className="text-primary">{gr.bridgeTotal.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-border text-[11px] text-muted-foreground">
                  <span>
                    Reconciled by:{" "}
                    <span className="font-medium text-foreground">{gr.reconciledBy}</span>
                  </span>
                  <span>
                    Approved by:{" "}
                    <span className="font-medium text-foreground">{gr.reviewedBy}</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. INTER-ORGANIZATION TRANSFER F48 */}
      {subTab === "f48" && (
        <div className="space-y-3">
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl flex items-start gap-2.5">
            <ArrowLeftRight className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-blue-900 dark:text-blue-300">
                Inter-Entity Transfer Match (F48):
              </span>{" "}
              Cross-border transfers between legal entities (e.g. E2S-US sending USD to E2S-MW
              receiving MWK) record sent amount, received amount, intermediary fees, applied
              exchange rate, and variance cause with assigned owner.
            </div>
          </div>

          <div className="grid gap-3">
            {transfers.map((t) => (
              <div key={t.id} className="p-4 bg-card border border-border rounded-xl space-y-3">
                <div className="flex justify-between items-center border-b border-border/60 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                      F48
                    </span>
                    <span className="font-semibold text-foreground">{t.reference}</span>
                    <span className="text-muted-foreground">Transfer ID: {t.transferId}</span>
                  </div>
                  <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 rounded font-semibold text-[11px]">
                    {t.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 text-muted-foreground">
                  <div>
                    <span className="text-foreground font-medium block">Originating (Sender)</span>
                    {t.originatingEntity} · {t.sentCurrency} {t.sentAmount.toLocaleString()}
                    <div className="text-[10px] font-mono">{t.senderBankRef}</div>
                  </div>
                  <div>
                    <span className="text-foreground font-medium block">
                      Destination (Receiver)
                    </span>
                    {t.destinationEntity} · {t.receivedCurrency} {t.receivedAmount.toLocaleString()}
                    <div className="text-[10px] font-mono">{t.receiverBankRef}</div>
                  </div>
                  <div>
                    <span className="text-foreground font-medium block">
                      FX Rate & Intermediary Fee
                    </span>
                    1 USD = MWK {t.exchangeRateApplied.toLocaleString()}
                    <div className="text-[10px]">Wire Fee: ${t.bankTransferFee}</div>
                  </div>
                  <div>
                    <span className="text-foreground font-medium block">Variance & Cause</span>
                    MWK {t.varianceDifference.toLocaleString()}
                    <div className="text-[10px] text-amber-700 dark:text-amber-300">
                      {t.varianceCause}
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-border">
                  <span className="text-[11px] text-muted-foreground">
                    Assigned Owner:{" "}
                    <span className="text-foreground font-medium">{t.assignedOwner}</span> (Due:{" "}
                    {t.resolutionDueDate})
                  </span>
                  {!t.counterpartyConfirmed ? (
                    <button
                      onClick={() => handleConfirmTransfer(t.id)}
                      className="px-3 py-1 bg-primary text-primary-foreground rounded font-semibold"
                    >
                      Confirm Counterparty Match
                    </button>
                  ) : (
                    <span className="text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Counterparty Confirmed (
                      {t.counterpartyConfirmationDate})
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. GRANT CLOSEOUT F25 */}
      {subTab === "f25" && (
        <div className="space-y-3">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-start gap-2.5">
            <Archive className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-emerald-900 dark:text-emerald-300">
                Grant Closeout Governance (F25):
              </span>{" "}
              Formal closeout mandates: (1) final eligible expense reconciliation, (2) refund of
              unspent funds, (3) asset disposition execution, (4) all partner reports accepted, and
              (5) signed donor acceptance letter.
            </div>
          </div>

          <div className="grid gap-3">
            {filterByEntity(closeouts).map((c) => (
              <div key={c.id} className="p-4 bg-card border border-border rounded-xl space-y-3">
                <div className="flex justify-between items-center border-b border-border/60 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                      F25
                    </span>
                    <span className="font-semibold text-foreground">{c.reference}</span>
                    <span className="font-mono text-primary font-bold">({c.grantCode})</span>
                  </div>
                  <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 rounded font-semibold text-[11px]">
                    {c.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 p-2.5 bg-muted/20 rounded text-muted-foreground">
                  <div>
                    <span className="text-[11px] block">Award Budget</span>
                    <span className="font-mono font-bold text-foreground">
                      {c.currency} {c.awardBudget.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] block">Final Eligible Spend</span>
                    <span className="font-mono font-bold text-foreground">
                      {c.currency} {c.finalEligibleExpenses.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] block">Unspent Balance</span>
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                      {c.currency} {c.unspentBalance.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] block">Refund Disbursed to Donor</span>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                      {c.currency} {c.refundAmountDueToDonor.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="font-semibold text-foreground text-[11px]">
                    Asset Disposition Log:
                  </span>
                  {c.assetDispositionList.map((a, idx) => (
                    <div
                      key={idx}
                      className="p-2 bg-muted/30 rounded flex justify-between text-[11px]"
                    >
                      <span className="font-mono text-primary font-bold">
                        {a.assetTag} — {a.item}
                      </span>
                      <span className="text-muted-foreground">{a.disposalAction}</span>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-border text-[11px]">
                  <span className="text-muted-foreground">
                    Donor Acceptance:{" "}
                    <span className="font-semibold text-foreground">
                      {c.donorAcceptanceDate || "Confirmed"}
                    </span>{" "}
                    · Refund Ref: {c.refundProofReference}
                  </span>
                  {c.status !== "Closed Out & Archived" && (
                    <button
                      onClick={() => handleApproveCloseout(c.id)}
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-semibold"
                    >
                      ED Final Closeout Approval
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

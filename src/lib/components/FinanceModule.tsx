import React, { useState } from "react";
import { useIMS } from "../ims-context";
import {
  Landmark,
  CheckCircle2,
  Ban,
  Paperclip,
  CreditCard,
  Banknote,
  Building2,
  BookOpen,
  PieChart,
} from "lucide-react";
import { FinancialRequest } from "../ims-types";
import { FileUploader } from "./FileUploader";
import {
  PageHeader,
  SectionCard,
  SubTabs,
  SubTab,
  StatCard,
  StatusBadge,
  PrimaryButton,
  SecondaryButton,
  EmptyState,
  InfoCallout,
  RefChip,
  Field,
} from "./ui-primitives";
import { SpendingFlowView } from "./workflow/SpendingFlowView";
import { PettyCashView } from "./workflow/finance/PettyCashView";
import { BankAndReconciliationView } from "./workflow/finance/BankAndReconciliationView";
import { JournalsAndSchedulesView } from "./workflow/finance/JournalsAndSchedulesView";
import { CloseAndReportingView } from "./workflow/finance/CloseAndReportingView";
import type { LegalEntityId } from "../types/master-workflow";

type TopTab =
  "spending" | "petty-cash" | "bank-recon" | "journals-schedules" | "close-reporting" | "legacy";
type FinStageKey = "staff" | "admin" | "mgmt" | "ed" | "paid" | "rejected" | "all";

export function FinanceModule({
  selectedEntity = "ALL",
}: {
  selectedEntity?: LegalEntityId | "ALL";
}) {
  const {
    currentUser,
    state,
    advanceFinancialRequest,
    disbursePayment,
    attachFile,
    removeAttachment,
    attachmentsForCategory,
  } = useIMS();
  const [topTab, setTopTab] = useState<TopTab>("spending");
  const [filter, setFilter] = useState<FinStageKey>("all");
  const [disburseVoucherNo, setDisburseVoucherNo] = useState("PV-2025-081");
  const [disburseMethod, setDisburseMethod] = useState<string>("Bank Wire / EFT");
  const [disburseEvidence, setDisburseEvidence] = useState("EFT-REF-889104");

  const isStaffFinance = currentUser.role === "staff_finance";
  const isAdminFinance = currentUser.role === "admin_finance";
  const isMgmtFinance = currentUser.role === "management_finance";
  const isExec = currentUser.role === "executive_director";
  const isAuditor = currentUser.role === "auditor";

  const isFinance = isStaffFinance || isAdminFinance || isMgmtFinance || isExec || isAuditor;

  const filterFn = (r: FinancialRequest): boolean => {
    if (filter === "all") return true;
    if (filter === "paid") return r.status.includes("Paid");
    if (filter === "rejected") return r.status.includes("Rejected");
    if (filter === "staff") return r.status === "Submitted to Staff Finance";
    if (filter === "admin") return r.status === "Admin Finance Review";
    if (filter === "mgmt") return r.status === "Management Finance Review";
    if (filter === "ed") return r.status === "Awaiting Executive Director Approval";
    return true;
  };

  const requests = state.financialRequests.filter(filterFn);

  const pending = state.financialRequests.filter(
    (f: FinancialRequest) => !f.status.includes("Paid") && !f.status.includes("Rejected"),
  ).length;
  const paid = state.financialRequests.filter((f: FinancialRequest) =>
    f.status.includes("Paid"),
  ).length;
  const awaitingED = state.financialRequests.filter(
    (f: FinancialRequest) => f.status === "Awaiting Executive Director Approval",
  ).length;

  const tabs: SubTab[] = [
    { id: "all", label: "All Requests", badge: state.financialRequests.length || undefined },
    { id: "staff", label: "Staff Finance" },
    { id: "admin", label: "Admin Finance" },
    { id: "mgmt", label: "Management" },
    { id: "ed", label: "ED Final", badge: isExec ? awaitingED : undefined },
    { id: "paid", label: "Paid", badge: paid || undefined },
    { id: "rejected", label: "Rejected" },
  ];

  const inputCls =
    "w-full text-xs p-2 rounded border border-input bg-background focus:ring-1 focus:ring-ring focus:outline-none";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Finance & Approvals"
        description="F01–F48 financial records · segregation of duties: Requester → Staff Finance → Admin Finance → Management Finance → Executive Director → Payment release"
        icon={Landmark}
      />

      <div className="flex flex-wrap gap-1.5 border-b border-border pb-2 text-xs font-semibold">
        <button
          onClick={() => setTopTab("spending")}
          className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
            topTab === "spending"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <CreditCard className="w-4 h-4" /> Spending Flow (F01–F07)
        </button>
        <button
          onClick={() => setTopTab("petty-cash")}
          className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
            topTab === "petty-cash"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <Banknote className="w-4 h-4" /> Petty Cash (F14–F15)
        </button>
        <button
          onClick={() => setTopTab("bank-recon")}
          className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
            topTab === "bank-recon"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <Building2 className="w-4 h-4" /> Bank, Wallets & Recon (F16, F17, F38)
        </button>
        <button
          onClick={() => setTopTab("journals-schedules")}
          className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
            topTab === "journals-schedules"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <BookOpen className="w-4 h-4" /> FX, Journals & Schedules (F18, F19, F39)
        </button>
        <button
          onClick={() => setTopTab("close-reporting")}
          className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
            topTab === "close-reporting"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <PieChart className="w-4 h-4" /> Close & BvA (F31, F32, F36)
        </button>
        <button
          onClick={() => setTopTab("legacy")}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            topTab === "legacy"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          Legacy Queue
        </button>
      </div>

      {topTab === "spending" && <SpendingFlowView selectedEntity={selectedEntity} />}
      {topTab === "petty-cash" && <PettyCashView selectedEntity={selectedEntity} />}
      {topTab === "bank-recon" && <BankAndReconciliationView selectedEntity={selectedEntity} />}
      {topTab === "journals-schedules" && (
        <JournalsAndSchedulesView selectedEntity={selectedEntity} />
      )}
      {topTab === "close-reporting" && <CloseAndReportingView selectedEntity={selectedEntity} />}
      {topTab === "legacy" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StatCard
              label="Pending Approvals"
              value={pending}
              hint="In workflow"
              icon={Landmark}
              tone="pending"
            />
            <StatCard
              label="Awaiting ED"
              value={awaitingED}
              hint="Final sign-off"
              icon={CheckCircle2}
              tone="review"
            />
            <StatCard
              label="Paid & Reconciled"
              value={paid}
              hint="Completed"
              icon={CheckCircle2}
              tone="positive"
            />
          </div>

          {isFinance && (
            <SubTabs tabs={tabs} active={filter} onChange={(t) => setFilter(t as FinStageKey)} />
          )}

          <div className="space-y-4">
            {requests.length === 0 ? (
              <EmptyState message="No financial requests in this view." />
            ) : (
              requests.map((req: FinancialRequest) => {
                const isOwnRequest = req.requesterId === currentUser.employeeId;
                const canStaffCheck =
                  isStaffFinance && req.status === "Submitted to Staff Finance" && !isOwnRequest;
                const canAdminReview =
                  isAdminFinance && req.status === "Admin Finance Review" && !isOwnRequest;
                const canMgmtReview =
                  isMgmtFinance && req.status === "Management Finance Review" && !isOwnRequest;
                const canEDApprove =
                  isExec && req.status === "Awaiting Executive Director Approval" && !isOwnRequest;
                const canDisburse =
                  isStaffFinance && req.status === "Approved by Executive Director";

                return (
                  <div
                    key={req.id}
                    className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded font-mono font-bold bg-primary/10 text-primary">
                          {req.formCode}
                        </span>
                        <RefChip>{req.reference}</RefChip>
                        <span className="font-semibold text-foreground">{req.formName}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-extrabold text-foreground">
                          {req.currency} {req.amount.toLocaleString()}
                        </span>
                        <StatusBadge status={req.status} />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <span className="text-muted-foreground block">Requester</span>
                        <span className="font-semibold text-foreground">
                          {req.requesterName} ({req.requesterId})
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block">Payee</span>
                        <span className="font-semibold text-foreground">{req.payee}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block">Budget Line</span>
                        <span className="font-mono text-foreground font-semibold">
                          {req.budgetLine}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 bg-muted/30 rounded-lg text-muted-foreground">
                      <span className="font-semibold text-foreground">Purpose:</span> {req.purpose}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
                      <div className="flex items-center gap-2 flex-wrap">
                        {canStaffCheck && (
                          <PrimaryButton
                            onClick={() =>
                              advanceFinancialRequest(
                                req.id,
                                "Staff Recommended",
                                "Voucher verified against support documents.",
                              )
                            }
                          >
                            Staff Verify → Admin Finance
                          </PrimaryButton>
                        )}
                        {canAdminReview && (
                          <PrimaryButton
                            onClick={() =>
                              advanceFinancialRequest(
                                req.id,
                                "Admin Recommended",
                                "Budget available, quotes verified.",
                              )
                            }
                          >
                            Admin Endorse → Management
                          </PrimaryButton>
                        )}
                        {canMgmtReview && (
                          <PrimaryButton
                            onClick={() =>
                              advanceFinancialRequest(
                                req.id,
                                "Management Recommended",
                                "Recommendation to ED submitted.",
                              )
                            }
                          >
                            Management Recommend → ED
                          </PrimaryButton>
                        )}
                        {canEDApprove && (
                          <PrimaryButton
                            onClick={() =>
                              advanceFinancialRequest(
                                req.id,
                                "ED Approved",
                                "Approved under authority matrix.",
                              )
                            }
                            className="bg-emerald-600 hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Executive Director Final
                            Approval
                          </PrimaryButton>
                        )}
                        {canDisburse && (
                          <div className="flex items-center gap-2 flex-wrap bg-emerald-50 dark:bg-emerald-950/30 p-2 rounded-lg border border-emerald-500/30">
                            <span className="font-bold text-emerald-800 dark:text-emerald-300">
                              Disbursement:
                            </span>
                            <input
                              type="text"
                              value={disburseVoucherNo}
                              onChange={(e) => setDisburseVoucherNo(e.target.value)}
                              placeholder="Voucher No"
                              className="p-1 border border-border rounded bg-background w-28 text-[11px]"
                            />
                            <select
                              value={disburseMethod}
                              onChange={(e) => setDisburseMethod(e.target.value)}
                              className="p-1 border border-border rounded bg-background text-[11px]"
                            >
                              <option value="Bank Wire / EFT">Bank Wire / EFT</option>
                              <option value="Cheque">Cheque</option>
                              <option value="Mobile Money">Mobile Money</option>
                              <option value="Petty Cash">Petty Cash</option>
                            </select>
                            <input
                              type="text"
                              value={disburseEvidence}
                              onChange={(e) => setDisburseEvidence(e.target.value)}
                              placeholder="Bank / Mpesa Ref"
                              className="p-1 border border-border rounded bg-background w-32 text-[11px]"
                            />
                            <PrimaryButton
                              onClick={() =>
                                disbursePayment(
                                  req.id,
                                  disburseMethod as
                                    "Bank Wire / EFT" | "Cheque" | "Mobile Money" | "Petty Cash",
                                  disburseVoucherNo,
                                  disburseEvidence,
                                )
                              }
                            >
                              Release Payment
                            </PrimaryButton>
                          </div>
                        )}

                        {(canStaffCheck || canAdminReview || canMgmtReview || canEDApprove) && (
                          <SecondaryButton
                            onClick={() => advanceFinancialRequest(req.id, "Rejected", "Declined.")}
                            className="text-destructive hover:bg-destructive/10"
                          >
                            <Ban className="w-3.5 h-3.5" /> Reject
                          </SecondaryButton>
                        )}

                        {isOwnRequest && (
                          <span className="text-[11px] text-amber-700 font-semibold bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 px-2 py-0.5 rounded">
                            Segregation of duties: you cannot approve your own voucher.
                          </span>
                        )}

                        {!canStaffCheck &&
                          !canAdminReview &&
                          !canMgmtReview &&
                          !canEDApprove &&
                          !canDisburse &&
                          !isOwnRequest && (
                            <span className="text-[11px] text-muted-foreground italic">
                              Stage: {req.status} (awaiting assigned approver).
                            </span>
                          )}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        History: {req.approvalHistory.length} steps
                      </div>
                    </div>

                    <div className="pt-1">
                      <FileUploader
                        category={`fin-req:${req.id}`}
                        attachments={attachmentsForCategory(`fin-req:${req.id}`)}
                        onUploaded={attachFile}
                        onRemoved={removeAttachment}
                        label="Voucher / invoice / receipt / payment evidence"
                        compact
                      />
                    </div>

                    <div className="p-2.5 bg-muted/40 rounded-lg space-y-1 text-[11px]">
                      <span className="font-bold text-foreground flex items-center gap-1.5">
                        <Paperclip className="w-3 h-3" /> Transaction Audit Trail
                      </span>
                      {req.approvalHistory.map((step, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-muted-foreground">
                          <span className="font-mono text-primary font-semibold">{step.date}</span>
                          <span>•</span>
                          <span className="font-semibold text-foreground">
                            {step.actorName} ({step.role}):
                          </span>
                          <span>{step.comments}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <InfoCallout tone="info" icon={Landmark}>
            Final approval is linked to the exact transaction reference, payee, amount, currency and
            purpose. Any material change after approval requires re-review and re-approval. Finance
            may not process unauthorised transactions or approve their own prepared vouchers.
          </InfoCallout>
        </div>
      )}
    </div>
  );
}

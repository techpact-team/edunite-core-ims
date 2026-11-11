import React, { useState } from "react";
import { useIMS } from "../ims-context";
import { Landmark, ArrowRight, ShieldCheck, CheckCircle2, Clock, Ban, Receipt, FileText, Paperclip } from "lucide-react";
import { FinancialRequest, FileAttachment } from "../ims-types";
import { FileUploader } from "./FileUploader";
import { humanFileSize } from "../file-utils";

export function FinanceModule() {
  const { currentUser, state, advanceFinancialRequest, disbursePayment, submitFinancialRequest, attachFile, removeAttachment, attachmentsForCategory, downloadAttachment } = useIMS();
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [disburseVoucherNo, setDisburseVoucherNo] = useState("PV-2025-081");
  const [disburseMethod, setDisburseMethod] = useState<any>("Bank Wire / EFT");
  const [disburseEvidence, setDisburseEvidence] = useState("EFT-REF-889104");

  const isStaffFinance = currentUser.role === "staff_finance";
  const isAdminFinance = currentUser.role === "admin_finance";
  const isMgmtFinance = currentUser.role === "management_finance";
  const isExec = currentUser.role === "executive_director";
  const isAuditor = currentUser.role === "auditor";

  const requests = state.financialRequests.filter((r: FinancialRequest) => {
    if (filterStatus === "ALL") return true;
    if (filterStatus === "PENDING") return !r.status.includes("Paid") && !r.status.includes("Rejected");
    if (filterStatus === "PAID") return r.status.includes("Paid");
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="bg-card p-5 rounded-xl border border-border shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Landmark className="w-5 h-5 text-primary" />
            Financial Management & Multi-Stage Approval Engine (F01–F48)
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Strict segregation of duties: Requester ➔ Staff Finance ➔ Admin Finance ➔ Management Finance ➔ Executive Director ➔ Payment Release.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-muted-foreground">Filter:</span>
          {(["ALL", "PENDING", "PAID"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilterStatus(f)}
              className={`px-3 py-1 rounded font-semibold ${
                filterStatus === f ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {requests.map((req: FinancialRequest) => {
          const isOwnRequest = req.requesterId === currentUser.employeeId;
          const canStaffCheck = isStaffFinance && req.status === "Submitted to Staff Finance" && !isOwnRequest;
          const canAdminReview = isAdminFinance && req.status === "Admin Finance Review" && !isOwnRequest;
          const canMgmtReview = isMgmtFinance && req.status === "Management Finance Review" && !isOwnRequest;
          const canEDApprove = isExec && req.status === "Awaiting Executive Director Approval" && !isOwnRequest;
          const canDisburse = isStaffFinance && req.status === "Approved by Executive Director";

          return (
            <div key={req.id} className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded font-mono font-bold bg-primary/10 text-primary">
                    {req.formCode}
                  </span>
                  <span className="font-mono font-bold text-foreground">{req.reference}</span>
                  <span className="text-muted-foreground">•</span>
                  <span className="font-semibold text-foreground">{req.formName}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-extrabold text-foreground">
                    {req.currency} {req.amount.toLocaleString()}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-amber-100 text-amber-800">
                    {req.status}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-muted-foreground block">Requester:</span>
                  <span className="font-semibold text-foreground">{req.requesterName} ({req.requesterId})</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Payee & Method:</span>
                  <span className="font-semibold text-foreground">{req.payee}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Budget Code Allocation:</span>
                  <span className="font-mono text-foreground font-semibold">{req.budgetLine}</span>
                </div>
              </div>

              <div className="p-3 bg-muted/20 rounded-lg text-muted-foreground">
                <span className="font-semibold text-foreground">Purpose:</span> {req.purpose}
              </div>

              {/* Action Buttons with Strict RBAC & Segregation of Duties */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
                <div className="flex items-center gap-2 flex-wrap">
                  {canStaffCheck && (
                    <button
                      onClick={() => advanceFinancialRequest(req.id, "Staff Recommended", "Voucher verified against support documents and Tax PIN.")}
                      className="px-3 py-1.5 rounded bg-blue-600 text-white font-semibold hover:bg-blue-700"
                    >
                      Staff Finance Verify ➔ Route to Admin Finance
                    </button>
                  )}
                  {canAdminReview && (
                    <button
                      onClick={() => advanceFinancialRequest(req.id, "Admin Recommended", "Budget available and procurement quotes verified.")}
                      className="px-3 py-1.5 rounded bg-purple-600 text-white font-semibold hover:bg-purple-700"
                    >
                      Admin Finance Endorse ➔ Route to ED
                    </button>
                  )}
                  {canEDApprove && (
                    <button
                      onClick={() => advanceFinancialRequest(req.id, "ED Approved", "Approved for disbursement under organizational authority matrix.")}
                      className="px-3 py-1.5 rounded bg-emerald-600 text-white font-semibold hover:bg-emerald-700 flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Executive Director Final Approval
                    </button>
                  )}
                  {canDisburse && (
                    <div className="flex items-center gap-2 flex-wrap bg-emerald-50 dark:bg-emerald-950/30 p-2 rounded border border-emerald-500/30">
                      <span className="font-bold text-emerald-800 dark:text-emerald-300">Staff Finance Disbursement:</span>
                      <input
                        type="text"
                        value={disburseVoucherNo}
                        onChange={(e) => setDisburseVoucherNo(e.target.value)}
                        placeholder="Voucher No"
                        className="p-1 border border-border rounded bg-background w-28 text-[11px]"
                      />
                      <input
                        type="text"
                        value={disburseEvidence}
                        onChange={(e) => setDisburseEvidence(e.target.value)}
                        placeholder="Bank / Mpesa Ref"
                        className="p-1 border border-border rounded bg-background w-32 text-[11px]"
                      />
                      <button
                        onClick={() => disbursePayment(req.id, disburseMethod, disburseVoucherNo, disburseEvidence)}
                        className="px-3 py-1 rounded bg-primary text-primary-foreground font-semibold hover:bg-primary/90"
                      >
                        Release Payment & Reconcile
                      </button>
                    </div>
                  )}

                  {isOwnRequest && (
                    <span className="text-[11px] text-amber-700 font-semibold bg-amber-100 px-2 py-0.5 rounded">
                      Segregation of Duties Enforced: You are the requester and cannot approve your own voucher.
                    </span>
                  )}

                  {!canStaffCheck && !canAdminReview && !canEDApprove && !canDisburse && !isOwnRequest && (
                    <span className="text-[11px] text-muted-foreground italic">
                      Current stage: {req.status} (Awaiting assigned approver).
                    </span>
                  )}
                </div>

                <div className="text-[11px] text-muted-foreground">
                  History steps: {req.approvalHistory.length} recorded
                </div>
              </div>

              {/* Supporting documents (real uploads, persisted) */}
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

              {/* Approval History Accordion / List */}
              <div className="p-2.5 bg-muted/40 rounded-lg space-y-1 text-[11px]">
                <span className="font-bold text-foreground">Traceable Transaction Audit Trail:</span>
                {req.approvalHistory.map((step, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-muted-foreground">
                    <span className="font-mono text-primary font-semibold">{step.date}</span>
                    <span>•</span>
                    <span className="font-semibold text-foreground">{step.actorName} ({step.role}):</span>
                    <span>{step.comments}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

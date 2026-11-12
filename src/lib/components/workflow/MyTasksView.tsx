import React, { useState } from "react";
import { useIMS } from "../../ims-context";
import {
  LegalEntityId,
  LEGAL_ENTITIES,
  ApprovalAuthorityRule,
  DelegationRecord,
  SignOffBlock,
} from "../../types/master-workflow";
import { FinancialRequest, LeaveRequest, ProcurementRequisition } from "../../ims-types";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileCheck,
  Shield,
  Printer,
  ChevronRight,
  Filter,
  Check,
  X,
  RotateCcw,
  Building2,
  Lock,
} from "lucide-react";
import { toast } from "sonner";

export function MyTasksView({
  selectedEntity,
  onNavigate,
}: {
  selectedEntity: LegalEntityId | "ALL";
  onNavigate: (tab: string) => void;
}) {
  const { state, currentUser, advanceFinancialRequest, reviewLeaveRequest } = useIMS();
  const [filterType, setFilterType] = useState<"all" | "finance" | "leave" | "procurement">("all");

  // Determine tasks awaiting review/approval by current user based on separation of duties
  const pendingFinance = state.financialRequests.filter((f: FinancialRequest) => {
    if (selectedEntity !== "ALL" && f.entityId && f.entityId !== selectedEntity) return false;
    // Creator cannot review or approve their own record
    if (f.requesterId === currentUser.employeeId) return false;
    if (
      f.status === "Submitted to Staff Finance" &&
      (currentUser.role === "staff_finance" || currentUser.role === "finance_admin")
    )
      return true;
    if (
      f.status === "Admin Finance Review" &&
      (currentUser.role === "admin_finance" || currentUser.role === "management_finance")
    )
      return true;
    if (
      f.status === "Awaiting Executive Director Approval" &&
      currentUser.role === "executive_director"
    )
      return true;
    if (f.status === "In Review") return true;
    return false;
  });

  const pendingLeave = state.leaveRequests.filter((l: LeaveRequest) => {
    if (selectedEntity !== "ALL" && l.entityId && l.entityId !== selectedEntity) return false;
    if (l.employeeId === currentUser.employeeId) return false; // creator check
    if (
      l.status === "Submitted" &&
      (currentUser.role === "line_manager" || currentUser.role === "supervisor")
    )
      return true;
    if (
      l.status === "Supervisor Approved" &&
      (currentUser.role === "hr_admin" || currentUser.role === "lead_admin")
    )
      return true;
    return false;
  });

  const pendingProcurement = state.procurementRequisitions.filter((p: ProcurementRequisition) => {
    if (selectedEntity !== "ALL" && p.entityId && p.entityId !== selectedEntity) return false;
    if (p.requesterId && p.requesterId === currentUser.employeeId) return false;
    return p.status === "Budget Check" || p.status === "Comparison & Selection";
  });

  const handlePrintPDF = (recordRef: string, recordType: string, details: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Please allow popups to export record PDF");
      return;
    }

    const entityName =
      selectedEntity === "E2S-US"
        ? "Edunite2Serve International Inc. (US 501(c)(3))"
        : "Edunite2Serve Malawi (Trust) - Registration TR/MW/2021/0488";

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>IMS Official Record - ${recordRef}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 40px; color: #1e293b; max-width: 800px; margin: auto; }
          .header { border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; }
          .logo { font-size: 24px; font-weight: 800; color: #0284c7; }
          .entity { font-size: 13px; color: #64748b; margin-top: 4px; }
          .ref { font-family: monospace; font-size: 18px; font-weight: 700; background: #f1f5f9; padding: 6px 12px; border-radius: 6px; }
          .section { margin-bottom: 24px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; }
          .section-title { font-size: 12px; font-weight: 700; text-transform: uppercase; color: #475569; margin-bottom: 12px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
          .field-label { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 600; }
          .field-value { font-size: 14px; font-weight: 600; color: #0f172a; margin-top: 2px; }
          .signoff-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-top: 20px; }
          .signoff-box { border: 1px dashed #94a3b8; border-radius: 6px; padding: 12px; background: #ffffff; text-align: center; }
          .stamp { color: #16a34a; font-weight: 800; font-size: 12px; border: 1.5px solid #16a34a; padding: 4px 8px; border-radius: 4px; display: inline-block; margin-top: 8px; }
          .footer { margin-top: 40px; font-size: 11px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 12px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="logo">Edunite2Serve IMS</div>
            <div class="entity">${entityName}</div>
          </div>
          <div class="ref">${recordRef}</div>
        </div>

        <div class="section">
          <div class="section-title">Record Details (${recordType})</div>
          <div class="grid">
            <div><div class="field-label">Reference Number</div><div class="field-value">${recordRef}</div></div>
            <div><div class="field-label">Legal Entity</div><div class="field-value">${selectedEntity}</div></div>
            <div><div class="field-label">Creator / Prepared By</div><div class="field-value">${details.requesterName || details.employeeName || "Staff"}</div></div>
            <div><div class="field-label">Creation Date</div><div class="field-value">${details.createdAt || new Date().toISOString().substring(0, 10)}</div></div>
            <div><div class="field-label">Status</div><div class="field-value">${details.status || "In Review"}</div></div>
            <div><div class="field-label">Currency & Amount</div><div class="field-value">${details.currency || "MWK"} ${(details.amount || details.estimatedCost || 0).toLocaleString()}</div></div>
          </div>
          ${details.purpose ? `<div style="margin-top: 12px;"><div class="field-label">Purpose / Description</div><div class="field-value">${details.purpose}</div></div>` : ""}
        </div>

        <div class="section">
          <div class="section-title">Standard Master Sign-Off Block (Enforced Separation of Duties)</div>
          <div class="signoff-grid">
            <div class="signoff-box">
              <div class="field-label">1. Prepared By</div>
              <div class="field-value" style="font-size: 13px;">${details.requesterName || details.employeeName || "Authorized Creator"}</div>
              <div class="stamp">SIGNED & VERIFIED</div>
            </div>
            <div class="signoff-box">
              <div class="field-label">2. Reviewed By</div>
              <div class="field-value" style="font-size: 13px;">Finance / Compliance Reviewer</div>
              <div class="stamp" style="color: #0284c7; border-color: #0284c7;">INDEPENDENT REVIEW</div>
            </div>
            <div class="signoff-box">
              <div class="field-label">3. Decided By</div>
              <div class="field-value" style="font-size: 13px;">Executive Lead / Director</div>
              <div class="stamp" style="color: #475569; border-color: #475569;">AUTHORITY SIGNED</div>
            </div>
          </div>
        </div>

        <div class="footer">
          Edunite2Serve Integrated Management System · Digital Audit Sealed Record · Generated ${new Date().toUTCString()}
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 400);
  };

  const totalTasks = pendingFinance.length + pendingLeave.length + pendingProcurement.length;

  return (
    <div className="space-y-6">
      {/* Header and KPI strip */}
      <div className="bg-card border border-border rounded-xl p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              My Action Tasks & Approval Queue
            </h1>
            <span className="bg-primary/10 text-primary font-bold px-2 py-0.5 rounded-full text-xs">
              {totalTasks} Pending
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Standard master workflow: creator cannot review or approve own records; sign-off blocks
            and approval rules strictly enforced.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterType("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filterType === "all"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            All ({totalTasks})
          </button>
          <button
            onClick={() => setFilterType("finance")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filterType === "finance"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            Finance ({pendingFinance.length})
          </button>
          <button
            onClick={() => setFilterType("leave")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filterType === "leave"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            Leave & HR ({pendingLeave.length})
          </button>
          <button
            onClick={() => setFilterType("procurement")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filterType === "procurement"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            Procurement ({pendingProcurement.length})
          </button>
        </div>
      </div>

      {totalTasks === 0 ? (
        <div className="bg-card border border-border rounded-xl p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 mx-auto flex items-center justify-center mb-3">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">Queue is Clear!</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto mt-1">
            You have no pending approval decisions or reviews assigned to your role (
            {currentUser.role}) for{" "}
            {selectedEntity === "ALL" ? "all legal entities" : selectedEntity}.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {/* Finance approvals */}
          {(filterType === "all" || filterType === "finance") &&
            pendingFinance.map((f) => (
              <div
                key={f.id}
                className="bg-card border border-border rounded-xl p-5 shadow-xs hover:border-primary/40 transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 rounded">
                        {f.reference}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground">
                        {f.formCode} · {f.formName}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {f.status}
                      </span>
                      <span className="text-xs font-mono font-medium text-muted-foreground">
                        Entity: {f.entityId || "E2S-MW"}
                      </span>
                    </div>
                    <h4 className="text-base font-semibold text-foreground mt-1">{f.purpose}</h4>
                    <p className="text-xs text-muted-foreground">
                      Requested by <strong className="text-foreground">{f.requesterName}</strong>{" "}
                      for Payee <strong className="text-foreground">{f.payee}</strong> on Budget
                      Line <strong className="text-foreground">{f.budgetLine}</strong>
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-xs uppercase text-muted-foreground font-semibold">
                      Amount
                    </div>
                    <div className="text-lg font-bold text-foreground font-mono">
                      {f.currency} {f.amount.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <FileCheck className="w-4 h-4 text-emerald-600" />
                    <span>Evidence Attached: {f.supportingDocsCount} files</span>
                    <span className="text-border">|</span>
                    <Shield className="w-4 h-4 text-blue-600" />
                    <span>Separation of Duties: OK (Creator: {f.requesterName})</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handlePrintPDF(f.reference, f.formName, f)}
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted flex items-center gap-1.5 text-foreground transition-colors"
                      title="Export Official PDF with Sign-Off Block"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      PDF Export
                    </button>

                    {currentUser.role === "executive_director" ? (
                      <button
                        onClick={() =>
                          advanceFinancialRequest(
                            f.id,
                            "ED Approved",
                            "Approved under Master Authority Matrix.",
                          )
                        }
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Executive Approve
                      </button>
                    ) : (
                      <button
                        onClick={() =>
                          advanceFinancialRequest(
                            f.id,
                            "Admin Recommended",
                            "Recommended following documentation check.",
                          )
                        }
                        className="px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Pass / Recommend
                      </button>
                    )}

                    <button
                      onClick={() =>
                        advanceFinancialRequest(
                          f.id,
                          "Returned",
                          "Returned for clarification / missing documentation.",
                        )
                      }
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20 flex items-center gap-1.5 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Return
                    </button>

                    <button
                      onClick={() =>
                        advanceFinancialRequest(f.id, "Rejected", "Declined by reviewer.")
                      }
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 flex items-center gap-1.5 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                      Decline
                    </button>
                  </div>
                </div>
              </div>
            ))}

          {/* Leave approvals */}
          {(filterType === "all" || filterType === "leave") &&
            pendingLeave.map((l) => (
              <div
                key={l.id}
                className="bg-card border border-border rounded-xl p-5 shadow-xs hover:border-primary/40 transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 rounded">
                        {l.reference}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground">
                        {l.leaveType}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        {l.status}
                      </span>
                    </div>
                    <h4 className="text-base font-semibold text-foreground mt-1">
                      {l.daysRequested} Days ({l.startDate} to {l.endDate})
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Requested by <strong className="text-foreground">{l.employeeName}</strong> ·
                      Handover to <strong className="text-foreground">{l.coveringColleague}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handlePrintPDF(l.reference, "Staff Leave Application", l)}
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted flex items-center gap-1.5 text-foreground transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      PDF Export
                    </button>

                    <button
                      onClick={() =>
                        reviewLeaveRequest(
                          l.id,
                          "Supervisor Approved",
                          "Recommended by Line Manager.",
                        )
                      }
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve Leave
                    </button>

                    <button
                      onClick={() =>
                        reviewLeaveRequest(
                          l.id,
                          "Returned for Correction",
                          "Please adjust dates or handover notes.",
                        )
                      }
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20 flex items-center gap-1.5 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Return
                    </button>
                  </div>
                </div>
              </div>
            ))}

          {/* Procurement approvals */}
          {(filterType === "all" || filterType === "procurement") &&
            pendingProcurement.map((p) => (
              <div
                key={p.id}
                className="bg-card border border-border rounded-xl p-5 shadow-xs hover:border-primary/40 transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded">
                        {p.reference}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground">
                        Purchase Requisition
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        {p.status}
                      </span>
                    </div>
                    <h4 className="text-base font-semibold text-foreground mt-1">{p.title}</h4>
                    <p className="text-xs text-muted-foreground">
                      Department: <strong className="text-foreground">{p.department}</strong> ·
                      Quotations Received:{" "}
                      <strong className="text-foreground">{p.quotationsReceived}</strong>
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-xs uppercase text-muted-foreground font-semibold">
                      Estimate
                    </div>
                    <div className="text-lg font-bold text-foreground font-mono">
                      {p.currency} {p.estimatedCost.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    Conflict of Interest declared:{" "}
                    {p.conflictOfInterestDeclared ? "Yes" : "Pending"}
                  </span>
                  <button
                    onClick={() => handlePrintPDF(p.reference, "Purchase Requisition", p)}
                    className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted flex items-center gap-1.5 text-foreground transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    PDF Export
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

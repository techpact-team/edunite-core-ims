import React, { useState } from "react";
import { usePersistedState } from "../../../use-persisted-state";
import { useIMS } from "../../../ims-context";
import { LegalEntityId } from "../../../types/master-workflow";
import {
  INITIAL_DISBURSEMENTS_F22,
  INITIAL_PARTNER_REPORTS_F23,
} from "../../../data/grants-extended-records";
import { GrantDisbursementF22, PartnerReportF23 } from "../../../types/grants-extended";
import {
  Send,
  FileText,
  CheckCircle2,
  AlertOctagon,
  Plus,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

export function DisbursementsAndPartnerPortalTab({
  selectedEntity,
}: {
  selectedEntity: LegalEntityId | "ALL";
}) {
  const { currentUser } = useIMS();
  const [subTab, setSubTab] = useState<"f22" | "f23">("f22");
  const [disbursements, setDisbursements] = usePersistedState<GrantDisbursementF22[]>(
    "grantDisbursements",
    INITIAL_DISBURSEMENTS_F22,
  );
  const [partnerReports, setPartnerReports] = usePersistedState<PartnerReportF23[]>(
    "partnerReports",
    INITIAL_PARTNER_REPORTS_F23,
  );
  const [showF22Modal, setShowF22Modal] = useState(false);
  const [showF23Modal, setShowF23Modal] = useState(false);

  // F22 form
  const [f22Form, setF22Form] = useState({
    entityId: (selectedEntity === "ALL" ? "E2S-MW" : selectedEntity) as LegalEntityId,
    grantCode: "GNT-DANIDA-2024-01",
    partnerName: "",
    trancheNumber: 2,
    amount: 5000000,
    currency: "MWK" as "MWK" | "USD",
    scheduledDate: new Date().toISOString().substring(0, 10),
    dueDiligenceCompleted: true,
    subGrantAgreementSigned: true,
    partnerBudgetApproved: true,
    paymentDetailsVerified: true,
    previousReportOverdueOrUnaccepted: false,
  });

  // F23 Partner report form
  const [f23Form, setF23Form] = useState({
    grantCode: "GNT-DANIDA-2024-01",
    partnerName:
      currentUser.role === "partner" ? currentUser.name : "Nkhoma Community Health Action",
    reportingPeriod: "Q1 2025 Interim Tranche",
    reportedCost: 4500000,
    receiptFileName: "Nkhoma_Q1_Vendor_Vouchers.zip",
    summary: "WASH hygiene outreach and boreholes maintenance support",
  });

  const filterByEntity = <T extends { entityId: LegalEntityId }>(list: T[]): T[] => {
    if (selectedEntity === "ALL") return list;
    return list.filter((item) => item.entityId === selectedEntity);
  };

  const handleReleaseTranche = (id: string) => {
    const d = disbursements.find((item) => item.id === id);
    if (!d) return;

    if (d.previousReportOverdueOrUnaccepted) {
      toast.error(
        "GRANT CONTROL BLOCKED: Cannot release tranche while previous expenditure report is overdue or unaccepted!",
      );
      return;
    }
    if (
      !d.dueDiligenceCompleted ||
      !d.subGrantAgreementSigned ||
      !d.partnerBudgetApproved ||
      !d.paymentDetailsVerified
    ) {
      toast.error(
        "Pre-requisite missing: Due diligence, signed agreement, approved budget, or bank verification!",
      );
      return;
    }

    setDisbursements(
      disbursements.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "Disbursed",
              disbursedDate: new Date().toISOString().substring(0, 10),
              bankVoucherRef: `PV-${Date.now().toString().slice(-4)}`,
            }
          : item,
      ),
    );
    toast.success(
      `Tranche #${d.trancheNumber} released to ${d.partnerName}. Payment voucher queued.`,
    );
  };

  const handleCreateF22 = (e: React.FormEvent) => {
    e.preventDefault();
    const isBlocked = f22Form.previousReportOverdueOrUnaccepted;
    const newDisb: GrantDisbursementF22 = {
      id: `disb-${Date.now()}`,
      reference: `${f22Form.entityId}-F22-2025-00${disbursements.length + 1}`,
      entityId: f22Form.entityId,
      grantCode: f22Form.grantCode,
      partnerId: `PRT-${Date.now().toString().slice(-2)}`,
      partnerName: f22Form.partnerName,
      trancheNumber: Number(f22Form.trancheNumber),
      amount: Number(f22Form.amount),
      currency: f22Form.currency,
      scheduledDate: f22Form.scheduledDate,
      dueDiligenceCompleted: f22Form.dueDiligenceCompleted,
      subGrantAgreementSigned: f22Form.subGrantAgreementSigned,
      partnerBudgetApproved: f22Form.partnerBudgetApproved,
      paymentDetailsVerified: f22Form.paymentDetailsVerified,
      previousReportOverdueOrUnaccepted: isBlocked,
      ...(isBlocked
        ? { blockingReason: "Blocked: Prior tranche expenditure report missing receipts" }
        : {}),
      status: isBlocked ? "Blocked" : "Submitted",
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
    setDisbursements([newDisb, ...disbursements]);
    setShowF22Modal(false);
    toast.success(`Disbursement Tranche #${newDisb.trancheNumber} registered (${newDisb.status}).`);
  };

  const handleCreateF23 = (e: React.FormEvent) => {
    e.preventDefault();
    const repCost = Number(f23Form.reportedCost);
    const newRep: PartnerReportF23 = {
      id: `rep-${Date.now()}`,
      reference: `E2S-MW-F23-2025-00${partnerReports.length + 1}`,
      entityId: "E2S-MW",
      grantCode: f23Form.grantCode,
      partnerId: "PRT-01",
      partnerName: f23Form.partnerName,
      reportingPeriod: f23Form.reportingPeriod,
      submissionDate: new Date().toISOString().substring(0, 10),
      totalReportedCosts: repCost,
      totalAcceptedCosts: repCost, // Initially reported; grant owner reviews and adjusts
      lines: [
        {
          id: `line-${Date.now()}`,
          date: new Date().toISOString().substring(0, 10),
          description: f23Form.summary,
          budgetCategory: "Direct Field Operational Activities",
          reportedAmount: repCost,
          acceptedAmount: repCost,
          receiptAttachmentName: f23Form.receiptFileName,
          isAccepted: true,
        },
      ],
      grantOwnerReviewerId: "u-02",
      grantOwnerReviewerName: "Chimwemwe Banda (Grant Owner)",
      status: "Under Review",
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
    setPartnerReports([newRep, ...partnerReports]);
    setShowF23Modal(false);
    toast.success(
      `F23 Partner Report ${newRep.reference} submitted to Grant Owner for desk review.`,
    );
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex justify-between items-center border-b border-border pb-2">
        <div className="flex gap-2">
          <button
            onClick={() => setSubTab("f22")}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
              subTab === "f22"
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted"
            }`}
          >
            <Send className="w-3.5 h-3.5" /> Partner Disbursements (F22)
          </button>
          <button
            onClick={() => setSubTab("f23")}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
              subTab === "f23"
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted"
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Partner Portal & F23 Reports
          </button>
        </div>
        {subTab === "f22" && (
          <button
            onClick={() => setShowF22Modal(true)}
            className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Schedule Tranche (F22)
          </button>
        )}
        {subTab === "f23" && (
          <button
            onClick={() => setShowF23Modal(true)}
            className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg font-semibold flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" /> Submit F23 Report
          </button>
        )}
      </div>

      {subTab === "f22" ? (
        <div className="space-y-3">
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-2.5">
            <AlertOctagon className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-red-900 dark:text-red-300">
                Strict Tranche Release Enforcement:
              </span>{" "}
              Release requires: (1) due diligence completed, (2) signed sub-grant agreement, (3)
              approved partner budget, (4) independently verified bank details. A tranche is
              strictly BLOCKED if the partner has an overdue or unaccepted previous report!
            </div>
          </div>

          <div className="grid gap-3">
            {filterByEntity(disbursements).map((d) => (
              <div key={d.id} className="p-4 bg-card border border-border rounded-xl space-y-3">
                <div className="flex justify-between items-center border-b border-border/60 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                      F22
                    </span>
                    <span className="font-semibold text-foreground">{d.reference}</span>
                    <span className="font-mono text-muted-foreground">
                      Tranche #{d.trancheNumber}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-foreground">
                      {d.currency} {d.amount.toLocaleString()}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        d.status === "Disbursed"
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : d.status === "Blocked"
                            ? "bg-destructive/10 text-destructive border border-destructive/20"
                            : "bg-amber-500/10 text-amber-800"
                      }`}
                    >
                      {d.status}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-muted-foreground">
                  <div>
                    <span className="text-foreground font-medium block">Grant Code:</span>{" "}
                    <span className="font-mono font-bold text-primary">{d.grantCode}</span>
                  </div>
                  <div>
                    <span className="text-foreground font-medium block">Partner:</span>{" "}
                    {d.partnerName}
                  </div>
                  <div>
                    <span className="text-foreground font-medium block">Scheduled Date:</span>{" "}
                    {d.scheduledDate}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 bg-muted/20 rounded text-[11px]">
                  <div
                    className={
                      d.dueDiligenceCompleted
                        ? "text-emerald-700 dark:text-emerald-300 font-semibold"
                        : "text-destructive font-semibold"
                    }
                  >
                    ✓ Due Diligence Done: {d.dueDiligenceCompleted ? "Yes" : "No"}
                  </div>
                  <div
                    className={
                      d.subGrantAgreementSigned
                        ? "text-emerald-700 dark:text-emerald-300 font-semibold"
                        : "text-destructive font-semibold"
                    }
                  >
                    ✓ Agreement Signed: {d.subGrantAgreementSigned ? "Yes" : "No"}
                  </div>
                  <div
                    className={
                      d.partnerBudgetApproved
                        ? "text-emerald-700 dark:text-emerald-300 font-semibold"
                        : "text-destructive font-semibold"
                    }
                  >
                    ✓ Budget Approved: {d.partnerBudgetApproved ? "Yes" : "No"}
                  </div>
                  <div
                    className={
                      d.paymentDetailsVerified
                        ? "text-emerald-700 dark:text-emerald-300 font-semibold"
                        : "text-destructive font-semibold"
                    }
                  >
                    ✓ Bank Details Verified: {d.paymentDetailsVerified ? "Yes" : "No"}
                  </div>
                </div>

                {d.blockingReason && (
                  <div className="p-2 bg-destructive/10 border border-destructive/20 rounded text-destructive text-[11px] font-semibold">
                    {d.blockingReason}
                  </div>
                )}

                <div className="flex justify-between items-center pt-2 border-t border-border">
                  <span className="text-muted-foreground text-[11px]">
                    Voucher Ref: {d.bankVoucherRef || "Pending release"}
                  </span>
                  {d.status !== "Disbursed" && (
                    <button
                      onClick={() => handleReleaseTranche(d.id)}
                      disabled={d.previousReportOverdueOrUnaccepted}
                      className={`px-3 py-1 rounded font-semibold ${
                        d.previousReportOverdueOrUnaccepted
                          ? "bg-muted text-muted-foreground cursor-not-allowed"
                          : "bg-emerald-600 hover:bg-emerald-700 text-white"
                      }`}
                    >
                      Release Tranche
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-blue-900 dark:text-blue-300">
                Partner Expenditure Accountability (F23):
              </span>{" "}
              Partners submit receipts and expenditure lines. The Grant Owner reviews reported costs
              vs accepted costs separately, logging disallowances or variances before acceptance.
            </div>
          </div>

          <div className="grid gap-3">
            {filterByEntity(partnerReports).map((rep) => (
              <div key={rep.id} className="p-4 bg-card border border-border rounded-xl space-y-3">
                <div className="flex justify-between items-center border-b border-border/60 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                      F23
                    </span>
                    <span className="font-semibold text-foreground">{rep.reference}</span>
                    <span className="text-muted-foreground font-mono">({rep.grantCode})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-muted rounded text-[11px] font-medium">
                      {rep.status}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-muted-foreground">
                  <div>
                    <span className="text-foreground font-medium block">Partner:</span>{" "}
                    {rep.partnerName}
                  </div>
                  <div>
                    <span className="text-foreground font-medium block">Reporting Period:</span>{" "}
                    {rep.reportingPeriod}
                  </div>
                  <div>
                    <span className="text-foreground font-medium block">Reviewer:</span>{" "}
                    {rep.grantOwnerReviewerName}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 p-2.5 bg-muted/30 rounded">
                  <div>
                    <span className="text-[11px] text-muted-foreground block">
                      Total Reported Costs:
                    </span>
                    <span className="font-mono font-bold text-foreground text-sm">
                      MWK {rep.totalReportedCosts.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-muted-foreground block">
                      Total Accepted Costs:
                    </span>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 text-sm">
                      MWK {rep.totalAcceptedCosts.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold text-foreground text-[11px]">
                    Submitted Expenditure Lines ({rep.lines.length})
                  </span>
                  {rep.lines.map((l) => (
                    <div
                      key={l.id}
                      className="p-2 bg-muted/20 rounded flex justify-between items-center text-[11px]"
                    >
                      <div>
                        <span className="font-medium text-foreground">{l.description}</span>
                        <div className="text-muted-foreground">
                          Category: {l.budgetCategory} · Receipt:{" "}
                          <span className="font-mono text-primary">{l.receiptAttachmentName}</span>
                        </div>
                        {l.varianceReason && (
                          <div className="text-destructive font-semibold mt-0.5">
                            {l.varianceReason}
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <div>Reported: MWK {l.reportedAmount.toLocaleString()}</div>
                        <div className="font-bold text-emerald-700 dark:text-emerald-300">
                          Accepted: MWK {l.acceptedAmount.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {rep.reviewNotes && (
                  <div className="p-2 bg-muted/40 rounded text-[11px] text-muted-foreground">
                    <span className="font-semibold text-foreground">Grant Owner Notes:</span>{" "}
                    {rep.reviewNotes}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal F22 */}
      {showF22Modal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl max-w-md w-full p-4 space-y-3">
            <h4 className="font-bold text-sm text-foreground">
              Schedule Grant Disbursement Tranche (F22)
            </h4>
            <form onSubmit={handleCreateF22} className="space-y-2.5">
              <div>
                <label className="text-muted-foreground block mb-0.5">Partner Name *</label>
                <input
                  required
                  value={f22Form.partnerName}
                  onChange={(e) => setF22Form({ ...f22Form, partnerName: e.target.value })}
                  placeholder="e.g. Salima Uplift Initiative"
                  className="w-full p-2 border border-border rounded bg-background"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground block mb-0.5">Tranche #</label>
                  <input
                    type="number"
                    min={1}
                    value={f22Form.trancheNumber}
                    onChange={(e) =>
                      setF22Form({ ...f22Form, trancheNumber: Number(e.target.value) })
                    }
                    className="w-full p-2 border border-border rounded bg-background"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground block mb-0.5">Amount (MWK) *</label>
                  <input
                    type="number"
                    required
                    value={f22Form.amount}
                    onChange={(e) => setF22Form({ ...f22Form, amount: Number(e.target.value) })}
                    className="w-full p-2 border border-border rounded bg-background font-mono font-bold"
                  />
                </div>
              </div>
              <div className="p-2 bg-muted/30 rounded space-y-1 text-[11px]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={f22Form.previousReportOverdueOrUnaccepted}
                    onChange={(e) =>
                      setF22Form({
                        ...f22Form,
                        previousReportOverdueOrUnaccepted: e.target.checked,
                      })
                    }
                  />
                  <span className="text-destructive font-semibold">
                    Flag: Partner prior report is overdue / unaccepted (Blocks release)
                  </span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowF22Modal(false)}
                  className="px-3 py-1.5 border border-border rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary text-primary-foreground rounded font-semibold"
                >
                  Save Tranche
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal F23 */}
      {showF23Modal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl max-w-md w-full p-4 space-y-3">
            <h4 className="font-bold text-sm text-foreground">
              Submit F23 Partner Accountability Report
            </h4>
            <form onSubmit={handleCreateF23} className="space-y-2.5">
              <div>
                <label className="text-muted-foreground block mb-0.5">Partner Name *</label>
                <input
                  required
                  value={f23Form.partnerName}
                  onChange={(e) => setF23Form({ ...f23Form, partnerName: e.target.value })}
                  className="w-full p-2 border border-border rounded bg-background"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground block mb-0.5">Reporting Period</label>
                  <input
                    value={f23Form.reportingPeriod}
                    onChange={(e) => setF23Form({ ...f23Form, reportingPeriod: e.target.value })}
                    className="w-full p-2 border border-border rounded bg-background"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground block mb-0.5">
                    Reported Amount (MWK) *
                  </label>
                  <input
                    type="number"
                    required
                    value={f23Form.reportedCost}
                    onChange={(e) =>
                      setF23Form({ ...f23Form, reportedCost: Number(e.target.value) })
                    }
                    className="w-full p-2 border border-border rounded bg-background font-mono font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="text-muted-foreground block mb-0.5">
                  Receipts Attachment File *
                </label>
                <input
                  required
                  value={f23Form.receiptFileName}
                  onChange={(e) => setF23Form({ ...f23Form, receiptFileName: e.target.value })}
                  className="w-full p-2 border border-border rounded bg-background font-mono text-[11px]"
                />
              </div>
              <div>
                <label className="text-muted-foreground block mb-0.5">Activity Summary</label>
                <textarea
                  rows={2}
                  value={f23Form.summary}
                  onChange={(e) => setF23Form({ ...f23Form, summary: e.target.value })}
                  className="w-full p-2 border border-border rounded bg-background"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowF23Modal(false)}
                  className="px-3 py-1.5 border border-border rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary text-primary-foreground rounded font-semibold"
                >
                  Submit F23 Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

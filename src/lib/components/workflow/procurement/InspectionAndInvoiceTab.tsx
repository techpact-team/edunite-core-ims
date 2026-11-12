import React, { useState } from "react";
import {
  LegalEntityId,
  GoodsReceivedInspectionF11,
  InvoiceMatchRecord,
} from "../../../types/master-workflow";
import { INITIAL_GRN_F11, INITIAL_INVOICE_MATCH } from "../../../data/procurement-records";
import { CheckCircle2, AlertTriangle, FileSpreadsheet } from "lucide-react";

export function InspectionAndInvoiceTab({
  selectedEntity,
  activeSubSection,
}: {
  selectedEntity: LegalEntityId | "ALL";
  activeSubSection: "f11" | "inv_match";
}) {
  const [grnList] = useState<GoodsReceivedInspectionF11[]>(INITIAL_GRN_F11);
  const [invoiceMatches] = useState<InvoiceMatchRecord[]>(INITIAL_INVOICE_MATCH);

  const filteredGRN = grnList.filter(
    (g) => selectedEntity === "ALL" || !g.entityId || g.entityId === selectedEntity,
  );
  const filteredMatches = invoiceMatches.filter(
    (inv) => selectedEntity === "ALL" || !inv.entityId || inv.entityId === selectedEntity,
  );

  return (
    <div className="space-y-4">
      {activeSubSection === "f11" && (
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Receiver inspects quantity, technical quality and package condition. Partial receipts
            are recorded.
          </p>
          {filteredGRN.map((g) => (
            <div
              key={g.id}
              className="bg-card border border-border rounded-xl p-4 shadow-xs space-y-2 text-xs"
            >
              <div className="flex justify-between items-center border-b border-border pb-2">
                <span className="font-mono font-bold text-primary">{g.reference}</span>
                <span className="font-semibold text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Quality Verified ({g.quantityAccepted} of{" "}
                  {g.quantityOrdered} accepted)
                </span>
              </div>
              <div className="grid sm:grid-cols-2 gap-2 text-muted-foreground">
                <div>
                  PO Ref: <strong className="text-foreground font-mono">{g.poReference}</strong>
                </div>
                <div>
                  Supplier: <strong className="text-foreground">{g.supplierName}</strong>
                </div>
                <div>
                  Delivery Note:{" "}
                  <strong className="text-foreground font-mono">{g.deliveryNoteNumber}</strong>
                </div>
                <div>
                  Delivered Date: <strong className="text-foreground">{g.deliveredDate}</strong>
                </div>
              </div>
              <p className="p-2 rounded bg-muted/30 text-foreground text-[11px]">
                {g.inspectionNotes}
              </p>
            </div>
          ))}
        </div>
      )}

      {activeSubSection === "inv_match" && (
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">
            3-Way Match: PO, F11 Goods Inspection, and Supplier Invoice must match on price,
            quantity, and tax. Only matched invoices can generate Payment Vouchers (F02).
          </p>
          <div className="space-y-3">
            {filteredMatches.map((inv) => (
              <div
                key={inv.id}
                className={`bg-card border rounded-xl p-4 shadow-xs space-y-2 text-xs ${
                  inv.isMatched
                    ? "border-emerald-300 bg-emerald-50/10"
                    : "border-rose-300 bg-rose-50/10"
                }`}
              >
                <div className="flex justify-between items-center border-b border-border pb-2">
                  <span className="font-mono font-bold text-primary">{inv.reference}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      inv.isMatched
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                    }`}
                  >
                    {inv.status}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                  <div>
                    PO: {inv.currency} {inv.poAmount.toLocaleString()}
                  </div>
                  <div>
                    GRN Accepted: {inv.currency} {inv.grnAcceptedAmount.toLocaleString()}
                  </div>
                  <div className="font-bold">
                    Invoice: {inv.currency} {inv.invoiceAmount.toLocaleString()}
                  </div>
                </div>
                {!inv.isMatched && (
                  <p className="p-2 rounded bg-rose-50/30 text-rose-800 dark:text-rose-300 text-[11px]">
                    <strong>Mismatch Exception:</strong> {inv.mismatchReason} (Assigned owner:{" "}
                    {inv.assignedExceptionOwner})
                  </p>
                )}
                <div className="text-[11px]">
                  {inv.canProceedToVoucher ? (
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      ✓ 3-Way match verified. Authorized for Payment Voucher (F02).
                    </span>
                  ) : (
                    <span className="text-rose-600 font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      Payment Voucher generation blocked until discrepancy resolved by credit note.
                    </span>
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

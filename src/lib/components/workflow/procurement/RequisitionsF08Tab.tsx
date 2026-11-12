import React, { useState } from "react";
import { useIMS } from "../../../ims-context";
import {
  LegalEntityId,
  PurchaseRequisitionF08,
  ProcurementMethod,
} from "../../../types/master-workflow";
import { INITIAL_PURCHASE_REQUISITIONS_F08 } from "../../../data/procurement-records";
import { Plus } from "lucide-react";
import { toast } from "sonner";

export function RequisitionsF08Tab({ selectedEntity }: { selectedEntity: LegalEntityId | "ALL" }) {
  const { currentUser } = useIMS();
  const [requisitions, setRequisitions] = useState<PurchaseRequisitionF08[]>(
    INITIAL_PURCHASE_REQUISITIONS_F08,
  );
  const [showModal, setShowModal] = useState(false);
  const [justification, setJustification] = useState("");
  const [specifications, setSpecifications] = useState("");
  const [budgetLine, setBudgetLine] = useState("BL-ICT-301");
  const [estimatedTotal, setEstimatedTotal] = useState(850000);
  const [currency, setCurrency] = useState<"MWK" | "USD">("MWK");

  const filtered = requisitions.filter(
    (r) => selectedEntity === "ALL" || !r.entityId || r.entityId === selectedEntity,
  );

  const determineMethod = (amount: number): ProcurementMethod => {
    if (amount <= 500000) return "Single Quote";
    if (amount <= 5000000) return "Three Quotes";
    return "Formal Tender";
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const method = determineMethod(estimatedTotal);
    const created: PurchaseRequisitionF08 = {
      id: `f08-${Date.now()}`,
      reference: `E2S-MW-F08-2025-00${requisitions.length + 13}`,
      entityId: "E2S-MW",
      version: 1,
      requesterId: currentUser.id,
      requesterName: currentUser.name,
      department: currentUser.departmentId,
      justification,
      specifications,
      budgetLine,
      estimatedTotal: Number(estimatedTotal),
      currency,
      recommendedMethod: method,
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
    setRequisitions([created, ...requisitions]);
    setShowModal(false);
    toast.success(`F08 Logged: ${created.reference}. Method auto-assigned: ${method}.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-xs text-muted-foreground">
          Thresholds: ≤500k MWK Single Quote, ≤5M MWK Three Quotes, &gt;5M MWK Formal Tender.
        </p>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-semibold rounded-lg shadow-xs hover:bg-primary/90"
        >
          <Plus className="w-4 h-4" /> New Requisition (F08)
        </button>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted text-muted-foreground uppercase text-[11px] border-b border-border">
            <tr>
              <th className="p-3">Reference</th>
              <th className="p-3">Requester</th>
              <th className="p-3">Specifications</th>
              <th className="p-3">Est. Amount</th>
              <th className="p-3">Method</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-muted/30">
                <td className="p-3 font-mono font-bold text-primary">{r.reference}</td>
                <td className="p-3 font-medium text-foreground">{r.requesterName}</td>
                <td className="p-3 max-w-[280px] truncate text-muted-foreground">
                  {r.specifications}
                </td>
                <td className="p-3 font-mono font-bold text-foreground">
                  {r.currency} {r.estimatedTotal.toLocaleString()}
                </td>
                <td className="p-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                    {r.recommendedMethod}
                  </span>
                </td>
                <td className="p-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    {r.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl p-5 max-w-md w-full shadow-lg space-y-3 text-xs">
            <h4 className="text-sm font-bold text-foreground">New Purchase Requisition (F08)</h4>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="font-semibold block mb-1">Need & Justification</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Field laptops for community trainers"
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  className="w-full px-3 py-1.5 border border-border rounded bg-card text-foreground"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Specifications</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Detailed specifications, item count, warranty required..."
                  value={specifications}
                  onChange={(e) => setSpecifications(e.target.value)}
                  className="w-full px-3 py-1.5 border border-border rounded bg-card text-foreground"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">Budget Line</label>
                  <input
                    type="text"
                    required
                    value={budgetLine}
                    onChange={(e) => setBudgetLine(e.target.value)}
                    className="w-full px-2 py-1.5 border border-border rounded bg-card text-foreground font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Estimated Cost ({currency})</label>
                  <input
                    type="number"
                    min={1}
                    value={estimatedTotal}
                    onChange={(e) => setEstimatedTotal(Number(e.target.value))}
                    className="w-full px-2 py-1.5 border border-border rounded bg-card text-foreground font-mono"
                  />
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground p-2 rounded bg-muted/40">
                System will assign method: <strong>{determineMethod(estimatedTotal)}</strong>
              </p>
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 border border-border rounded text-muted-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary text-primary-foreground font-semibold rounded"
                >
                  Submit F08
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

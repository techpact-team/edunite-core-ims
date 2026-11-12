import React, { useState } from "react";
import { usePersistedState } from "../../../use-persisted-state";
import { useIMS } from "../../../ims-context";
import { LegalEntityId } from "../../../types/master-workflow";
import { INITIAL_GRANTS_F21 } from "../../../data/grants-extended-records";
import { GrantSetupF21 } from "../../../types/grants-extended";
import { FileCheck2, Plus, Calendar, FileText } from "lucide-react";
import { toast } from "sonner";

export function GrantSetupF21Tab({ selectedEntity }: { selectedEntity: LegalEntityId | "ALL" }) {
  const { currentUser } = useIMS();
  const [grants, setGrants] = usePersistedState<GrantSetupF21[]>("grantsF21", INITIAL_GRANTS_F21);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    grantCode: "GNT-NEW-2025",
    entityId: (selectedEntity === "ALL" ? "E2S-MW" : selectedEntity) as LegalEntityId,
    title: "",
    donorName: "",
    donorContactEmail: "",
    currency: "MWK" as "MWK" | "USD",
    totalAwardAmount: 25000000,
    awardStartDate: "2025-04-01",
    awardEndDate: "2026-03-31",
    eligibleCostCategories: "Personnel, Field Operations, Equipment, Audit",
    budgetFlexibilityRule: "Max 10% movement between lines without prior donor consent",
    procurementRules: "Standard thresholds: 3 quotes > MWK 5M; Tender > MWK 20M",
    costAllocationRules: "Strictly per F30 project timesheet signed by supervisor",
    assetOwnershipTerms: "Transferred to Community Partners" as const,
    refundTerms: "Unspent funds returned within 30 days of audit" as const,
    agreementFileName: "Signed_Grant_Agreement_2025.pdf",
  });

  const filterByEntity = <T extends { entityId: LegalEntityId }>(list: T[]): T[] => {
    if (selectedEntity === "ALL") return list;
    return list.filter((item) => item.entityId === selectedEntity);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cats = form.eligibleCostCategories.split(",").map((c) => c.trim());
    const newG: GrantSetupF21 = {
      id: `gnt-${Date.now()}`,
      grantCode: form.grantCode.toUpperCase().trim(),
      reference: `${form.entityId}-F21-2025-00${grants.length + 1}`,
      entityId: form.entityId,
      title: form.title,
      donorName: form.donorName,
      donorContactEmail: form.donorContactEmail,
      currency: form.currency,
      totalAwardAmount: Number(form.totalAwardAmount),
      awardStartDate: form.awardStartDate,
      awardEndDate: form.awardEndDate,
      eligibleCostCategories: cats,
      budgetLines: [
        {
          id: `bl-${Date.now()}`,
          code: `${form.grantCode}-BL1`,
          category: cats[0] || "Operations",
          description: "Core Project Delivery Activities",
          budgetAmount: Number(form.totalAwardAmount),
          spentAmount: 0,
        },
      ],
      budgetFlexibilityRule: form.budgetFlexibilityRule,
      procurementRules: form.procurementRules,
      costAllocationRules: form.costAllocationRules,
      reportingSchedule: [
        {
          periodName: "Interim Financial & Progress Report",
          dueDate: form.awardEndDate,
          reportType: "Financial & Narrative",
          status: "Upcoming",
        },
      ],
      assetOwnershipTerms: form.assetOwnershipTerms,
      refundTerms: form.refundTerms,
      agreementFileName: form.agreementFileName,
      status: "Active",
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
    setGrants([newG, ...grants]);
    setShowModal(false);
    toast.success(
      `Grant ${newG.grantCode} registered! Enforced as required code on funded transactions.`,
    );
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex justify-between items-center border-b border-border pb-2">
        <span className="font-bold text-foreground">
          Grant Setup Register & Compliance Mandates (F21)
        </span>
        <button
          onClick={() => setShowModal(true)}
          className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" /> Setup New Grant (F21)
        </button>
      </div>

      <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl flex items-start gap-2.5">
        <FileCheck2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-purple-900 dark:text-purple-300">
            Grant Code Requirement:
          </span>{" "}
          Once registered, the Grant Code is a mandatory validation key on requisitions (F08),
          vouchers (F02), timesheets (F30), and partner disbursements. Costs falling outside the
          award period or non-eligible categories are blocked.
        </div>
      </div>

      <div className="grid gap-3.5">
        {filterByEntity(grants).map((g) => (
          <div key={g.id} className="p-4 bg-card border border-border rounded-xl space-y-3">
            <div className="flex justify-between items-start border-b border-border/60 pb-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-extrabold text-primary bg-primary/10 px-2 py-0.5 rounded text-sm">
                    {g.grantCode}
                  </span>
                  <span className="font-bold text-foreground text-sm">{g.title}</span>
                </div>
                <div className="text-muted-foreground text-[11px] mt-0.5">
                  Donor: {g.donorName} · Ref: {g.reference} ({g.entityId})
                </div>
              </div>
              <div className="text-right">
                <span className="text-base font-extrabold text-foreground">
                  {g.currency} {g.totalAwardAmount.toLocaleString()}
                </span>
                <div className="text-[11px] text-muted-foreground flex items-center gap-1 justify-end">
                  <Calendar className="w-3 h-3" /> {g.awardStartDate} to {g.awardEndDate}
                </div>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-foreground uppercase tracking-wider block mb-1">
                Budget Lines Utilization
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                {g.budgetLines.map((bl) => {
                  const pct = Math.round((bl.spentAmount / bl.budgetAmount) * 100);
                  return (
                    <div key={bl.id} className="p-2.5 bg-muted/30 rounded border border-border/60">
                      <div className="font-mono text-primary font-bold text-[11px]">{bl.code}</div>
                      <div className="text-[11px] text-foreground font-medium truncate">
                        {bl.category}
                      </div>
                      <div className="flex justify-between text-[11px] text-muted-foreground mt-1">
                        <span>
                          {g.currency} {bl.spentAmount.toLocaleString()}
                        </span>
                        <span className="font-semibold">{pct}%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-1.5 mt-1 overflow-hidden">
                        <div
                          className={`h-full ${pct > 90 ? "bg-destructive" : "bg-primary"}`}
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2.5 bg-muted/20 rounded text-muted-foreground text-[11px]">
              <div>
                <span className="font-bold text-foreground block">Flexibility:</span>{" "}
                {g.budgetFlexibilityRule}
              </div>
              <div>
                <span className="font-bold text-foreground block">Procurement:</span>{" "}
                {g.procurementRules}
              </div>
              <div>
                <span className="font-bold text-foreground block">Cost Allocation:</span>{" "}
                {g.costAllocationRules}
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-border text-[11px] text-muted-foreground">
              <span>
                Next Report Due:{" "}
                <span className="font-mono text-primary font-semibold">
                  {g.reportingSchedule[g.reportingSchedule.length - 1]?.dueDate || "Upcoming"}
                </span>
              </span>
              <span className="flex items-center gap-1 font-mono">
                <FileText className="w-3.5 h-3.5 text-primary" /> {g.agreementFileName}
              </span>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl max-w-lg w-full p-4 space-y-3">
            <h4 className="font-bold text-sm text-foreground">Setup New Donor Grant (F21)</h4>
            <form onSubmit={handleCreate} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground block mb-0.5">
                    Grant Code (Unique) *
                  </label>
                  <input
                    required
                    value={form.grantCode}
                    onChange={(e) => setForm({ ...form, grantCode: e.target.value })}
                    className="w-full p-2 border border-border rounded bg-background font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground block mb-0.5">Grant Title *</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Project Title"
                    className="w-full p-2 border border-border rounded bg-background"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground block mb-0.5">Donor Name *</label>
                  <input
                    required
                    value={form.donorName}
                    onChange={(e) => setForm({ ...form, donorName: e.target.value })}
                    placeholder="Donor Organization"
                    className="w-full p-2 border border-border rounded bg-background"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground block mb-0.5">Award Amount *</label>
                  <input
                    type="number"
                    required
                    value={form.totalAwardAmount}
                    onChange={(e) => setForm({ ...form, totalAwardAmount: Number(e.target.value) })}
                    className="w-full p-2 border border-border rounded bg-background font-mono font-bold"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground block mb-0.5">Start Date</label>
                  <input
                    type="date"
                    value={form.awardStartDate}
                    onChange={(e) => setForm({ ...form, awardStartDate: e.target.value })}
                    className="w-full p-2 border border-border rounded bg-background"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground block mb-0.5">End Date</label>
                  <input
                    type="date"
                    value={form.awardEndDate}
                    onChange={(e) => setForm({ ...form, awardEndDate: e.target.value })}
                    className="w-full p-2 border border-border rounded bg-background"
                  />
                </div>
              </div>
              <div>
                <label className="text-muted-foreground block mb-0.5">
                  Eligible Cost Categories
                </label>
                <input
                  value={form.eligibleCostCategories}
                  onChange={(e) => setForm({ ...form, eligibleCostCategories: e.target.value })}
                  className="w-full p-2 border border-border rounded bg-background"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 border border-border rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary text-primary-foreground rounded font-semibold"
                >
                  Activate Grant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

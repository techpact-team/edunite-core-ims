import React, { useState } from "react";
import { useIMS } from "../ims-context";
import { ShoppingCart, FolderKanban, Server, Plus, CheckCircle, Clock } from "lucide-react";
import { ProcurementRequisition, ProjectGrant, AssetRecord } from "../ims-types";

export function OperationsModule({ defaultSection }: { defaultSection: "procurement" | "grants-assets" }) {
  const { state, submitProcurement } = useIMS();
  const [section, setSection] = useState(defaultSection);

  // Requisition Form
  const [prcTitle, setPrcTitle] = useState("");
  const [prcCost, setPrcCost] = useState(500);
  const [prcQuotes, setPrcQuotes] = useState(3);
  const [prcVendor, setPrcVendor] = useState("");

  const handlePrcSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prcTitle.trim()) return;
    submitProcurement({
      title: prcTitle,
      estimatedCost: Number(prcCost),
      currency: "USD",
      quotationsReceived: Number(prcQuotes),
      ...(prcVendor ? { vendorSelected: prcVendor } : {}),
    });
    setPrcTitle("");
    setPrcVendor("");
  };

  return (
    <div className="space-y-6">
      <div className="flex border-b border-border space-x-4 text-xs font-semibold">
        <button
          onClick={() => setSection("procurement")}
          className={`pb-2.5 border-b-2 transition-colors ${
            section === "procurement" ? "border-primary text-primary" : "border-transparent text-muted-foreground"
          }`}
        >
          Procurement & Tenders
        </button>
        <button
          onClick={() => setSection("grants-assets")}
          className={`pb-2.5 border-b-2 transition-colors ${
            section === "grants-assets" ? "border-primary text-primary" : "border-transparent text-muted-foreground"
          }`}
        >
          Grants & Fixed Asset Register
        </button>
      </div>

      {section === "procurement" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-primary" />
              New Purchase Requisition (F07 / PRC-01)
            </h3>
            <form onSubmit={handlePrcSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-medium text-foreground block mb-1">Item / Service Description</label>
                <input
                  type="text"
                  value={prcTitle}
                  onChange={(e) => setPrcTitle(e.target.value)}
                  placeholder="e.g. 500 Student Curriculum Workbooks"
                  className="w-full p-2 border border-border rounded bg-background"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-medium text-foreground block mb-1">Estimated Cost (USD)</label>
                  <input
                    type="number"
                    min={1}
                    value={prcCost}
                    onChange={(e) => setPrcCost(Number(e.target.value))}
                    className="w-full p-2 border border-border rounded bg-background"
                    required
                  />
                </div>
                <div>
                  <label className="font-medium text-foreground block mb-1">Quotes Collected</label>
                  <input
                    type="number"
                    min={1}
                    value={prcQuotes}
                    onChange={(e) => setPrcQuotes(Number(e.target.value))}
                    className="w-full p-2 border border-border rounded bg-background"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="font-medium text-foreground block mb-1">Recommended Vendor</label>
                <input
                  type="text"
                  value={prcVendor}
                  onChange={(e) => setPrcVendor(e.target.value)}
                  placeholder="e.g. Amani Learning Supplies Ltd"
                  className="w-full p-2 border border-border rounded bg-background"
                />
              </div>
              <div className="p-2.5 bg-muted/40 rounded text-[11px] text-muted-foreground">
                Requirement: All procurements over $500 require 3 independent supplier quotes and conflict-of-interest sign-off.
              </div>
              <button
                type="submit"
                className="w-full py-2 bg-primary text-primary-foreground font-semibold rounded hover:bg-primary/90"
              >
                Create Procurement Requisition
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-bold text-sm text-foreground">Active Tenders & Sourcing Register</h3>
            <div className="space-y-3">
              {state.procurementRequisitions.map((p: ProcurementRequisition) => (
                <div key={p.id} className="p-4 border border-border rounded-xl bg-card space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-primary">{p.reference}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-amber-100 text-amber-800">
                      {p.status}
                    </span>
                  </div>
                  <h4 className="font-bold text-foreground text-sm">{p.title}</h4>
                  <div className="text-muted-foreground">
                    Estimated Cost: <span className="font-semibold text-foreground">{p.currency} {p.estimatedCost.toLocaleString()}</span> • Department: {p.department}
                  </div>
                  <div className="text-muted-foreground text-[11px]">
                    Quotes: {p.quotationsReceived} registered • Vendor: {p.vendorSelected ?? "Under Comparison"} • Conflict of Interest Declared: Yes
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="space-y-3">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-primary" />
              Active Projects & Restricted Donor Grants
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {state.projects.map((proj: ProjectGrant) => (
                <div key={proj.id} className="p-4 rounded-xl border border-border bg-card space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-primary">{proj.code}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-emerald-100 text-emerald-800">{proj.status}</span>
                  </div>
                  <h4 className="font-bold text-sm text-foreground">{proj.title}</h4>
                  <div className="text-muted-foreground">Donor: {proj.donor} • Lead: {proj.managerName}</div>
                  <div className="grid grid-cols-3 gap-2 py-2 border-y border-border text-center">
                    <div>
                      <div className="font-bold text-foreground">${proj.totalGrant.toLocaleString()}</div>
                      <div className="text-[10px] text-muted-foreground">Award Budget</div>
                    </div>
                    <div>
                      <div className="font-bold text-emerald-600">${proj.disbursedAmount.toLocaleString()}</div>
                      <div className="text-[10px] text-muted-foreground">Disbursed</div>
                    </div>
                    <div>
                      <div className="font-bold text-blue-600">${proj.spentAmount.toLocaleString()}</div>
                      <div className="text-[10px] text-muted-foreground">Accounted</div>
                    </div>
                  </div>
                  <div className="text-[11px] text-muted-foreground italic">{proj.restrictedFundsNotes}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Server className="w-4 h-4 text-primary" />
              Edunite2Serve Fixed Asset Register (F25–F28)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {state.assets.map((ast: AssetRecord) => (
                <div key={ast.id} className="p-4 rounded-xl border border-border bg-card space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-primary">{ast.assetTag}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-muted text-foreground">{ast.condition}</span>
                  </div>
                  <h4 className="font-bold text-foreground">{ast.description}</h4>
                  <div className="text-muted-foreground">Category: {ast.category} • Cost: ${ast.purchaseValue.toLocaleString()}</div>
                  <div className="text-muted-foreground">Custodian: <span className="font-semibold text-foreground">{ast.assignedEmployeeName}</span></div>
                  <div className="text-[11px] text-muted-foreground">Location: {ast.location}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState } from "react";
import { useIMS } from "../../../ims-context";
import {
  LegalEntityId,
  ConflictOfInterestF12,
  QuotationsComparisonF10,
  SingleSourceJustificationF13,
} from "../../../types/master-workflow";
import {
  INITIAL_COI_F12,
  INITIAL_QUOTATIONS_F10,
  INITIAL_SINGLE_SOURCE_F13,
} from "../../../data/procurement-records";
import { Plus, CheckCircle2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

export function SourcingAndCOITab({
  selectedEntity,
  activeSubSection,
}: {
  selectedEntity: LegalEntityId | "ALL";
  activeSubSection: "f12" | "f10" | "f13";
}) {
  const { currentUser } = useIMS();
  const [coiList, setCoiList] = useState<ConflictOfInterestF12[]>(INITIAL_COI_F12);
  const [quotations] = useState<QuotationsComparisonF10[]>(INITIAL_QUOTATIONS_F10);
  const [singleSources] = useState<SingleSourceJustificationF13[]>(INITIAL_SINGLE_SOURCE_F13);

  const [showF12Modal, setShowF12Modal] = useState(false);
  const [f12ProcRef, setF12ProcRef] = useState("E2S-MW-F08-2025-0011");
  const [hasConflict, setHasConflict] = useState(false);
  const [conflictDetails, setConflictDetails] = useState("");
  const [mitigation, setMitigation] = useState("");

  const filteredCOI = coiList.filter(
    (c) => selectedEntity === "ALL" || !c.entityId || c.entityId === selectedEntity,
  );
  const filteredQuotes = quotations.filter(
    (q) => selectedEntity === "ALL" || !q.entityId || q.entityId === selectedEntity,
  );
  const filteredSS = singleSources.filter(
    (s) => selectedEntity === "ALL" || !s.entityId || s.entityId === selectedEntity,
  );

  const handleSignCOI = (e: React.FormEvent) => {
    e.preventDefault();
    const created: ConflictOfInterestF12 = {
      id: `coi-${Date.now()}`,
      reference: `E2S-MW-F12-2025-000${coiList.length + 6}`,
      entityId: "E2S-MW",
      procurementReference: f12ProcRef,
      declarantId: currentUser.id,
      declarantName: currentUser.name,
      declarantRole: currentUser.role,
      hasConflict,
      ...(hasConflict ? { conflictDetails } : {}),
      mitigationApplied: hasConflict
        ? mitigation
        : "No conflict declared; approved on procurement panel",
      signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
    };
    setCoiList([created, ...coiList]);
    setShowF12Modal(false);
    toast.success(
      `F12 Signed: ${created.reference}. ${hasConflict ? "Declarant recused from approval chain." : "Clean declaration logged."}`,
    );
  };

  return (
    <div className="space-y-4">
      {activeSubSection === "f12" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-xs text-muted-foreground">
              Every person involved in evaluation must sign. Declared conflict recuses that user
              automatically.
            </p>
            <button
              onClick={() => setShowF12Modal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-semibold rounded-lg shadow-xs hover:bg-primary/90"
            >
              <Plus className="w-4 h-4" /> Sign Declaration (F12)
            </button>
          </div>
          <div className="space-y-3">
            {filteredCOI.map((c) => (
              <div
                key={c.id}
                className="bg-card border border-border rounded-xl p-4 shadow-xs space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between border-b border-border pb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary">{c.reference}</span>
                    <span className="font-semibold text-foreground">
                      Signer: {c.declarantName} ({c.declarantRole})
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      c.hasConflict
                        ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                        : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    }`}
                  >
                    {c.hasConflict ? "Conflict Declared (Recused)" : "Clean Declaration"}
                  </span>
                </div>
                <div className="text-muted-foreground">
                  Procurement Tender:{" "}
                  <strong className="text-foreground font-mono">{c.procurementReference}</strong>
                </div>
                {c.hasConflict && (
                  <p className="p-2 rounded bg-rose-50/20 text-rose-800 dark:text-rose-300 border border-rose-200/40">
                    <strong>Conflict:</strong> {c.conflictDetails}
                  </p>
                )}
                <div className="text-emerald-700 dark:text-emerald-400 font-semibold text-[11px]">
                  Mitigation: {c.mitigationApplied} · Signed at {c.signedAt}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSubSection === "f10" && (
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Formal quotes evaluated against technical score and price. Non-lowest selection requires
            written justification.
          </p>
          {filteredQuotes.map((q) => (
            <div
              key={q.id}
              className="bg-card border border-border rounded-xl p-4 shadow-xs space-y-3 text-xs"
            >
              <div className="flex justify-between items-center border-b border-border pb-2">
                <div>
                  <span className="font-mono font-bold text-primary text-sm">{q.reference}</span>
                  <span className="ml-2 text-muted-foreground">
                    Requisition: {q.procurementRef}
                  </span>
                </div>
                <span className="font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[10px]">
                  {q.status}
                </span>
              </div>
              <div className="space-y-2">
                <span className="font-semibold text-foreground block">Quotations Evaluated:</span>
                <div className="grid sm:grid-cols-3 gap-2">
                  {q.quotes.map((quote) => (
                    <div
                      key={quote.id}
                      className={`p-2.5 rounded border ${
                        quote.supplierName === q.selectedSupplier
                          ? "border-primary bg-primary/5 font-semibold"
                          : "border-border bg-muted/20"
                      }`}
                    >
                      <div className="font-bold text-foreground">{quote.supplierName}</div>
                      <div className="font-mono text-primary">
                        {quote.currency} {quote.quoteAmount.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        Score: {quote.technicalScore}% · Delivery: {quote.deliveryTimelineDays} days
                      </div>
                      {quote.supplierName === q.selectedSupplier && (
                        <div className="text-[10px] text-emerald-600 font-bold mt-1">
                          ✓ Selected Supplier
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {q.justificationIfNotLowest && (
                  <p className="p-2 rounded bg-muted/40 text-muted-foreground text-[11px]">
                    <strong>Justification (Non-lowest quote):</strong> {q.justificationIfNotLowest}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeSubSection === "f13" && (
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Single-source procurement is permitted only as an approved exception and is tracked for
            audit compliance.
          </p>
          {filteredSS.map((ss) => (
            <div
              key={ss.id}
              className="bg-card border border-border rounded-xl p-4 shadow-xs space-y-2 text-xs"
            >
              <div className="flex justify-between items-center border-b border-border pb-2">
                <span className="font-mono font-bold text-primary">{ss.reference}</span>
                <span className="font-mono font-bold text-foreground">
                  {ss.currency} {ss.estimatedAmount.toLocaleString()}
                </span>
              </div>
              <div>
                <strong>Supplier:</strong> {ss.supplierName}
              </div>
              <div className="text-amber-700 dark:text-amber-400 font-semibold">
                Reason: {ss.soleSourceReason}
              </div>
              <p className="p-2 rounded bg-muted/30 text-muted-foreground text-[11px]">
                &ldquo;{ss.details}&rdquo;
              </p>
              <div className="text-[11px] text-muted-foreground">
                Decided by: {ss.signOff.decidedBy?.name || "Pending Board / ED Review"}
              </div>
            </div>
          ))}
        </div>
      )}

      {showF12Modal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl p-5 max-w-md w-full shadow-lg space-y-3 text-xs">
            <h4 className="text-sm font-bold text-foreground">
              Conflict of Interest Declaration (F12)
            </h4>
            <form onSubmit={handleSignCOI} className="space-y-3">
              <div>
                <label className="font-semibold block mb-1">Procurement Reference</label>
                <input
                  type="text"
                  required
                  value={f12ProcRef}
                  onChange={(e) => setF12ProcRef(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-border rounded bg-card text-foreground font-mono"
                />
              </div>
              <div>
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-foreground">
                  <input
                    type="checkbox"
                    checked={hasConflict}
                    onChange={(e) => setHasConflict(e.target.checked)}
                    className="rounded text-rose-600"
                  />
                  <span>I declare a direct, perceived, or potential conflict of interest</span>
                </label>
              </div>
              {hasConflict && (
                <>
                  <div>
                    <label className="font-semibold block mb-1">Conflict Details</label>
                    <textarea
                      required
                      rows={2}
                      placeholder="Relationship to vendor, personal interest, or benefit..."
                      value={conflictDetails}
                      onChange={(e) => setConflictDetails(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-border rounded bg-card text-foreground"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">Mitigation</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Recuse from evaluation scoring"
                      value={mitigation}
                      onChange={(e) => setMitigation(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-border rounded bg-card text-foreground"
                    />
                  </div>
                </>
              )}
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowF12Modal(false)}
                  className="px-3 py-1.5 border border-border rounded text-muted-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary text-primary-foreground font-semibold rounded"
                >
                  Sign F12
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

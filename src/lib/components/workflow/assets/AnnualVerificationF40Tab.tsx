import React, { useState } from "react";
import { useIMS } from "../../../ims-context";
import { LegalEntityId } from "../../../types/master-workflow";
import {
  AssetVerificationF40,
  PhysicalVerificationItem,
  UnregisteredAssetFound,
  AssetRegistrationF27,
  AssetSettingsConfig,
} from "../../../types/assets-extended";
import { Calculator, Check, AlertTriangle, ShieldCheck, Download } from "lucide-react";
import { toast } from "sonner";
import { downloadTextDocument } from "../../../file-utils";

interface Props {
  selectedEntity: LegalEntityId | "ALL";
  verifications: AssetVerificationF40[];
  setVerifications: React.Dispatch<React.SetStateAction<AssetVerificationF40[]>>;
  registrations: AssetRegistrationF27[];
  settings: AssetSettingsConfig;
}

export function AnnualVerificationF40Tab({
  selectedEntity,
  verifications,
  setVerifications,
  registrations,
  settings,
}: Props) {
  const { currentUser } = useIMS();
  const [activeVerification, setActiveVerification] = useState<AssetVerificationF40 | null>(
    verifications[0] || null,
  );

  const filterByEntity = <T extends { entityId: LegalEntityId }>(list: T[]): T[] => {
    if (selectedEntity === "ALL") return list;
    return list.filter((item) => item.entityId === selectedEntity);
  };

  const handleToggleScanned = (itemIndex: number) => {
    if (!activeVerification) return;
    const updated = { ...activeVerification };
    const it = updated.itemsVerified[itemIndex];
    if (!it) return;

    it.found = !it.found;
    it.scannedAt = it.found
      ? new Date().toISOString().replace("T", " ").substring(0, 16)
      : undefined;
    it.scannedBy = it.found ? currentUser.name : undefined;

    const foundCnt = updated.itemsVerified.filter((i: PhysicalVerificationItem) => i.found).length;
    const missingCnt = updated.itemsVerified.length - foundCnt;
    updated.totalFound = foundCnt;
    updated.totalMissing = missingCnt;

    setActiveVerification(updated);
    setVerifications(verifications.map((v) => (v.id === updated.id ? updated : v)));
    toast.success(
      `${it.assetTag} marked as ${it.found ? "FOUND & VERIFIED" : "MISSING / NOT FOUND"}`,
    );
  };

  const handleDownloadReport = () => {
    if (!activeVerification) return;
    const text = `=======================================================\nEDUNITE2SERVE IMS - ANNUAL ASSET PHYSICAL VERIFICATION (F40)\n=======================================================\nREFERENCE:         ${activeVerification.reference}\nYEAR:              ${activeVerification.year}\nLOCATION:          ${activeVerification.location}\nVERIFIER:          ${activeVerification.leadVerifier}\nTOTAL REGISTERED:  ${activeVerification.totalExpected}\nASSETS FOUND:      ${activeVerification.totalFound}\nASSETS MISSING:    ${activeVerification.totalMissing}\nUNREGISTERED FOUND:${activeVerification.unregisteredAssetsFound.length}\nSTATUS:            ${activeVerification.status}\n\nITEMS BREAKDOWN:\n${activeVerification.itemsVerified
      .map(
        (i: PhysicalVerificationItem) =>
          `[${i.found ? "FOUND" : "MISSING"}] ${i.assetTag} - ${i.description} | Location: ${i.expectedLocation}${i.notes ? ` | Note: ${i.notes}` : ""}`,
      )
      .join(
        "\n",
      )}\n\nUNREGISTERED ASSETS DETECTED ON PREMISES:\n${activeVerification.unregisteredAssetsFound
      .map(
        (u: UnregisteredAssetFound) =>
          `* ${u.description} (${u.temporaryTag}) - Found in ${u.locationFound} by ${u.identifiedBy}`,
      )
      .join(
        "\n",
      )}\n\nDEPRECIATION ROLLFORWARD SCHEDULE:\nOpening Gross Cost:            ${activeVerification.currency} ${activeVerification.openingGrossCost.toLocaleString()}\n+ Additions:                   ${activeVerification.currency} ${activeVerification.additionsCost.toLocaleString()}\n- Disposals:                   ${activeVerification.currency} ${activeVerification.disposalsCost.toLocaleString()}\n= Closing Gross Cost:          ${activeVerification.currency} ${activeVerification.closingGrossCost.toLocaleString()}\n\nOpening Accum. Depreciation:   ${activeVerification.currency} ${activeVerification.openingAccumulatedDepreciation.toLocaleString()}\n+ Period Depreciation Charge:  ${activeVerification.currency} ${activeVerification.depreciationChargePeriod.toLocaleString()}\n- Disposals Accum Depr Rev:    ${activeVerification.currency} ${activeVerification.disposalsAccumulatedDepreciation.toLocaleString()}\n= Closing Accum. Depreciation: ${activeVerification.currency} ${activeVerification.closingAccumulatedDepreciation.toLocaleString()}\n\nCLOSING NET BOOK VALUE (NBV):  ${activeVerification.currency} ${activeVerification.netBookValue.toLocaleString()}\n=======================================================`;
    downloadTextDocument(`${activeVerification.reference}-Verification.txt`, text);
    toast.success(`Downloaded F40 Verification Report`);
  };

  const filteredVerifications = filterByEntity(verifications);

  return (
    <div className="space-y-4">
      <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-emerald-900 dark:text-emerald-300">
            Physical Asset Count & Audit Reconciliation (F40):
          </span>{" "}
          Physical audit counts track assets found in register, assets missing/unaccounted, and
          unregistered assets located on premises. Automated depreciation rollforwards reconcile
          gross book cost, additions, disposals, accumulated depreciation and Net Book Value (NBV).
        </div>
      </div>

      {activeVerification && (
        <div className="p-4 bg-card border border-border rounded-xl space-y-4">
          <div className="flex flex-wrap justify-between items-center border-b border-border/60 pb-3 gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                  F40
                </span>
                <span className="font-bold text-foreground text-sm">
                  {activeVerification.reference} — {activeVerification.location} (
                  {activeVerification.year})
                </span>
                <span className="px-2 py-0.5 bg-muted rounded text-[11px] font-semibold text-foreground">
                  {activeVerification.status}
                </span>
              </div>
              <div className="text-[11px] text-muted-foreground mt-0.5">
                Lead Verifier: {activeVerification.leadVerifier} · Conducted:{" "}
                {activeVerification.verificationDate}
              </div>
            </div>

            <button
              onClick={handleDownloadReport}
              className="px-3 py-1.5 bg-muted hover:bg-muted/80 text-foreground font-semibold rounded flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-primary" /> Export Audit Schedule
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="p-3 bg-muted/30 rounded-lg border border-border/60">
              <div className="text-xl font-extrabold text-foreground">
                {activeVerification.totalExpected}
              </div>
              <div className="text-[11px] text-muted-foreground">In Asset Register</div>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
              <div className="text-xl font-extrabold text-emerald-600">
                {activeVerification.totalFound}
              </div>
              <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
                Scanned & Found
              </div>
            </div>
            <div className="p-3 bg-destructive/10 rounded-lg border border-destructive/20">
              <div className="text-xl font-extrabold text-destructive">
                {activeVerification.totalMissing}
              </div>
              <div className="text-[11px] text-destructive font-semibold">Missing (Variance)</div>
            </div>
            <div className="p-3 bg-amber-500/10 rounded-lg border border-amber-500/20">
              <div className="text-xl font-extrabold text-amber-600">
                {activeVerification.unregisteredAssetsFound.length}
              </div>
              <div className="text-[11px] text-amber-800 dark:text-amber-300 font-semibold">
                Found but Not in Register
              </div>
            </div>
          </div>

          {/* Verification items scan table */}
          <div className="space-y-2">
            <span className="font-semibold text-foreground text-xs block">
              Asset Scanning & Tick-off Roster:
            </span>
            <div className="divide-y divide-border border border-border rounded-lg overflow-hidden bg-card">
              {activeVerification.itemsVerified.map(
                (item: PhysicalVerificationItem, idx: number) => (
                  <div
                    key={item.assetId}
                    className="p-3 flex flex-wrap justify-between items-center gap-2 hover:bg-muted/20"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleToggleScanned(idx)}
                        className={`w-6 h-6 rounded flex items-center justify-center transition-colors ${
                          item.found
                            ? "bg-emerald-600 text-white"
                            : "border border-border bg-background hover:bg-muted text-transparent"
                        }`}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-primary">{item.assetTag}</span>
                          <span className="font-medium text-foreground">{item.description}</span>
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          Location: <span className="text-foreground">{item.expectedLocation}</span>
                          {item.scannedAt && ` · Verified at ${item.scannedAt}`}
                          {item.notes && (
                            <span className="text-destructive font-semibold ml-2">
                              ({item.notes})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        item.found
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "bg-destructive/10 text-destructive"
                      }`}
                    >
                      {item.found ? "Found on Site" : "Missing / Unverified"}
                    </span>
                  </div>
                ),
              )}
            </div>
          </div>

          {/* Unregistered items found */}
          {activeVerification.unregisteredAssetsFound.length > 0 && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg space-y-1.5">
              <span className="font-bold text-amber-900 dark:text-amber-300 block flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Discrepancy: Assets Located on Premises
                Not Yet in Register
              </span>
              <div className="text-[11px] space-y-1">
                {activeVerification.unregisteredAssetsFound.map(
                  (u: UnregisteredAssetFound, i: number) => (
                    <div key={i} className="text-muted-foreground">
                      • <span className="font-semibold text-foreground">{u.description}</span> (Temp
                      Tag: {u.temporaryTag}) — found in {u.locationFound} by {u.identifiedBy}.
                      Estimated condition: {u.estimatedCondition}
                    </div>
                  ),
                )}
              </div>
            </div>
          )}

          {/* Depreciation Rollforward Schedule (F40 requirement) */}
          <div className="space-y-3 pt-3 border-t border-border">
            <div className="flex justify-between items-center border-b border-border pb-2">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-primary" />
                <span className="font-bold text-foreground">
                  Fixed Asset & Accumulated Depreciation Roll-forward ({activeVerification.year})
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground font-mono">
                Method: {activeVerification.depreciationMethod} | Useful Life:{" "}
                {activeVerification.usefulLifeYears}y
              </span>
            </div>

            <div className="p-4 bg-muted/20 border border-border/60 rounded-xl space-y-3">
              <div className="flex justify-between items-center border-b border-border/60 pb-2">
                <div>
                  <span className="font-bold text-foreground text-sm">
                    Combined Asset Ledger Reconciliation
                  </span>
                  <div className="text-[11px] text-muted-foreground">
                    {activeVerification.reconciliationNotes}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-muted-foreground block">
                    Closing Net Book Value (NBV)
                  </span>
                  <span className="font-mono font-extrabold text-base text-emerald-600">
                    {activeVerification.currency} {activeVerification.netBookValue.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Schedule Formulas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                {/* Gross Cost Rollforward: opening cost + additions - disposals = closing cost */}
                <div className="p-3 bg-card rounded-lg space-y-1.5 border border-border/60">
                  <span className="font-bold text-foreground block border-b border-border/40 pb-1">
                    Gross Historical Cost Roll-forward
                  </span>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Opening Gross Cost:</span>
                    <span className="font-mono font-medium">
                      {activeVerification.currency}{" "}
                      {activeVerification.openingGrossCost.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-600">
                    <span>+ Additions (F27 Capitalized):</span>
                    <span className="font-mono font-medium">
                      +{activeVerification.currency}{" "}
                      {activeVerification.additionsCost.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-destructive">
                    <span>- Disposals (F29):</span>
                    <span className="font-mono font-medium">
                      -{activeVerification.currency}{" "}
                      {activeVerification.disposalsCost.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-foreground border-t border-border/40 pt-1">
                    <span>= Closing Gross Cost:</span>
                    <span className="font-mono">
                      {activeVerification.currency}{" "}
                      {activeVerification.closingGrossCost.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Accumulated Depreciation Rollforward */}
                <div className="p-3 bg-card rounded-lg space-y-1.5 border border-border/60">
                  <span className="font-bold text-foreground block border-b border-border/40 pb-1">
                    Accumulated Depreciation Roll-forward
                  </span>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Opening Accumulated Depr:</span>
                    <span className="font-mono font-medium">
                      {activeVerification.currency}{" "}
                      {activeVerification.openingAccumulatedDepreciation.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-amber-600">
                    <span>+ Current Year Depreciation Charge:</span>
                    <span className="font-mono font-medium">
                      +{activeVerification.currency}{" "}
                      {activeVerification.depreciationChargePeriod.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-600">
                    <span>- Disposals Depreciation Reversal:</span>
                    <span className="font-mono font-medium">
                      -{activeVerification.currency}{" "}
                      {activeVerification.disposalsAccumulatedDepreciation.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-foreground border-t border-border/40 pt-1">
                    <span>= Closing Accum Depr:</span>
                    <span className="font-mono">
                      {activeVerification.currency}{" "}
                      {activeVerification.closingAccumulatedDepreciation.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

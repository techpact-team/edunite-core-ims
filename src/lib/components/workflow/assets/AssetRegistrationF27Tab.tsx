import React, { useState } from "react";
import { useIMS } from "../../../ims-context";
import { LegalEntityId } from "../../../types/master-workflow";
import {
  AssetRegistrationF27,
  AssetCondition,
  AssetCategory,
  AssetSettingsConfig,
} from "../../../types/assets-extended";
import { Server, QrCode, Plus, Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { downloadTextDocument } from "../../../file-utils";

interface Props {
  selectedEntity: LegalEntityId | "ALL";
  registrations: AssetRegistrationF27[];
  setRegistrations: React.Dispatch<React.SetStateAction<AssetRegistrationF27[]>>;
  settings: AssetSettingsConfig;
}

export function AssetRegistrationF27Tab({
  selectedEntity,
  registrations,
  setRegistrations,
  settings,
}: Props) {
  const { currentUser } = useIMS();
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    entityId: (selectedEntity === "ALL" ? "E2S-MW" : selectedEntity) as LegalEntityId,
    description: "",
    category: "IT Hardware" as AssetCategory,
    purchaseCost: 850000,
    currency: "MWK" as "MWK" | "USD",
    purchaseDate: new Date().toISOString().substring(0, 10),
    purchaseRecordRef: "E2S-MW-F01-2025-001",
    serialNumber: "",
    location: "Lilongwe Head Office",
    custodianName: currentUser.name,
    condition: "Brand New" as AssetCondition,
    grantCode: "GNT-DANIDA-2024-01",
    donorOwnershipTerms: "Edunite2Serve" as const,
  });

  const filterByEntity = <T extends { entityId: LegalEntityId }>(list: T[]): T[] => {
    if (selectedEntity === "ALL") return list;
    return list.filter((item) => item.entityId === selectedEntity);
  };

  const isCapitalizedCheck = (cost: number, currency: "MWK" | "USD") => {
    const thresh =
      currency === "MWK"
        ? settings.capitalizationThresholdMWK
        : settings.capitalizationThresholdUSD;
    return cost >= thresh;
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const isCap = isCapitalizedCheck(form.purchaseCost, form.currency);
    const tag = `E2S-AST-${String(registrations.length + 101).padStart(4, "0")}`;

    const newAsset: AssetRegistrationF27 = {
      id: `ast-${Date.now()}`,
      reference: `${form.entityId}-F27-2025-00${registrations.length + 1}`,
      assetTag: tag,
      entityId: form.entityId,
      description: form.description,
      category: form.category,
      purchaseCost: Number(form.purchaseCost),
      currency: form.currency,
      isCapitalized: isCap,
      purchaseDate: form.purchaseDate,
      purchaseRecordRef: form.purchaseRecordRef,
      location: form.location,
      custodianId: currentUser.employeeId,
      custodianName: form.custodianName,
      condition: form.condition,
      donorOwnershipTerms: form.donorOwnershipTerms,
      qrCodeLabel: `QR-${tag}-${form.currency}`,
      status: "Approved",
      signOff: {
        preparedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
        },
      },
      createdAt: new Date().toISOString().substring(0, 10),
      ...(form.serialNumber.trim() ? { serialNumber: form.serialNumber.trim() } : {}),
      ...(form.grantCode.trim() ? { grantCode: form.grantCode.trim() } : {}),
    };

    setRegistrations([newAsset, ...registrations]);
    setShowModal(false);

    if (!isCap) {
      toast.warning(
        `Item cost (${form.currency} ${form.purchaseCost.toLocaleString()}) is below the capitalization threshold (${form.currency} ${settings.capitalizationThresholdMWK.toLocaleString()}). Recorded as direct operational expense under F27 low-value tracking.`,
      );
    } else {
      toast.success(
        `Asset ${newAsset.assetTag} registered successfully! Unique QR label generated.`,
      );
    }
  };

  const handlePrintQR = (a: AssetRegistrationF27) => {
    const text = `=========================================\nEDUNITE2SERVE IMS - ASSET IDENTIFICATION TAG\n=========================================\nASSET TAG:   ${a.assetTag}\nREF:         ${a.reference}\nDESCRIPTION: ${a.description}\nSERIAL NO:   ${a.serialNumber || "N/A"}\nPURCHASE:    ${a.currency} ${a.purchaseCost.toLocaleString()} (${a.purchaseDate})\nCAPITALIZED: ${a.isCapitalized ? "YES (Fixed Asset Ledger)" : "NO (Expensed)"}\nCUSTODIAN:   ${a.custodianName}\nLOCATION:    ${a.location}\nGRANT:       ${a.grantCode || "Core Operations"}\nDONOR TERMS: ${a.donorOwnershipTerms}\nBARCODE/QR:  ||||||||||||||||||||||||||||||||\n             [ ${a.qrCodeLabel} ]\n=========================================`;
    downloadTextDocument(`${a.assetTag}-QR-Label.txt`, text);
    toast.success(`Downloaded QR & Barcode Label for ${a.assetTag}`);
  };

  const filtered = filterByEntity(registrations).filter(
    (r) =>
      r.assetTag.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.custodianName.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-blue-900 dark:text-blue-300">
            Capitalization Policy & QR Labeling (F27):
          </span>{" "}
          Items costing ≥ MWK {settings.capitalizationThresholdMWK.toLocaleString()} (or $
          {settings.capitalizationThresholdUSD}) are capitalized to the Fixed Asset Ledger. Items
          below this ceiling are treated as direct operational expenses. Every asset receives a
          unique QR label linking to purchase evidence and donor ownership mandates.
        </div>
      </div>

      <div className="flex justify-between items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by asset tag, description, custodian, serial number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-2 bg-card border border-border rounded-lg text-xs"
          />
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-3.5 py-2 bg-primary text-primary-foreground font-semibold rounded-lg shadow-xs flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Register Asset (F27)
        </button>
      </div>

      <div className="grid gap-3">
        {filtered.map((a) => (
          <div key={a.id} className="p-4 bg-card border border-border rounded-xl space-y-3">
            <div className="flex flex-wrap justify-between items-start border-b border-border/60 pb-2.5 gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded text-sm">
                    {a.assetTag}
                  </span>
                  <span className="font-semibold text-foreground text-sm">{a.description}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                      a.isCapitalized
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {a.isCapitalized ? "Capitalized Fixed Asset" : "Direct Expense (< Thresh)"}
                  </span>
                </div>
                <div className="text-muted-foreground text-[11px]">
                  Ref: {a.reference} · Cat: {a.category} · Serial: {a.serialNumber || "None"}
                </div>
              </div>

              <div className="text-right">
                <div className="font-mono font-extrabold text-sm text-foreground">
                  {a.currency} {a.purchaseCost.toLocaleString()}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Purchased: {a.purchaseDate}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-muted-foreground text-[11px]">
              <div>
                <span className="text-foreground font-semibold block">Location:</span>{" "}
                {a.location}
              </div>
              <div>
                <span className="text-foreground font-semibold block">Custodian:</span>{" "}
                {a.custodianName}
              </div>
              <div>
                <span className="text-foreground font-semibold block">Condition:</span>{" "}
                <span className="font-medium text-foreground">{a.condition}</span>
              </div>
              <div>
                <span className="text-foreground font-semibold block">Donor Ownership:</span>{" "}
                <span className="font-mono text-primary font-bold">
                  {a.grantCode || "Core Funds"}
                </span>{" "}
                ({a.donorOwnershipTerms})
              </div>
            </div>

            <div className="flex flex-wrap justify-between items-center pt-2.5 border-t border-border gap-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePrintQR(a)}
                  className="px-2.5 py-1 bg-muted hover:bg-muted/80 text-foreground font-semibold rounded flex items-center gap-1.5 transition-colors"
                  title="Download printable QR and barcode tag"
                >
                  <QrCode className="w-3.5 h-3.5 text-primary" /> Print QR Label
                </button>
                <span className="font-mono text-[10px] text-muted-foreground bg-muted/40 px-2 py-0.5 rounded">
                  Linked: {a.purchaseRecordRef}
                </span>
              </div>

              <div className="text-[11px] text-muted-foreground">
                Prepared by: <span className="text-foreground">{a.signOff.preparedBy?.name}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl max-w-lg w-full p-4 space-y-3">
            <h4 className="font-bold text-sm text-foreground">
              Register New Fixed Asset / Equipment (F27)
            </h4>
            <form onSubmit={handleCreate} className="space-y-2.5">
              <div>
                <label className="text-muted-foreground block mb-0.5">Asset Description *</label>
                <input
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="e.g. Dell Latitude 5540 Core i7 Laptop"
                  className="w-full p-2 border border-border rounded bg-background"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground block mb-0.5">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as AssetCategory })
                    }
                    className="w-full p-2 border border-border rounded bg-background"
                  >
                    <option value="IT Hardware">IT Hardware</option>
                    <option value="Vehicles">Vehicles</option>
                    <option value="Office Furniture">Office Furniture</option>
                    <option value="Machinery & Power">Machinery & Power</option>
                    <option value="Medical & Educational">Medical & Educational</option>
                    <option value="Field Equipment">Field Equipment</option>
                  </select>
                </div>
                <div>
                  <label className="text-muted-foreground block mb-0.5">Condition *</label>
                  <select
                    value={form.condition}
                    onChange={(e) =>
                      setForm({ ...form, condition: e.target.value as AssetCondition })
                    }
                    className="w-full p-2 border border-border rounded bg-background"
                  >
                    <option value="Brand New">Brand New</option>
                    <option value="Good Working">Good Working</option>
                    <option value="Fair">Fair</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground block mb-0.5">Purchase Cost *</label>
                  <input
                    type="number"
                    required
                    value={form.purchaseCost}
                    onChange={(e) => setForm({ ...form, purchaseCost: Number(e.target.value) })}
                    className="w-full p-2 border border-border rounded bg-background font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground block mb-0.5">Currency</label>
                  <select
                    value={form.currency}
                    onChange={(e) =>
                      setForm({ ...form, currency: e.target.value as "MWK" | "USD" })
                    }
                    className="w-full p-2 border border-border rounded bg-background"
                  >
                    <option value="MWK">MWK</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground block mb-0.5">
                    Purchase Record Reference *
                  </label>
                  <input
                    required
                    value={form.purchaseRecordRef}
                    onChange={(e) => setForm({ ...form, purchaseRecordRef: e.target.value })}
                    placeholder="e.g. E2S-MW-F01-2025-0012"
                    className="w-full p-2 border border-border rounded bg-background font-mono"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground block mb-0.5">Serial Number</label>
                  <input
                    value={form.serialNumber}
                    onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                    placeholder="e.g. SN-88219"
                    className="w-full p-2 border border-border rounded bg-background font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground block mb-0.5">Physical Location *</label>
                  <input
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full p-2 border border-border rounded bg-background"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground block mb-0.5">Grant Code</label>
                  <input
                    value={form.grantCode}
                    onChange={(e) => setForm({ ...form, grantCode: e.target.value })}
                    placeholder="e.g. GNT-DANIDA-2024-01"
                    className="w-full p-2 border border-border rounded bg-background font-mono"
                  />
                </div>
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
                  className="px-3.5 py-1.5 bg-primary text-primary-foreground font-semibold rounded"
                >
                  Register & Generate QR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

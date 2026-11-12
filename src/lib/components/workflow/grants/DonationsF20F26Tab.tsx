import React, { useState } from "react";
import { usePersistedState } from "../../../use-persisted-state";
import { useIMS } from "../../../ims-context";
import { LegalEntityId } from "../../../types/master-workflow";
import { INITIAL_DONATIONS_F20, INITIAL_IN_KIND_F26 } from "../../../data/grants-extended-records";
import { DonationReceiptF20, InKindDonationF26 } from "../../../types/grants-extended";
import { Heart, Gift, Plus, ShieldCheck, Download, FileText } from "lucide-react";
import { toast } from "sonner";
import { downloadTextDocument } from "../../../file-utils";

export function DonationsF20F26Tab({ selectedEntity }: { selectedEntity: LegalEntityId | "ALL" }) {
  const { currentUser } = useIMS();
  const [subTab, setSubTab] = useState<"f20" | "f26">("f20");
  const [donations, setDonations] = usePersistedState<DonationReceiptF20[]>(
    "donationsF20",
    INITIAL_DONATIONS_F20,
  );
  const [inKind, setInKind] = usePersistedState<InKindDonationF26[]>(
    "inKindDonations",
    INITIAL_IN_KIND_F26,
  );
  const [showF20Modal, setShowF20Modal] = useState(false);

  const [f20Form, setF20Form] = useState({
    entityId: (selectedEntity === "ALL" ? "E2S-MW" : selectedEntity) as LegalEntityId,
    donorName: "",
    donorEmail: "",
    amount: 1000000,
    currency: "MWK" as "MWK" | "USD",
    receivedDate: new Date().toISOString().substring(0, 10),
    bankAccountId: "acc-01",
    paymentMethod: "Bank Wire" as const,
    purposeDescription: "",
    grantRestrictionCode: "",
  });

  const isFinanceManagement =
    currentUser.role === "management_finance" ||
    currentUser.role === "executive_director" ||
    currentUser.role === "system_admin";

  const filterByEntity = <T extends { entityId: LegalEntityId }>(list: T[]): T[] => {
    if (selectedEntity === "ALL") return list;
    return list.filter((item) => item.entityId === selectedEntity);
  };

  const toggleIncomeRecognition = (id: string, currentlyRecognized: boolean) => {
    if (!isFinanceManagement) {
      toast.error("Segregation of duties: Only Finance Management can set 'Recognized as Income'!");
      return;
    }
    setDonations(
      donations.map((d) => {
        if (d.id === id) {
          const next = !currentlyRecognized;
          return {
            ...d,
            recognizedAsIncome: next,
            recognizedBy: `${currentUser.name} (${currentUser.role})`,
            recognizedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
            recognitionNotes: next
              ? "Verified against donor conditions; recognized as revenue"
              : "Held in deferred grant liability",
            status: next ? "Approved" : "In Review",
          };
        }
        return d;
      }),
    );
    toast.success(
      !currentlyRecognized
        ? "Donation recognized as income."
        : "Reclassified to deferred liability.",
    );
  };

  const handleDownloadAck = (d: DonationReceiptF20) => {
    const text = `EDUNITE2SERVE IMS - DONATION ACKNOWLEDGMENT (F20)\nRef: ${d.reference}\nDonor: ${d.donorName}\nAmount: ${d.currency} ${d.amount.toLocaleString()}\nDate: ${d.receivedDate}\nRecognized as Income: ${d.recognizedAsIncome ? "YES (Finance Management Approved)" : "NO (Deferred Liability)"}\nPurpose: ${d.purposeDescription}\nPrepared by: ${d.signOff.preparedBy?.name || "System"}`;
    downloadTextDocument(`${d.reference}-Ack.txt`, text);
    toast.success(`Downloaded acknowledgment for ${d.donorName}`);
  };

  const handleCreateF20 = (e: React.FormEvent) => {
    e.preventDefault();
    const newDon: DonationReceiptF20 = {
      id: `don-${Date.now()}`,
      reference: `${f20Form.entityId}-F20-2025-00${donations.length + 1}`,
      entityId: f20Form.entityId,
      donorName: f20Form.donorName,
      donorEmail: f20Form.donorEmail,
      amount: Number(f20Form.amount),
      currency: f20Form.currency,
      receivedDate: f20Form.receivedDate,
      bankAccountId: f20Form.bankAccountId,
      paymentMethod: f20Form.paymentMethod,
      purposeDescription: f20Form.purposeDescription,
      grantRestrictionCode: f20Form.grantRestrictionCode || undefined,
      recognizedAsIncome: false,
      acknowledgementPdfGenerated: true,
      acknowledgementIssuedAt: new Date().toISOString().substring(0, 10),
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
    setDonations([newDon, ...donations]);
    setShowF20Modal(false);
    toast.success(`Donation ${newDon.reference} logged. Income recognition pending.`);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex justify-between items-center border-b border-border pb-2">
        <div className="flex gap-2">
          <button
            onClick={() => setSubTab("f20")}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
              subTab === "f20"
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted"
            }`}
          >
            <Heart className="w-3.5 h-3.5" /> Donations (F20)
          </button>
          <button
            onClick={() => setSubTab("f26")}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
              subTab === "f26"
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted"
            }`}
          >
            <Gift className="w-3.5 h-3.5" /> In-Kind Donations (F26)
          </button>
        </div>
        {subTab === "f20" && (
          <button
            onClick={() => setShowF20Modal(true)}
            className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Record Donation (F20)
          </button>
        )}
      </div>

      {subTab === "f20" ? (
        <div className="space-y-3">
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-amber-900 dark:text-amber-300">
                Revenue Recognition Control:
              </span>{" "}
              Cash received is NOT automatically income. Only Finance Management can set
              &quot;Recognized as Income: Yes&quot;.
            </div>
          </div>
          <div className="grid gap-3">
            {filterByEntity(donations).map((d) => (
              <div key={d.id} className="p-4 bg-card border border-border rounded-xl space-y-2.5">
                <div className="flex justify-between items-center border-b border-border/60 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                      F20
                    </span>
                    <span className="font-semibold text-foreground">{d.reference}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-foreground">
                      {d.currency} {d.amount.toLocaleString()}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${d.recognizedAsIncome ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/10 text-amber-800 dark:text-amber-300"}`}
                    >
                      {d.recognizedAsIncome ? "Recognized as Income" : "Deferred Liability"}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-muted-foreground">
                  <div>
                    <span className="text-foreground font-medium block">Donor:</span> {d.donorName}
                  </div>
                  <div>
                    <span className="text-foreground font-medium block">Payment Channel:</span>{" "}
                    {d.paymentMethod} ({d.receivedDate})
                  </div>
                  <div>
                    <span className="text-foreground font-medium block">Restriction:</span>{" "}
                    {d.grantRestrictionCode || "Unrestricted"}
                  </div>
                </div>
                <div className="p-2 bg-muted/40 rounded text-muted-foreground">
                  {d.purposeDescription}
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-border">
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleDownloadAck(d)}
                      className="px-2.5 py-1 bg-muted rounded font-semibold text-foreground flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5 text-primary" /> Acknowledgment PDF
                    </button>
                    {isFinanceManagement && (
                      <button
                        onClick={() => toggleIncomeRecognition(d.id, d.recognizedAsIncome)}
                        className={`px-2.5 py-1 rounded font-semibold ${d.recognizedAsIncome ? "bg-amber-100 text-amber-800" : "bg-emerald-600 text-white"}`}
                      >
                        {d.recognizedAsIncome
                          ? "Reclassify to Deferred"
                          : "Set Recognized as Income"}
                      </button>
                    )}
                  </div>
                  <span className="text-muted-foreground text-[11px]">
                    By: {d.signOff.preparedBy?.name}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-3">
          {filterByEntity(inKind).map((ik) => (
            <div key={ik.id} className="p-4 bg-card border border-border rounded-xl space-y-2">
              <div className="flex justify-between items-center border-b border-border/60 pb-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                    F26
                  </span>
                  <span className="font-semibold text-foreground">{ik.reference}</span>
                  <span className="px-2 py-0.5 bg-muted rounded text-[11px]">{ik.category}</span>
                </div>
                <span className="font-bold text-sm text-foreground">
                  {ik.currency} {ik.valuationAmount.toLocaleString()}
                </span>
              </div>
              <div className="text-muted-foreground">
                <span className="text-foreground font-medium">
                  {ik.quantity} {ik.unit}
                </span>{" "}
                · {ik.itemDescription}
              </div>
              <div className="grid grid-cols-2 gap-2 text-muted-foreground text-[11px]">
                <div>Valuation Basis: {ik.valuationBasis}</div>
                <div>Reviewer: {ik.reviewedBy}</div>
              </div>
              <div className="flex items-center gap-1.5 text-primary text-[11px]">
                <FileText className="w-3.5 h-3.5" /> Evidence: {ik.valuationEvidenceFileName}
              </div>
            </div>
          ))}
        </div>
      )}

      {showF20Modal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl max-w-md w-full p-4 space-y-3">
            <h4 className="font-bold text-sm text-foreground">Record Donation Receipt (F20)</h4>
            <form onSubmit={handleCreateF20} className="space-y-2.5">
              <div>
                <label className="text-muted-foreground block mb-0.5">Donor Name *</label>
                <input
                  required
                  value={f20Form.donorName}
                  onChange={(e) => setF20Form({ ...f20Form, donorName: e.target.value })}
                  className="w-full p-2 border border-border rounded bg-background"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground block mb-0.5">Amount *</label>
                  <input
                    type="number"
                    required
                    value={f20Form.amount}
                    onChange={(e) => setF20Form({ ...f20Form, amount: Number(e.target.value) })}
                    className="w-full p-2 border border-border rounded bg-background font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground block mb-0.5">Currency</label>
                  <select
                    value={f20Form.currency}
                    onChange={(e) =>
                      setF20Form({ ...f20Form, currency: e.target.value as "MWK" | "USD" })
                    }
                    className="w-full p-2 border border-border rounded bg-background"
                  >
                    <option value="MWK">MWK</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-muted-foreground block mb-0.5">Purpose Description *</label>
                <textarea
                  required
                  rows={2}
                  value={f20Form.purposeDescription}
                  onChange={(e) => setF20Form({ ...f20Form, purposeDescription: e.target.value })}
                  className="w-full p-2 border border-border rounded bg-background"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowF20Modal(false)}
                  className="px-3 py-1.5 border border-border rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary text-primary-foreground rounded font-semibold"
                >
                  Save Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

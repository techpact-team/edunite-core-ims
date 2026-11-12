import React, { useState } from "react";
import { LegalEntityId } from "../../../types/master-workflow";
import { BankRegisterView } from "./BankRegisterView";
import { BankRecAndFXView } from "./BankRecAndFXView";
import { Building2, FileSpreadsheet } from "lucide-react";

export function BankAndReconciliationView({
  selectedEntity,
}: {
  selectedEntity: LegalEntityId | "ALL";
}) {
  const [activeSection, setActiveSection] = useState<"accounts-signatories" | "recon-fx">(
    "accounts-signatories",
  );

  return (
    <div className="space-y-4">
      <div className="flex gap-2 border-b border-border pb-2 text-xs font-semibold">
        <button
          onClick={() => setActiveSection("accounts-signatories")}
          className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
            activeSection === "accounts-signatories"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <Building2 className="w-3.5 h-3.5" /> Accounts & Signatories (F38, F17)
        </button>
        <button
          onClick={() => setActiveSection("recon-fx")}
          className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
            activeSection === "recon-fx"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" /> Monthly Bank Recon & FX (F16, F18)
        </button>
      </div>

      {activeSection === "accounts-signatories" ? (
        <BankRegisterView selectedEntity={selectedEntity} />
      ) : (
        <BankRecAndFXView selectedEntity={selectedEntity} />
      )}
    </div>
  );
}

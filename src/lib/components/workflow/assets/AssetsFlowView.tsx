import React, { useState } from "react";
import { usePersistedState } from "../../../use-persisted-state";
import { LegalEntityId } from "../../../types/master-workflow";
import {
  AssetRegistrationF27,
  AssetAssignmentF28,
  AssetDisposalF29,
  AssetVerificationF40,
  AssetSettingsConfig,
} from "../../../types/assets-extended";
import {
  DEFAULT_ASSET_SETTINGS,
  INITIAL_ASSET_REGISTRATIONS_F27,
  INITIAL_ASSET_ASSIGNMENTS_F28,
  INITIAL_ASSET_DISPOSALS_F29,
  INITIAL_ASSET_VERIFICATIONS_F40,
} from "../../../data/assets-extended-records";
import { AssetRegistrationF27Tab } from "./AssetRegistrationF27Tab";
import { AssetAssignmentAndDisposalTab } from "./AssetAssignmentAndDisposalTab";
import { AnnualVerificationF40Tab } from "./AnnualVerificationF40Tab";
import { Server, UserCheck, Trash2, ClipboardList, ShieldCheck } from "lucide-react";

export type AssetSubTab = "f27" | "f28" | "f29" | "f40";

interface Props {
  selectedEntity?: LegalEntityId | "ALL";
}

export function AssetsFlowView({ selectedEntity = "ALL" }: Props) {
  const [subTab, setSubTab] = useState<AssetSubTab>("f27");
  const [settings, setSettings] = usePersistedState<AssetSettingsConfig>(
    "assetSettings",
    DEFAULT_ASSET_SETTINGS,
  );
  const [registrations, setRegistrations] = usePersistedState<AssetRegistrationF27[]>(
    "assetRegistrations",
    INITIAL_ASSET_REGISTRATIONS_F27,
  );
  const [assignments, setAssignments] = usePersistedState<AssetAssignmentF28[]>(
    "assetAssignments",
    INITIAL_ASSET_ASSIGNMENTS_F28,
  );
  const [disposals, setDisposals] = usePersistedState<AssetDisposalF29[]>(
    "assetDisposals",
    INITIAL_ASSET_DISPOSALS_F29,
  );
  const [verifications, setVerifications] = usePersistedState<AssetVerificationF40[]>(
    "assetVerifications",
    INITIAL_ASSET_VERIFICATIONS_F40,
  );

  const tabs: { id: AssetSubTab; label: string; icon: typeof Server }[] = [
    { id: "f27", label: "Asset Registration & QR (F27)", icon: Server },
    { id: "f28", label: "Assignment & Return (F28)", icon: UserCheck },
    { id: "f29", label: "Disposal & Loss (F29)", icon: Trash2 },
    { id: "f40", label: "Annual Verification & Depr (F40)", icon: ClipboardList },
  ];

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap gap-1.5 border-b border-border pb-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = subTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:bg-muted"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {subTab === "f27" && (
        <AssetRegistrationF27Tab
          selectedEntity={selectedEntity}
          registrations={registrations}
          setRegistrations={setRegistrations}
          settings={settings}
        />
      )}

      {subTab === "f28" && (
        <AssetAssignmentAndDisposalTab
          selectedEntity={selectedEntity}
          assignments={assignments}
          setAssignments={setAssignments}
          disposals={disposals}
          setDisposals={setDisposals}
          registrations={registrations}
          settings={settings}
          mode="f28"
        />
      )}

      {subTab === "f29" && (
        <AssetAssignmentAndDisposalTab
          selectedEntity={selectedEntity}
          assignments={assignments}
          setAssignments={setAssignments}
          disposals={disposals}
          setDisposals={setDisposals}
          registrations={registrations}
          settings={settings}
          mode="f29"
        />
      )}

      {subTab === "f40" && (
        <AnnualVerificationF40Tab
          selectedEntity={selectedEntity}
          verifications={verifications}
          setVerifications={setVerifications}
          registrations={registrations}
          settings={settings}
        />
      )}
    </div>
  );
}

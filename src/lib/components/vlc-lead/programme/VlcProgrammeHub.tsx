/**
 * VlcProgrammeHub — entry point for the VLC programme workspace.
 * Loads the shared workspace once and switches between all programme
 * management sub-views: Programmes, Work Plans, Field Reports, Training,
 * Deliverables, and Performance.
 */
import { useState } from "react";
import { PrimaryButton, SecondaryButton } from "../../ui-primitives";
import { useVlcProgrammeWorkspace } from "./vlcProgrammeData";
import { Notice } from "./vlcProgrammeUi";
import { VlcProgrammes } from "./VlcProgrammes";
import { VlcWorkPlans } from "./VlcWorkPlans";
import { VlcFieldReports } from "./VlcFieldReports";
import { VlcTrainings } from "./VlcTrainings";
import { VlcDeliverables } from "./VlcDeliverables";
import { VlcPerformance } from "./VlcPerformance";

type SubView = "programmes" | "plans" | "reports" | "training" | "deliverables" | "performance";

const SUB_VIEWS: { id: SubView; label: string }[] = [
  { id: "programmes", label: "Programmes & Projects" },
  { id: "plans", label: "Work Plans & Activities" },
  { id: "reports", label: "Field Reports" },
  { id: "training", label: "Training" },
  { id: "deliverables", label: "Deliverables" },
  { id: "performance", label: "Performance" },
];

export function VlcProgrammeHub() {
  const [sub, setSub] = useState<SubView>("programmes");
  const { ws, error, reload } = useVlcProgrammeWorkspace(true);

  if (error) {
    return (
      <div className="space-y-3">
        <Notice tone="error">{error}</Notice>
        <SecondaryButton size="sm" onClick={() => void reload()}>
          Try again
        </SecondaryButton>
      </div>
    );
  }
  if (!ws) {
    return <p className="text-sm text-muted-foreground">Loading programme workspace…</p>;
  }

  return (
    <div className="space-y-5">
      {ws.warnings.map((w) => (
        <Notice key={w} tone="info">
          {w}
        </Notice>
      ))}
      <div className="flex flex-wrap gap-2">
        {SUB_VIEWS.map((s) =>
          sub === s.id ? (
            <PrimaryButton key={s.id} size="sm" onClick={() => setSub(s.id)}>
              {s.label}
            </PrimaryButton>
          ) : (
            <SecondaryButton key={s.id} size="sm" onClick={() => setSub(s.id)}>
              {s.label}
            </SecondaryButton>
          ),
        )}
      </div>
      {sub === "programmes" && <VlcProgrammes ws={ws} reload={reload} />}
      {sub === "plans" && <VlcWorkPlans ws={ws} reload={reload} />}
      {sub === "reports" && <VlcFieldReports ws={ws} reload={reload} />}
      {sub === "training" && <VlcTrainings ws={ws} reload={reload} />}
      {sub === "deliverables" && <VlcDeliverables ws={ws} reload={reload} />}
      {sub === "performance" && <VlcPerformance ws={ws} />}
    </div>
  );
}

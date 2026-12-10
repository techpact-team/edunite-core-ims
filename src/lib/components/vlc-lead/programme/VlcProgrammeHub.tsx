/**
 * VlcProgrammeHub — entry point for the VLC programme workspace.
 * Loads the shared workspace once and switches between Programmes and Work Plans.
 */
import { useState } from "react";
import { PrimaryButton, SecondaryButton } from "../../ui-primitives";
import { useVlcProgrammeWorkspace } from "./vlcProgrammeData";
import { Notice } from "./vlcProgrammeUi";
import { VlcProgrammes } from "./VlcProgrammes";
import { VlcWorkPlans } from "./VlcWorkPlans";

type SubView = "programmes" | "plans";

const SUB_VIEWS: { id: SubView; label: string }[] = [
  { id: "programmes", label: "Programmes & Projects" },
  { id: "plans", label: "Work Plans & Activities" },
];

export function VlcProgrammeHub() {
  const [sub, setSub] = useState<SubView>("programmes");
  const { ws, error, reload } = useVlcProgrammeWorkspace(true);

  if (error) {
    return (
      <div className="space-y-3">
        <Notice tone="error">{error}</Notice>
        <SecondaryButton size="sm" onClick={() => void reload()}>Try again</SecondaryButton>
      </div>
    );
  }
  if (!ws) {
    return <p className="text-sm text-muted-foreground">Loading programme workspace…</p>;
  }

  return (
    <div className="space-y-5">
      {ws.warnings.map((w) => (
        <Notice key={w} tone="info">{w}</Notice>
      ))}
      <div className="flex flex-wrap gap-2">
        {SUB_VIEWS.map((s) =>
          sub === s.id ? (
            <PrimaryButton key={s.id} size="sm" onClick={() => setSub(s.id)}>{s.label}</PrimaryButton>
          ) : (
            <SecondaryButton key={s.id} size="sm" onClick={() => setSub(s.id)}>{s.label}</SecondaryButton>
          ),
        )}
      </div>
      {sub === "programmes" ? (
        <VlcProgrammes ws={ws} reload={reload} />
      ) : (
        <VlcWorkPlans ws={ws} reload={reload} />
      )}
    </div>
  );
}

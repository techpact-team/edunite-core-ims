import React from "react";
import { useIMS } from "../../ims-context";
import {
  ClipboardList,
  ShieldAlert,
  AlertTriangle,
} from "lucide-react";
import {
  ManagementDecision,
  RiskItem,
} from "../../ims-types";
import {
  SectionCard,
  StatusBadge,
  RefChip,
  InfoCallout,
  EmptyState,
} from "../ui-primitives";

export function DecisionsAndRisk() {
  const { state } = useIMS();

  return (
    <div className="space-y-5">
      <SectionCard
        title="Management Decision & Resolution Register"
        description="Board and management meeting decisions, action points and completion tracking"
        icon={ClipboardList}
        bodyClassName="space-y-2"
      >
        {state.decisions.length === 0 ? (
          <EmptyState message="No decisions recorded." />
        ) : (
          state.decisions.map((d: ManagementDecision) => (
            <div
              key={d.id}
              className="p-4 rounded-lg border border-border bg-card space-y-1.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <RefChip>{d.reference}</RefChip>
                <StatusBadge status={d.status} />
              </div>
              <div className="font-bold text-foreground text-sm">{d.title}</div>
              <div className="text-[11px] text-muted-foreground">
                {d.meeting} · Category: {d.category}
              </div>
              <p className="text-foreground text-[11px] leading-snug">{d.description}</p>
              <div className="text-[11px] text-muted-foreground border-t border-border pt-1.5">
                Responsible:{" "}
                <span className="text-foreground font-medium">{d.responsiblePerson}</span> · Due:{" "}
                {d.dueDate} · Logged: {d.createdAt}
              </div>
            </div>
          ))
        )}
      </SectionCard>

      <InfoCallout tone="warning" icon={AlertTriangle}>
        Risk ratings reflect existing controls and mitigation actions. Thresholds are configurable by
        authorised administrators — no organisational risk limits are invented.
      </InfoCallout>

      <SectionCard
        title="Organisational Risk Register"
        description="Strategic, financial, operational, compliance, security and safeguarding risks"
        icon={ShieldAlert}
        bodyClassName="space-y-2"
      >
        {state.risks.map((r: RiskItem) => (
          <div key={r.id} className="p-4 rounded-lg border border-border bg-card space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <RefChip>{r.reference}</RefChip>
              <div className="flex items-center gap-1.5">
                <StatusBadge status={r.rating} />
                <StatusBadge status={r.status} />
              </div>
            </div>
            <div className="text-[11px] text-muted-foreground">
              Category: {r.category} · Owner: {r.owner}
            </div>
            <p className="text-foreground text-[11px] leading-snug">{r.description}</p>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground border-t border-border pt-1.5">
              <div>
                Likelihood:{" "}
                <span className="text-foreground font-medium">{r.likelihood}</span>
              </div>
              <div>
                Impact: <span className="text-foreground font-medium">{r.impact}</span>
              </div>
            </div>
            <div className="text-[11px] text-muted-foreground">
              Existing controls: <span className="text-foreground">{r.existingControls}</span>
            </div>
            <div className="text-[11px] text-muted-foreground">
              Mitigation: <span className="text-foreground">{r.mitigationActions}</span>
            </div>
            <div className="text-[11px] text-muted-foreground">Review date: {r.reviewDate}</div>
          </div>
        ))}
      </SectionCard>
    </div>
  );
}
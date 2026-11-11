import React from "react";
import { useIMS } from "../../ims-context";
import { Target, GitBranch } from "lucide-react";
import {
  StrategicObjective,
  WorkPlanActivity,
} from "../../ims-types";
import {
  SectionCard,
  StatusBadge,
  RefChip,
} from "../ui-primitives";

export function StrategyAndWorkPlans() {
  const { state } = useIMS();

  return (
    <div className="space-y-5">
      <SectionCard
        title="Strategic Objectives & KPIs"
        description="Organisational strategic objectives with target versus actual performance tracking"
        icon={Target}
        bodyClassName="grid grid-cols-1 md:grid-cols-2 gap-3"
      >
        {state.strategicObjectives.map((o: StrategicObjective) => (
          <div key={o.id} className="p-4 rounded-lg border border-border bg-card space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <RefChip>{o.code}</RefChip>
              <StatusBadge status={o.status} />
            </div>
            <div className="font-bold text-foreground text-sm">{o.title}</div>
            <div className="text-[11px] text-muted-foreground">
              Pillar: {o.pillar} · Owner: {o.owner}
            </div>
            <div className="grid grid-cols-3 gap-2 py-2 border-y border-border text-center">
              <div>
                <div className="font-bold text-foreground">{o.kpiTarget}</div>
                <div className="text-[10px] text-muted-foreground">Target</div>
              </div>
              <div>
                <div className="font-bold text-primary">{o.kpiActual}</div>
                <div className="text-[10px] text-muted-foreground">Actual</div>
              </div>
              <div>
                <div className="font-bold text-foreground">{o.progressPct}%</div>
                <div className="text-[10px] text-muted-foreground">Progress</div>
              </div>
            </div>
            <div className="text-[11px] text-muted-foreground">
              KPI: {o.kpi} · Last reviewed: {o.lastReviewedAt}
            </div>
          </div>
        ))}
      </SectionCard>

      <SectionCard
        title="Departmental Work Plans"
        description="Activity schedules, milestones and implementation progress"
        icon={GitBranch}
        bodyClassName="space-y-2"
      >
        {state.workPlans.map((w: WorkPlanActivity) => (
          <div
            key={w.id}
            className="p-3 rounded-lg border border-border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <RefChip>{w.reference}</RefChip>
                <StatusBadge status={w.status} />
              </div>
              <div className="font-semibold text-foreground">{w.activity}</div>
              <div className="text-[11px] text-muted-foreground">
                {w.startDate} → {w.dueDate} · Owner: {w.responsiblePerson} · Milestone: {w.milestone}
              </div>
              {w.notes && (
                <div className="text-[11px] text-muted-foreground italic">{w.notes}</div>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-24 h-1.5 rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-full ${w.progressPct >= 100 ? "bg-emerald-500" : "bg-primary"}`}
                  style={{ width: `${Math.min(w.progressPct, 100)}%` }}
                />
              </div>
              <span className="text-[11px] font-bold text-foreground">{w.progressPct}%</span>
            </div>
          </div>
        ))}
      </SectionCard>
    </div>
  );
}
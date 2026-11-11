import React from "react";
import { useIMS } from "../../ims-context";
import { Target, ClipboardList, Landmark, ShieldAlert, ShieldCheck, Scale } from "lucide-react";
import {
  ManagementDecision,
  StrategicObjective,
  RiskItem,
  SafeguardingReport,
  ComplianceObligation,
} from "../../ims-types";
import { StatCard, SectionCard, StatusBadge, RefChip, InfoCallout } from "../ui-primitives";

export function GovernanceOverview() {
  const { state } = useIMS();

  const openDecisions = state.decisions.filter(
    (d: ManagementDecision) => d.status === "Open" || d.status === "In Progress",
  ).length;
  const overdueDecisions = state.decisions.filter(
    (d: ManagementDecision) => d.status === "Overdue",
  ).length;
  const openRisks = state.risks.filter((r: RiskItem) => r.status !== "Closed").length;
  const highRisks = state.risks.filter(
    (r: RiskItem) => r.rating === "High" || r.rating === "Critical",
  ).length;
  const actionCompliance = state.compliance.filter(
    (c: ComplianceObligation) => c.status === "Action Required" || c.status === "Overdue",
  ).length;
  const activeSafeguarding = state.safeguarding.filter(
    (s: SafeguardingReport) => s.status !== "Resolved" && s.status !== "Escalated to Board",
  ).length;
  const onTrackObjectives = state.strategicObjectives.filter(
    (o: StrategicObjective) => o.status === "On Track",
  ).length;

  return (
    <div className="space-y-5">
      <InfoCallout tone="info" icon={Landmark}>
        Governance overview consolidates board and management decisions, strategic objectives, risk
        posture, compliance obligations and safeguarding cases. Technical administration remains
        separate from formal business approval authority.
      </InfoCallout>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          label="Open Decisions"
          value={openDecisions}
          hint={overdueDecisions > 0 ? `${overdueDecisions} overdue` : "On schedule"}
          icon={ClipboardList}
          tone={overdueDecisions > 0 ? "warning" : "neutral"}
        />
        <StatCard
          label="Open Risks"
          value={openRisks}
          hint={`${highRisks} high/critical`}
          icon={ShieldAlert}
          tone={highRisks > 0 ? "danger" : "neutral"}
        />
        <StatCard
          label="Compliance Actions"
          value={actionCompliance}
          hint="Due / overdue"
          icon={Scale}
          tone={actionCompliance > 0 ? "warning" : "positive"}
        />
        <StatCard
          label="Active Safeguarding"
          value={activeSafeguarding}
          hint="Confidential"
          icon={ShieldCheck}
          tone={activeSafeguarding > 0 ? "danger" : "muted"}
        />
        <StatCard
          label="Strategic Objectives"
          value={state.strategicObjectives.length}
          hint={`${onTrackObjectives} on track`}
          icon={Target}
          tone="review"
        />
        <StatCard
          label="Delegations"
          value={state.delegations.length}
          hint="Pending Board config"
          icon={Landmark}
          tone="muted"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard
          title="Strategic Objectives Snapshot"
          description="Organisational objectives and KPI progress"
          icon={Target}
          bodyClassName="space-y-2"
        >
          {state.strategicObjectives.map((o: StrategicObjective) => (
            <div
              key={o.id}
              className="p-3 rounded-lg border border-border bg-card space-y-1.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <RefChip>{o.code}</RefChip>
                <StatusBadge status={o.status} />
              </div>
              <div className="font-semibold text-foreground">{o.title}</div>
              <div className="text-[11px] text-muted-foreground">
                {o.pillar} · Owner: {o.owner} · Period: {o.period}
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full ${o.progressPct >= 100 ? "bg-emerald-500" : "bg-primary"}`}
                    style={{ width: `${Math.min(o.progressPct, 100)}%` }}
                  />
                </div>
                <span className="text-[11px] font-bold text-foreground">{o.progressPct}%</span>
              </div>
              <div className="text-[11px] text-muted-foreground">
                KPI {o.kpi}: {o.kpiActual} / {o.kpiTarget}
              </div>
            </div>
          ))}
        </SectionCard>

        <SectionCard
          title="Decision & Action Register"
          description="Board resolutions, management decisions and action points"
          icon={ClipboardList}
          bodyClassName="space-y-2"
        >
          {state.decisions.map((d: ManagementDecision) => (
            <div
              key={d.id}
              className="p-3 rounded-lg border border-border bg-card space-y-1 text-xs"
            >
              <div className="flex items-center justify-between">
                <RefChip>{d.reference}</RefChip>
                <StatusBadge status={d.status} />
              </div>
              <div className="font-semibold text-foreground">{d.title}</div>
              <div className="text-[11px] text-muted-foreground">
                {d.meeting} · {d.category} · Owner: {d.responsiblePerson} · Due: {d.dueDate}
              </div>
            </div>
          ))}
        </SectionCard>
      </div>
    </div>
  );
}

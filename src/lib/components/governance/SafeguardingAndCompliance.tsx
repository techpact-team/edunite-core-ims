import React from "react";
import { useIMS } from "../../ims-context";
import { ShieldCheck, Scale } from "lucide-react";
import {
  SafeguardingReport,
  ComplianceObligation,
  COIDeclaration,
  DelegationOfAuthority,
} from "../../ims-types";
import {
  SectionCard,
  StatusBadge,
  RefChip,
  InfoCallout,
  EmptyState,
} from "../ui-primitives";

export function SafeguardingAndCompliance() {
  const { state } = useIMS();

  return (
    <div className="space-y-5">
      <InfoCallout tone="danger" icon={ShieldCheck}>
        Confidential safeguarding, whistleblowing and ethics records. Access is restricted to
        authorised HR and designated management. A person implicated in a complaint cannot control
        its investigation or decision — alternative routes are used where conflicts exist.
      </InfoCallout>

      <SectionCard
        title="Safeguarding & Whistleblowing Cases"
        description="Confidential incident register with conflict-of-interest safeguards"
        icon={ShieldCheck}
        bodyClassName="space-y-2"
      >
        {state.safeguarding.length === 0 ? (
          <EmptyState message="No safeguarding cases recorded." />
        ) : (
          state.safeguarding.map((s: SafeguardingReport) => (
            <div
              key={s.id}
              className="p-4 rounded-lg border border-border bg-card space-y-1.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <RefChip>{s.reference}</RefChip>
                <StatusBadge status={s.status} />
              </div>
              <div className="text-[11px] text-muted-foreground">
                {s.category} · Channel: {s.channel} · Incident: {s.incidentDate}
              </div>
              <p className="text-foreground text-[11px] leading-snug">{s.summary}</p>
              <div className="text-[11px] text-muted-foreground">
                Assigned to:{" "}
                <span className="text-foreground font-medium">{s.assignedTo}</span>
                {s.isImplicatedInChain && (
                  <span className="ml-2 text-red-600 font-semibold">
                    ⚠ Conflict flagged — alternative route{" "}
                    {s.alternativeRouteUsed ? "used" : "required"}
                  </span>
                )}
              </div>
              {s.resolutionNotes && (
                <div className="text-[11px] text-muted-foreground border-t border-border pt-1.5">
                  Resolution: <span className="text-foreground">{s.resolutionNotes}</span>
                </div>
              )}
            </div>
          ))
        )}
      </SectionCard>

      <InfoCallout tone="info" icon={Scale}>
        Compliance obligations track legal, regulatory, donor and contractual requirements.
        Obligations are maintained by authorised staff — the system does not assume or invent
        statutory duties.
      </InfoCallout>

      <SectionCard
        title="Compliance & Regulatory Obligations Register"
        description="Statutory, donor, employment, contractual and regulatory obligations with deadlines"
        icon={Scale}
        bodyClassName="space-y-2"
      >
        {state.compliance.map((c: ComplianceObligation) => (
          <div key={c.id} className="p-3 rounded-lg border border-border bg-card space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <RefChip>{c.reference}</RefChip>
              <StatusBadge status={c.status} />
            </div>
            <div className="font-semibold text-foreground">{c.obligation}</div>
            <div className="text-[11px] text-muted-foreground">
              {c.authority} · Category: {c.category} · Due: {c.dueDate}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Responsible:{" "}
              <span className="text-foreground font-medium">{c.responsiblePerson}</span>
              {c.evidenceRef && <> · Evidence: {c.evidenceRef}</>}
            </div>
          </div>
        ))}
      </SectionCard>

      <SectionCard
        title="Conflict-of-Interest Declarations"
        description="Declared interests, mitigating actions and review status"
        icon={Scale}
        bodyClassName="space-y-2"
      >
        {state.coiDeclarations.map((c: COIDeclaration) => (
          <div
            key={c.id}
            className="p-4 rounded-lg border border-border bg-card space-y-1.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <RefChip>{c.reference}</RefChip>
              <StatusBadge status={c.status} />
            </div>
            <div className="font-semibold text-foreground">
              {c.declarantName} · {c.declarantRole.replace(/_/g, " ")}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Related activity: {c.relatedActivity}
            </div>
            <p className="text-foreground text-[11px] leading-snug">{c.natureOfInterest}</p>
            <div className="text-[11px] text-muted-foreground border-t border-border pt-1.5">
              Mitigating action:{" "}
              <span className="text-foreground">{c.mitigatingAction}</span> · Declared:{" "}
              {c.declaredAt}
            </div>
          </div>
        ))}
      </SectionCard>

      <SectionCard
        title="Delegation of Authority Register"
        description="Formal delegations of financial and operational authority — pending Board configuration until formally approved"
        icon={Scale}
        bodyClassName="space-y-2"
      >
        {state.delegations.map((d: DelegationOfAuthority) => (
          <div
            key={d.id}
            className="p-4 rounded-lg border border-border bg-card space-y-1.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <RefChip>{d.reference}</RefChip>
              <StatusBadge status={d.status} />
            </div>
            <div className="font-semibold text-foreground">
              {d.delegateeName} · {d.delegateeRole.replace(/_/g, " ")}
            </div>
            <div className="text-[11px] text-muted-foreground">{d.authorityScope}</div>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground border-t border-border pt-1.5">
              <div>
                Limit:{" "}
                <span className="text-foreground font-medium">
                  {d.approvalLimitAmount !== null
                    ? `${d.approvalLimitCurrency} ${d.approvalLimitAmount.toLocaleString()}`
                    : "Pending Board configuration"}
                </span>
              </div>
              <div>Effective: {d.effectiveDate}</div>
              <div>Review: {d.reviewDate}</div>
              <div>Approved by: {d.approvedBy}</div>
            </div>
          </div>
        ))}
      </SectionCard>
    </div>
  );
}
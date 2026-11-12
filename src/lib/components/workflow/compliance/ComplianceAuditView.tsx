import React, { useState } from "react";
import { useIMS } from "../../../ims-context";
import { PageHeader, SubTabs, InfoCallout } from "../../ui-primitives";
import { ShieldCheck, Lock } from "lucide-react";
import { LegalEntityId } from "../../../types/master-workflow";
import { AuditRequestPanel, AuditorAccessPanel } from "./AuditRequestPanel";
import { FindingsPanel, IrregularityPanel } from "./FindingsAndIrregularityPanel";
import {
  StatutoryPanel,
  PayrollVerifyPanel,
  BoardPanel,
  ProcToPayPanel,
  InternalReviewPanel,
  SoDPanel,
  AuditCalendarPanel,
  ReadinessPanel,
  SettingsPanel,
} from "./CompliancePanels";

type SubTab =
  | "f35"
  | "auditor"
  | "f46"
  | "f45"
  | "f41"
  | "f42"
  | "f43"
  | "f33"
  | "f47"
  | "f34"
  | "calendar"
  | "readiness"
  | "settings";

export function ComplianceAuditView({ selectedEntity }: { selectedEntity: LegalEntityId | "ALL" }) {
  const { currentUser } = useIMS();
  const [subTab, setSubTab] = useState<SubTab>("f35");

  const isAuditor = currentUser.role === "auditor";

  const tabs = [
    { id: "f35", label: "Audit Requests (F35)" },
    { id: "auditor", label: "Auditor Access" },
    { id: "f46", label: "Findings (F46)" },
    { id: "f45", label: "Statutory (F45)" },
    { id: "f41", label: "Payroll Verify (F41)" },
    { id: "f42", label: "Board (F42)" },
    { id: "f43", label: "Proc-to-Pay (F43)" },
    { id: "f33", label: "Internal Review (F33)" },
    { id: "f47", label: "SoD Review (F47)" },
    { id: "f34", label: "Irregularity (F34)" },
    { id: "calendar", label: "Audit Calendar" },
    { id: "readiness", label: "Readiness" },
    { id: "settings", label: "Settings" },
  ];

  const filterByEntity = <T extends { entityId: LegalEntityId }>(list: T[]): T[] =>
    selectedEntity === "ALL" ? list : list.filter((i) => i.entityId === selectedEntity);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Compliance & Audit"
        description="Audit coordination, findings, statutory compliance, segregation-of-duties review and audit readiness — F33–F47."
        icon={ShieldCheck}
      />

      {isAuditor && (
        <InfoCallout tone="info" icon={Lock}>
          You are signed in as an External Auditor. Your access is read-only and time-limited. Every
          view and download is logged.
        </InfoCallout>
      )}

      <SubTabs tabs={tabs} active={subTab} onChange={(t) => setSubTab(t as SubTab)} />

      {subTab === "f35" && <AuditRequestPanel filter={filterByEntity} isAuditor={isAuditor} />}
      {subTab === "auditor" && <AuditorAccessPanel />}
      {subTab === "f46" && <FindingsPanel filter={filterByEntity} isAuditor={isAuditor} />}
      {subTab === "f45" && <StatutoryPanel filter={filterByEntity} isAuditor={isAuditor} />}
      {subTab === "f41" && <PayrollVerifyPanel filter={filterByEntity} />}
      {subTab === "f42" && <BoardPanel filter={filterByEntity} />}
      {subTab === "f43" && <ProcToPayPanel filter={filterByEntity} />}
      {subTab === "f33" && <InternalReviewPanel filter={filterByEntity} />}
      {subTab === "f47" && <SoDPanel filter={filterByEntity} />}
      {subTab === "f34" && <IrregularityPanel filter={filterByEntity} />}
      {subTab === "calendar" && <AuditCalendarPanel filter={filterByEntity} />}
      {subTab === "readiness" && <ReadinessPanel filter={filterByEntity} />}
      {subTab === "settings" && <SettingsPanel />}
    </div>
  );
}

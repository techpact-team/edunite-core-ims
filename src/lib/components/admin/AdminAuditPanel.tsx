import { ScrollText, ShieldCheck } from "lucide-react";
import { useIMS } from "../../ims-context";
import { SectionCard, EmptyState, RefChip } from "../ui-primitives";

const ADMIN_ACTION_PREFIXES = [
  "USER_ACCOUNT_CREATED",
  "USER_STATUS_",
  "USER_ROLE_UPDATED",
  "PASSWORD_RESET_INITIATED",
  "INVITATION_RESENT",
  "DEPARTMENT_UPDATED",
  "DEPARTMENT_CREATED",
  "ROLE_CREATED",
  "ROLE_UPDATED",
  "ROLE_TOGGLED",
  "ORG_SETTINGS_UPDATED",
  "EMPLOYEE_ID_CONFIG_UPDATED",
  "EMAIL_TEMPLATE_UPDATED",
  "TEST_EMAIL_SENT",
  "EMAIL_RETRY_QUEUED",
];

export function AdminAuditPanel() {
  const { state } = useIMS();
  const adminActions = state.auditLogs.filter((l) =>
    ADMIN_ACTION_PREFIXES.some((p) => l.action.includes(p)),
  );

  return (
    <SectionCard
      title="Administrative Audit Trail"
      description="Protected record of all administrative actions. Cannot be edited or deleted by ordinary users."
      icon={ScrollText}
      bodyClassName="space-y-2"
    >
      {adminActions.length === 0 ? (
        <EmptyState message="No administrative actions recorded yet." />
      ) : (
        adminActions.map((log) => (
          <div
            key={log.id}
            className="flex items-start gap-3 p-3 rounded-lg border border-border bg-card"
          >
            <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[12px] text-muted-foreground">{log.timestamp}</span>
                <span className="px-1.5 py-0.5 rounded text-[11px] font-bold uppercase bg-primary/10 text-primary">
                  {log.action}
                </span>
                <RefChip>{log.recordRef}</RefChip>
              </div>
              <p className="text-[14px] text-foreground">{log.details}</p>
              <p className="text-[12px] text-muted-foreground">
                {log.actorName} · {log.actorRole.replace(/_/g, " ")}
              </p>
            </div>
          </div>
        ))
      )}
    </SectionCard>
  );
}

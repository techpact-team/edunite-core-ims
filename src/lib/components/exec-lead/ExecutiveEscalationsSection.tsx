/**
 * ExecutiveEscalationsSection — the "Approvals & Escalations" Executive
 * application (spec section 10, deliverables D07 + D08).
 *
 * Combines, with clear separation:
 *   A. Executive Approval Inbox — HR-routed leave requests awaiting the
 *      Executive's authorized decision (Employee → HR → Executive Approver).
 *   B. Escalations — departmental challenges awaiting executive direction,
 *      with resolution-task assignment.
 *
 * Extracted from ExecutiveDepartmentDashboard so the parent file stays
 * focused; the approval inbox is a self-contained shared-EMIS component.
 */
import { Target, ShieldAlert } from "lucide-react";
import type { ExecutiveReport } from "../../types/reporting-framework";
import { PrimaryButton } from "../ui-primitives";
import {
  Badge,
  EmptyCard,
  FilterBar,
  SectionHeader,
  type DeptRow,
} from "./execHelpers";
import { ExecutiveApprovalInbox } from "./ExecutiveApprovalInbox";

export interface EscalationItem {
  id: string;
  reportRef: string;
  reportTitle: string;
  departmentCode: string;
  authorName: string;
  challenges: string;
  resourceNeeds: string;
  date: string;
  reportStatus: string;
  hasOpenAction: boolean;
}

export function ExecutiveEscalationsSection({
  filteredEscalations,
  reports,
  departments,
  deptFilter,
  setDeptFilter,
  periodFilter,
  setPeriodFilter,
  availablePeriods,
  onAssignResolution,
}: {
  filteredEscalations: EscalationItem[];
  reports: ExecutiveReport[];
  departments: DeptRow[];
  deptFilter: string;
  setDeptFilter: (v: string) => void;
  periodFilter: string;
  setPeriodFilter: (v: string) => void;
  availablePeriods: string[];
  onAssignResolution: (report: ExecutiveReport, challenges: string) => void;
}) {
  return (
    <div className="space-y-6">
      {/* A. Executive Approval Inbox */}
      <ExecutiveApprovalInbox />

      {/* B. Escalations */}
      <div className="space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400" />
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Departmental Escalations ({filteredEscalations.length})
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Departmental challenges awaiting executive direction; provide
              feedback and track resolution.
            </p>
          </div>
        </div>
        <FilterBar
          deptFilter={deptFilter}
          setDeptFilter={setDeptFilter}
          periodFilter={periodFilter}
          setPeriodFilter={setPeriodFilter}
          departments={departments}
          availablePeriods={availablePeriods}
        />
        {filteredEscalations.length === 0 ? (
          <EmptyCard text="No departmental challenges flagged in the selected period. Escalations reported by Department Leads will appear here." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredEscalations.map((esc) => (
              <div
                key={esc.id}
                className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                      {esc.departmentCode}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(esc.date).toLocaleDateString()}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-foreground">{esc.reportTitle}</h4>
                  <p className="text-xs text-muted-foreground">
                    Reported by: <strong>{esc.authorName}</strong> ({esc.reportRef})
                  </p>
                  <div className="p-3 rounded-lg bg-muted/40 text-xs text-foreground whitespace-pre-wrap leading-relaxed border border-border/50">
                    {esc.challenges}
                  </div>
                  {esc.resourceNeeds && (
                    <p className="text-xs text-muted-foreground">
                      <span className="font-semibold">Resource needs:</span>{" "}
                      {esc.resourceNeeds}
                    </p>
                  )}
                  <div className="flex items-center gap-2 text-xs">
                    <Badge status={esc.reportStatus} />
                    {esc.hasOpenAction ? (
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                        Follow-up assigned
                      </span>
                    ) : (
                      <span className="text-amber-700 dark:text-amber-400 font-medium">
                        Awaiting executive direction
                      </span>
                    )}
                  </div>
                </div>
                <div className="pt-2 flex justify-end">
                  <PrimaryButton
                    onClick={() => {
                      const rep = reports.find((r) => r.id === esc.id);
                      if (rep) onAssignResolution(rep, esc.challenges);
                    }}
                  >
                    <Target className="w-3.5 h-3.5" />
                    Assign Resolution Task
                  </PrimaryButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

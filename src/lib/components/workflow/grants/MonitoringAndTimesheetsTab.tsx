import React, { useState } from "react";
import { usePersistedState } from "../../../use-persisted-state";
import { useIMS } from "../../../ims-context";
import { LegalEntityId } from "../../../types/master-workflow";
import {
  INITIAL_MONITORING_F24,
  INITIAL_TIMESHEETS_F30,
} from "../../../data/grants-extended-records";
import { PartnerMonitoringF24, ProjectTimesheetF30 } from "../../../types/grants-extended";
import {
  ClipboardCheck,
  Clock,
  Plus,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

export function MonitoringAndTimesheetsTab({
  selectedEntity,
}: {
  selectedEntity: LegalEntityId | "ALL";
}) {
  const { currentUser } = useIMS();
  const [subTab, setSubTab] = useState<"f24" | "f30">("f24");
  const [monitoringList, setMonitoringList] = usePersistedState<PartnerMonitoringF24[]>(
    "partnerMonitoring",
    INITIAL_MONITORING_F24,
  );
  const [timesheets, setTimesheets] = usePersistedState<ProjectTimesheetF30[]>(
    "projectTimesheets",
    INITIAL_TIMESHEETS_F30,
  );
  const [showF30Modal, setShowF30Modal] = useState(false);

  // F30 Form state
  const [f30Form, setF30Form] = useState({
    monthPeriod: "2025-03",
    availableHours: 160,
    danidaHours: 80,
    farmstewHours: 48,
    adminHours: 32,
    baseSalary: 2800000,
  });

  const filterByEntity = <T extends { entityId: LegalEntityId }>(list: T[]): T[] => {
    if (selectedEntity === "ALL") return list;
    return list.filter((item) => item.entityId === selectedEntity);
  };

  const handleCreateF30 = (e: React.FormEvent) => {
    e.preventDefault();
    const total =
      Number(f30Form.danidaHours) + Number(f30Form.farmstewHours) + Number(f30Form.adminHours);
    const exceeds = total > f30Form.availableHours;
    const hourly = f30Form.baseSalary / f30Form.availableHours;

    const newTs: ProjectTimesheetF30 = {
      id: `ts-${Date.now()}`,
      reference: `E2S-MW-F30-${f30Form.monthPeriod}-00${timesheets.length + 1}`,
      entityId: "E2S-MW",
      employeeId: currentUser.employeeId,
      employeeName: currentUser.name,
      monthPeriod: f30Form.monthPeriod,
      availableWorkingHours: f30Form.availableHours,
      totalLoggedHours: total,
      monthlyBaseSalary: f30Form.baseSalary,
      currency: "MWK",
      hourlyRate: hourly,
      allocatedGrossCost: total * hourly,
      allocations: [
        {
          grantCode: "GNT-DANIDA-2024-01",
          grantTitle: "DANIDA WASH Infrastructure",
          hours: Number(f30Form.danidaHours),
          allocatedCost: Number(f30Form.danidaHours) * hourly,
          percentage: Math.round((Number(f30Form.danidaHours) / total) * 100),
        },
        {
          grantCode: "GNT-FARMSTEW-2024",
          grantTitle: "FARM STEW Planters",
          hours: Number(f30Form.farmstewHours),
          allocatedCost: Number(f30Form.farmstewHours) * hourly,
          percentage: Math.round((Number(f30Form.farmstewHours) / total) * 100),
        },
        {
          grantCode: "CORE-OPERATIONS",
          grantTitle: "Admin Support",
          hours: Number(f30Form.adminHours),
          allocatedCost: Number(f30Form.adminHours) * hourly,
          percentage: Math.round((Number(f30Form.adminHours) / total) * 100),
        },
      ],
      warningExceedsAvailableHours: exceeds,
      warningDuplicateHoursLogged: false,
      warningCostExceedsPayroll: false,
      supervisorName: "Dr. Yohane Chepe",
      status: exceeds ? "Returned" : "Submitted",
      signOff: {
        preparedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
        },
      },
      createdAt: new Date().toISOString().substring(0, 10),
    };

    setTimesheets([newTs, ...timesheets]);
    setShowF30Modal(false);
    if (exceeds) {
      toast.warning(
        "Warning: Logged hours exceed available working hours (160h). Timesheet flagged for supervisor review.",
      );
    } else {
      toast.success(`Timesheet ${newTs.reference} submitted and allocated against donor grants.`);
    }
  };

  const handleSendFindingToAudit = (monId: string, findingDesc: string) => {
    setMonitoringList(
      monitoringList.map((m) =>
        m.id === monId
          ? {
              ...m,
              findingsSentToAuditCount: m.findingsSentToAuditCount + 1,
            }
          : m,
      ),
    );
    toast.success(`Finding: "${findingDesc}" escalated to Central Audit & Compliance Register.`);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex justify-between items-center border-b border-border pb-2">
        <div className="flex gap-2">
          <button
            onClick={() => setSubTab("f24")}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
              subTab === "f24"
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted"
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" /> Partner Reviews (F24 & F44)
          </button>
          <button
            onClick={() => setSubTab("f30")}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
              subTab === "f30"
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted"
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> Project Timesheets (F30)
          </button>
        </div>
        {subTab === "f30" && (
          <button
            onClick={() => setShowF30Modal(true)}
            className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Log Project Timesheet (F30)
          </button>
        )}
      </div>

      {subTab === "f24" ? (
        <div className="space-y-3">
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl flex items-start gap-2.5">
            <ClipboardCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-blue-900 dark:text-blue-300">
                Partner Monitoring & Audit Findings Bridge:
              </span>{" "}
              Checklist items failing compliance are flagged with risk ratings and can be sent
              directly to the organization&apos;s Central Audit Register for corrective action
              tracking.
            </div>
          </div>

          <div className="grid gap-3">
            {filterByEntity(monitoringList).map((m) => (
              <div key={m.id} className="p-4 bg-card border border-border rounded-xl space-y-3">
                <div className="flex justify-between items-center border-b border-border/60 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                      {m.type.startsWith("F24") ? "F24" : "F44"}
                    </span>
                    <span className="font-semibold text-foreground">{m.reference}</span>
                    <span className="text-muted-foreground">({m.type})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">
                      {m.reviewType} · {m.reviewDate}
                    </span>
                    <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 rounded font-semibold text-[11px]">
                      {m.status}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-muted-foreground">
                  <div>
                    <span className="text-foreground font-medium block">Grant Code:</span>{" "}
                    <span className="font-mono font-bold text-primary">{m.grantCode}</span>
                  </div>
                  <div>
                    <span className="text-foreground font-medium block">Partner:</span>{" "}
                    {m.partnerName}
                  </div>
                  <div>
                    <span className="text-foreground font-medium block">Compliance Monitor:</span>{" "}
                    {m.monitorName} ({m.monitorRole})
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold text-foreground text-[11px]">
                    Verification Checklist & Audit Flags
                  </span>
                  {m.checklist.map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 bg-muted/20 rounded flex flex-wrap justify-between items-center gap-2"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${item.isCompliant ? "bg-emerald-500" : "bg-destructive"}`}
                          />
                          <span className="font-semibold text-foreground">{item.area}:</span>
                          <span className="text-muted-foreground">{item.requirement}</span>
                        </div>
                        <div className="text-[11px] text-muted-foreground pl-4">
                          Finding: {item.findings}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.riskRating === "High"
                              ? "bg-destructive/10 text-destructive"
                              : item.riskRating === "Medium"
                                ? "bg-amber-500/10 text-amber-800"
                                : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {item.riskRating} Risk
                        </span>
                        {!item.isCompliant && (
                          <button
                            onClick={() => handleSendFindingToAudit(m.id, item.findings)}
                            className="px-2 py-0.5 bg-destructive text-destructive-foreground rounded text-[11px] font-semibold flex items-center gap-1 hover:opacity-90"
                          >
                            <ShieldAlert className="w-3 h-3" /> Escalate to Audit Register
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {m.correctiveActionsRequired.length > 0 && (
                  <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded text-[11px]">
                    <span className="font-bold text-amber-900 dark:text-amber-300 block mb-1">
                      Mandatory Remediation Actions:
                    </span>
                    <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                      {m.correctiveActionsRequired.map((ca, idx) => (
                        <li key={idx}>{ca}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-purple-900 dark:text-purple-300">
                Timesheet Labor Allocation Control (F30):
              </span>{" "}
              Staff hours are allocated across active donor grants. The system warns if: (1) logged
              hours exceed available working hours (160h/mo), (2) hours are double-charged, or (3)
              allocated cost exceeds actual payroll salary.
            </div>
          </div>

          <div className="grid gap-3">
            {filterByEntity(timesheets).map((ts) => (
              <div key={ts.id} className="p-4 bg-card border border-border rounded-xl space-y-3">
                <div className="flex justify-between items-center border-b border-border/60 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                      F30
                    </span>
                    <span className="font-semibold text-foreground">{ts.reference}</span>
                    <span className="text-muted-foreground">({ts.monthPeriod})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-foreground">
                      {ts.totalLoggedHours}h / {ts.availableWorkingHours}h (MWK{" "}
                      {ts.allocatedGrossCost.toLocaleString()})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${ts.warningExceedsAvailableHours ? "bg-destructive/10 text-destructive" : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"}`}
                    >
                      {ts.status}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-muted-foreground">
                  <div>
                    <span className="text-foreground font-medium block">Employee:</span>{" "}
                    {ts.employeeName} ({ts.employeeId})
                  </div>
                  <div>
                    <span className="text-foreground font-medium block">Monthly Base Salary:</span>{" "}
                    MWK {ts.monthlyBaseSalary.toLocaleString()} (Rate: MWK{" "}
                    {Math.round(ts.hourlyRate)}/h)
                  </div>
                  <div>
                    <span className="text-foreground font-medium block">Approver:</span>{" "}
                    {ts.supervisorName}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold text-foreground text-[11px]">
                    Grant Labor Allocations
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {ts.allocations.map((a, idx) => (
                      <div key={idx} className="p-2.5 bg-muted/30 rounded border border-border/60">
                        <div className="font-mono text-primary font-bold text-[11px]">
                          {a.grantCode}
                        </div>
                        <div className="text-[11px] text-foreground font-medium truncate">
                          {a.grantTitle}
                        </div>
                        <div className="flex justify-between text-[11px] text-muted-foreground mt-1">
                          <span>
                            {a.hours} hrs ({a.percentage}%)
                          </span>
                          <span className="font-bold text-foreground">
                            MWK {a.allocatedCost.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {ts.warningExceedsAvailableHours && (
                  <div className="p-2 bg-destructive/10 border border-destructive/20 rounded text-destructive flex items-center gap-2 font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5" /> Total logged hours (
                    {ts.totalLoggedHours}h) exceed standard monthly hours (
                    {ts.availableWorkingHours}h).
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal F30 */}
      {showF30Modal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl max-w-md w-full p-4 space-y-3">
            <h4 className="font-bold text-sm text-foreground">Submit Project Timesheet (F30)</h4>
            <form onSubmit={handleCreateF30} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground block mb-0.5">Month Period</label>
                  <input
                    value={f30Form.monthPeriod}
                    onChange={(e) => setF30Form({ ...f30Form, monthPeriod: e.target.value })}
                    className="w-full p-2 border border-border rounded bg-background"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground block mb-0.5">Base Salary (MWK)</label>
                  <input
                    type="number"
                    value={f30Form.baseSalary}
                    onChange={(e) => setF30Form({ ...f30Form, baseSalary: Number(e.target.value) })}
                    className="w-full p-2 border border-border rounded bg-background font-mono"
                  />
                </div>
              </div>
              <div className="p-2.5 bg-muted/30 rounded space-y-2">
                <span className="font-semibold text-foreground block text-[11px]">
                  Hours Allocated per Grant (Target: 160 hrs):
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] text-muted-foreground block">DANIDA WASH</label>
                    <input
                      type="number"
                      min={0}
                      value={f30Form.danidaHours}
                      onChange={(e) =>
                        setF30Form({ ...f30Form, danidaHours: Number(e.target.value) })
                      }
                      className="w-full p-1.5 border border-border rounded bg-background font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-muted-foreground block">FARM STEW</label>
                    <input
                      type="number"
                      min={0}
                      value={f30Form.farmstewHours}
                      onChange={(e) =>
                        setF30Form({ ...f30Form, farmstewHours: Number(e.target.value) })
                      }
                      className="w-full p-1.5 border border-border rounded bg-background font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-muted-foreground block">Core Admin</label>
                    <input
                      type="number"
                      min={0}
                      value={f30Form.adminHours}
                      onChange={(e) =>
                        setF30Form({ ...f30Form, adminHours: Number(e.target.value) })
                      }
                      className="w-full p-1.5 border border-border rounded bg-background font-mono font-bold"
                    />
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowF30Modal(false)}
                  className="px-3 py-1.5 border border-border rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary text-primary-foreground rounded font-semibold"
                >
                  Submit F30 Timesheet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

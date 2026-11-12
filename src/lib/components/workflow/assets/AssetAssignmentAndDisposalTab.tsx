import React, { useState } from "react";
import { useIMS } from "../../../ims-context";
import { LegalEntityId } from "../../../types/master-workflow";
import {
  AssetAssignmentF28,
  AssetDisposalF29,
  AssetRegistrationF27,
  AssetCondition,
  AssetSettingsConfig,
} from "../../../types/assets-extended";
import {
  UserCheck,
  Trash2,
  Plus,
  CheckCircle2,
  AlertTriangle,
  FileText,
  AlertOctagon,
} from "lucide-react";
import { toast } from "sonner";

interface Props {
  selectedEntity: LegalEntityId | "ALL";
  assignments: AssetAssignmentF28[];
  setAssignments: React.Dispatch<React.SetStateAction<AssetAssignmentF28[]>>;
  disposals: AssetDisposalF29[];
  setDisposals: React.Dispatch<React.SetStateAction<AssetDisposalF29[]>>;
  registrations: AssetRegistrationF27[];
  settings: AssetSettingsConfig;
  mode: "f28" | "f29";
}

export function AssetAssignmentAndDisposalTab({
  selectedEntity,
  assignments,
  setAssignments,
  disposals,
  setDisposals,
  registrations,
  settings,
  mode,
}: Props) {
  const { currentUser } = useIMS();
  const [showF28Modal, setShowF28Modal] = useState(false);
  const [showF29Modal, setShowF29Modal] = useState(false);

  // F28 Form
  const [f28Form, setF28Form] = useState({
    entityId: (selectedEntity === "ALL" ? "E2S-MW" : selectedEntity) as LegalEntityId,
    assetId: registrations[0]?.id || "",
    employeeId: currentUser.employeeId,
    employeeName: currentUser.name,
    department: "Executive & Operations",
    assignmentDate: new Date().toISOString().substring(0, 10),
    conditionAtAssignment: "Good Working" as AssetCondition,
    notes: "Official work assignment",
  });

  // F29 Form
  const [f29Form, setF29Form] = useState<{
    entityId: LegalEntityId;
    assetId: string;
    disposalType:
      | "Scrap / Obsolete"
      | "Sold / Auctioned"
      | "Donated to Community"
      | "Lost / Stolen"
      | "Destroyed";
    originalCost: number;
    netBookValue: number;
    saleOrScrapProceeds: number;
    currency: "MWK" | "USD";
    reason: string;
    evidenceFileName: string;
    requiresDonorConsent: boolean;
    donorConsentRef: string;
    incidentReportRef: string;
  }>({
    entityId: (selectedEntity === "ALL" ? "E2S-MW" : selectedEntity) as LegalEntityId,
    assetId: registrations[0]?.id || "",
    disposalType: "Scrap / Obsolete",
    originalCost: 2000000,
    netBookValue: 150000,
    saleOrScrapProceeds: 200000,
    currency: "MWK",
    reason: "",
    evidenceFileName: "Asset_Condition_Inspection_Report.pdf",
    requiresDonorConsent: false,
    donorConsentRef: "",
    incidentReportRef: "",
  });

  const filterByEntity = <T extends { entityId: LegalEntityId }>(list: T[]): T[] => {
    if (selectedEntity === "ALL") return list;
    return list.filter((item) => item.entityId === selectedEntity);
  };

  const handleCreateF28 = (e: React.FormEvent) => {
    e.preventDefault();
    const asset = registrations.find((r) => r.id === f28Form.assetId);
    if (!asset) return;

    const newAssignment: AssetAssignmentF28 = {
      id: `asg-${Date.now()}`,
      reference: `${f28Form.entityId}-F28-2025-00${assignments.length + 1}`,
      entityId: f28Form.entityId,
      assetId: asset.id,
      assetTag: asset.assetTag,
      assetDescription: asset.description,
      employeeId: f28Form.employeeId,
      employeeName: f28Form.employeeName,
      department: f28Form.department,
      assignmentDate: f28Form.assignmentDate,
      acceptedByEmployee: false,
      conditionAtAssignment: f28Form.conditionAtAssignment,
      returned: false,
      notes: f28Form.notes,
      status: "Pending Employee Acceptance",
      signOff: {
        preparedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
        },
      },
    };

    setAssignments([newAssignment, ...assignments]);
    setShowF28Modal(false);
    toast.success(
      `Asset ${asset.assetTag} assigned to ${f28Form.employeeName}. Employee acceptance required in-app.`,
    );
  };

  const handleAcceptAssignment = (asgId: string) => {
    setAssignments(
      assignments.map((a) => {
        if (a.id === asgId) {
          return {
            ...a,
            acceptedByEmployee: true,
            acceptedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
            status: "Assigned - Active" as const,
            signOff: {
              ...a.signOff,
              decidedBy: {
                name: currentUser.name,
                role: currentUser.role,
                userId: currentUser.id,
                signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
                decision: "Approved",
              },
            },
          };
        }
        return a;
      }),
    );
    toast.success("Asset custody officially accepted in the system.");
  };

  const handleReturnAsset = (asgId: string) => {
    setAssignments(
      assignments.map((a) => {
        if (a.id === asgId) {
          return {
            ...a,
            returned: true,
            actualReturnDate: new Date().toISOString().substring(0, 10),
            conditionAtReturn: "Good Working" as const,
            status: "Returned & Verified" as const,
          };
        }
        return a;
      }),
    );
    toast.success("Asset returned and surrendered. Cleared from employee exit checklist.");
  };

  const handleCreateF29 = (e: React.FormEvent) => {
    e.preventDefault();
    const asset = registrations.find((r) => r.id === f29Form.assetId);
    if (!asset) return;

    const reqBoard =
      f29Form.currency === "MWK" && f29Form.originalCost >= settings.boardDisposalThresholdMWK;

    const newDsp: AssetDisposalF29 = {
      id: `dsp-${Date.now()}`,
      reference: `${f29Form.entityId}-F29-2025-00${disposals.length + 1}`,
      entityId: f29Form.entityId,
      assetId: asset.id,
      assetTag: asset.assetTag,
      description: asset.description,
      disposalType: f29Form.disposalType,
      originalCost: Number(f29Form.originalCost),
      netBookValue: Number(f29Form.netBookValue),
      saleOrScrapProceeds: Number(f29Form.saleOrScrapProceeds),
      currency: f29Form.currency,
      reason: f29Form.reason,
      evidenceFileName: f29Form.evidenceFileName,
      requiresBoardApproval: reqBoard,
      requiresDonorConsent: f29Form.requiresDonorConsent,
      donorConsentObtained: Boolean(f29Form.donorConsentRef),
      decision: "In Review",
      status: "In Review",
      signOff: {
        preparedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
        },
      },
      createdAt: new Date().toISOString().substring(0, 10),
      ...(f29Form.donorConsentRef ? { donorConsentRef: f29Form.donorConsentRef } : {}),
      ...(f29Form.incidentReportRef ? { incidentReportRef: f29Form.incidentReportRef } : {}),
    };

    setDisposals([newDsp, ...disposals]);
    setShowF29Modal(false);

    if (f29Form.disposalType === "Lost / Stolen" && !f29Form.incidentReportRef) {
      toast.warning(
        `Disposal marked as Lost/Stolen. Please link an official Incident Report (F18/Safety) for audit compliance.`,
      );
    } else {
      toast.success(
        `Disposal request ${newDsp.reference} submitted for review (${reqBoard ? "Board Approval Required" : "Executive Director Approval"}).`,
      );
    }
  };

  return (
    <div className="space-y-4">
      {mode === "f28" ? (
        <>
          <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl flex items-start gap-2.5">
            <UserCheck className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-purple-900 dark:text-purple-300">
                Employee Custody & Exit Clearance Control (F28):
              </span>{" "}
              Assigned assets require in-app acceptance by the employee. Unreturned assets
              automatically block the employee&apos;s exit clearance and final entitlement checklist
              (HR Form 22). Full historical custody trail is maintained.
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => setShowF28Modal(true)}
              className="px-3.5 py-2 bg-primary text-primary-foreground font-semibold rounded-lg shadow-xs flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Assign Asset (F28)
            </button>
          </div>

          <div className="grid gap-3">
            {filterByEntity(assignments).map((asg) => (
              <div key={asg.id} className="p-4 bg-card border border-border rounded-xl space-y-3">
                <div className="flex flex-wrap justify-between items-start border-b border-border/60 pb-2.5 gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                        F28
                      </span>
                      <span className="font-semibold text-foreground text-sm">
                        {asg.assetTag} — {asg.assetDescription}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          asg.returned
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : asg.acceptedByEmployee
                              ? "bg-blue-500/10 text-blue-700 dark:text-blue-300"
                              : "bg-amber-500/10 text-amber-800 dark:text-amber-300"
                        }`}
                      >
                        {asg.status}
                      </span>
                    </div>
                    <div className="text-muted-foreground text-[11px]">
                      Ref: {asg.reference} · Assigned on {asg.assignmentDate}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-semibold text-foreground">{asg.employeeName}</div>
                    <div className="text-[11px] text-muted-foreground">
                      ID: {asg.employeeId} · {asg.department}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-muted-foreground text-[11px]">
                  <div>
                    <span className="text-foreground font-semibold block">Condition at Issue:</span>{" "}
                    {asg.conditionAtAssignment}
                  </div>
                  <div>
                    <span className="text-foreground font-semibold block">
                      Employee Acceptance:
                    </span>{" "}
                    {asg.acceptedByEmployee ? (
                      <span className="text-emerald-600 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Signed ({asg.acceptedAt})
                      </span>
                    ) : (
                      <span className="text-amber-600 font-semibold flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Pending Acceptance
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-foreground font-semibold block">Surrender Status:</span>{" "}
                    {asg.returned ? (
                      <span className="text-emerald-600 font-semibold">
                        Returned ({asg.actualReturnDate})
                      </span>
                    ) : (
                      <span className="text-destructive font-semibold">
                        In Custody (Pending Return)
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-2 bg-muted/30 rounded text-muted-foreground text-[11px]">
                  {asg.notes}
                </div>

                <div className="flex flex-wrap justify-between items-center pt-2.5 border-t border-border gap-2">
                  <div className="flex items-center gap-2">
                    {!asg.acceptedByEmployee && (
                      <button
                        onClick={() => handleAcceptAssignment(asg.id)}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Accept in Good Order
                      </button>
                    )}
                    {!asg.returned && (
                      <button
                        onClick={() => handleReturnAsset(asg.id)}
                        className="px-2.5 py-1 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Process Return / Exit Clearance
                      </button>
                    )}
                  </div>

                  <span className="text-[11px] text-muted-foreground font-mono">
                    Exit Flag: {asg.returned ? "Cleared" : "ACTIVE UNRETURNED"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-start gap-2.5">
            <AlertOctagon className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-amber-900 dark:text-amber-300">
                Disposal Approval & Loss Governance (F29):
              </span>{" "}
              Disposals above MWK {settings.boardDisposalThresholdMWK.toLocaleString()} require
              Board / ED resolution. Donor-funded assets require donor consent before disposal. Lost
              or stolen items trigger an automated Incident and Security Report.
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => setShowF29Modal(true)}
              className="px-3.5 py-2 bg-destructive text-destructive-foreground font-semibold rounded-lg shadow-xs flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" /> Report Disposal / Loss (F29)
            </button>
          </div>

          <div className="grid gap-3">
            {filterByEntity(disposals).map((dsp) => (
              <div key={dsp.id} className="p-4 bg-card border border-border rounded-xl space-y-3">
                <div className="flex flex-wrap justify-between items-start border-b border-border/60 pb-2.5 gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-destructive bg-destructive/10 px-2 py-0.5 rounded">
                        F29
                      </span>
                      <span className="font-semibold text-foreground text-sm">
                        {dsp.assetTag} — {dsp.description}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-muted text-muted-foreground">
                        {dsp.disposalType}
                      </span>
                    </div>
                    <div className="text-muted-foreground text-[11px]">
                      Ref: {dsp.reference} · Registered: {dsp.createdAt}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono font-bold text-foreground">
                      NBV: {dsp.currency} {dsp.netBookValue.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Original: {dsp.currency} {dsp.originalCost.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="p-2.5 bg-muted/20 rounded text-muted-foreground text-[11px]">
                  <span className="font-bold text-foreground block mb-0.5">Reason / Evidence:</span>
                  {dsp.reason}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-muted-foreground text-[11px]">
                  <div>
                    <span className="text-foreground font-semibold block">Board Approval:</span>{" "}
                    {dsp.requiresBoardApproval ? "Mandatory (> 5M MWK)" : "ED Authority"}
                  </div>
                  <div>
                    <span className="text-foreground font-semibold block">Donor Consent:</span>{" "}
                    {dsp.requiresDonorConsent ? (
                      dsp.donorConsentObtained ? (
                        <span className="text-emerald-600 font-semibold">
                          Obtained ({dsp.donorConsentRef})
                        </span>
                      ) : (
                        <span className="text-destructive font-semibold">
                          Pending Donor Written Consent
                        </span>
                      )
                    ) : (
                      "Not Applicable"
                    )}
                  </div>
                  <div>
                    <span className="text-foreground font-semibold block">Incident Report:</span>{" "}
                    {dsp.incidentReportRef ? (
                      <span className="font-mono text-primary font-bold">
                        {dsp.incidentReportRef}
                      </span>
                    ) : (
                      "N/A"
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap justify-between items-center pt-2.5 border-t border-border gap-2 text-[11px]">
                  <span className="flex items-center gap-1 font-mono text-muted-foreground">
                    <FileText className="w-3.5 h-3.5 text-primary" /> {dsp.evidenceFileName}
                  </span>
                  <span className="font-semibold text-emerald-600">
                    Decision: {dsp.decision} by {dsp.signOff.decidedBy?.name || "ED / Board"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* F28 Modal */}
      {showF28Modal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl max-w-md w-full p-4 space-y-3">
            <h4 className="font-bold text-sm text-foreground">Assign Asset to Employee (F28)</h4>
            <form onSubmit={handleCreateF28} className="space-y-2.5">
              <div>
                <label className="text-muted-foreground block mb-0.5">Select Asset *</label>
                <select
                  value={f28Form.assetId}
                  onChange={(e) => setF28Form({ ...f28Form, assetId: e.target.value })}
                  className="w-full p-2 border border-border rounded bg-background font-medium"
                >
                  {registrations.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.assetTag} — {r.description} ({r.location})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground block mb-0.5">Employee Name *</label>
                  <input
                    required
                    value={f28Form.employeeName}
                    onChange={(e) => setF28Form({ ...f28Form, employeeName: e.target.value })}
                    className="w-full p-2 border border-border rounded bg-background"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground block mb-0.5">Employee ID *</label>
                  <input
                    required
                    value={f28Form.employeeId}
                    onChange={(e) => setF28Form({ ...f28Form, employeeId: e.target.value })}
                    className="w-full p-2 border border-border rounded bg-background font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-muted-foreground block mb-0.5">Department *</label>
                <input
                  required
                  value={f28Form.department}
                  onChange={(e) => setF28Form({ ...f28Form, department: e.target.value })}
                  className="w-full p-2 border border-border rounded bg-background"
                />
              </div>

              <div>
                <label className="text-muted-foreground block mb-0.5">Custody Notes</label>
                <input
                  value={f28Form.notes}
                  onChange={(e) => setF28Form({ ...f28Form, notes: e.target.value })}
                  className="w-full p-2 border border-border rounded bg-background"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowF28Modal(false)}
                  className="px-3 py-1.5 border border-border rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-primary text-primary-foreground font-semibold rounded"
                >
                  Issue Custody Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* F29 Modal */}
      {showF29Modal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl max-w-md w-full p-4 space-y-3">
            <h4 className="font-bold text-sm text-foreground">
              Report Asset Disposal or Loss (F29)
            </h4>
            <form onSubmit={handleCreateF29} className="space-y-2.5">
              <div>
                <label className="text-muted-foreground block mb-0.5">Select Asset *</label>
                <select
                  value={f29Form.assetId}
                  onChange={(e) => setF29Form({ ...f29Form, assetId: e.target.value })}
                  className="w-full p-2 border border-border rounded bg-background font-medium"
                >
                  {registrations.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.assetTag} — {r.description}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground block mb-0.5">Disposal Type *</label>
                  <select
                    value={f29Form.disposalType}
                    onChange={(e) =>
                      setF29Form({ ...f29Form, disposalType: e.target.value as any })
                    }
                    className="w-full p-2 border border-border rounded bg-background"
                  >
                    <option value="Scrap / Obsolete">Scrap / Obsolete</option>
                    <option value="Sold / Auctioned">Sold / Auctioned</option>
                    <option value="Donated to Community">Donated to Community</option>
                    <option value="Lost / Stolen">Lost / Stolen</option>
                    <option value="Destroyed">Destroyed</option>
                  </select>
                </div>
                <div>
                  <label className="text-muted-foreground block mb-0.5">
                    Net Book Value (MWK) *
                  </label>
                  <input
                    type="number"
                    required
                    value={f29Form.netBookValue}
                    onChange={(e) =>
                      setF29Form({ ...f29Form, netBookValue: Number(e.target.value) })
                    }
                    className="w-full p-2 border border-border rounded bg-background font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-muted-foreground block mb-0.5">
                  Detailed Reason & Evidence Summary *
                </label>
                <textarea
                  required
                  rows={2}
                  value={f29Form.reason}
                  onChange={(e) => setF29Form({ ...f29Form, reason: e.target.value })}
                  placeholder="Explain why asset is scrapped, sold, or circumstances of loss..."
                  className="w-full p-2 border border-border rounded bg-background"
                />
              </div>

              {f29Form.disposalType === "Lost / Stolen" && (
                <div>
                  <label className="text-muted-foreground block mb-0.5">
                    Incident Report Ref (Mandatory for Loss)
                  </label>
                  <input
                    value={f29Form.incidentReportRef}
                    onChange={(e) => setF29Form({ ...f29Form, incidentReportRef: e.target.value })}
                    placeholder="e.g. E2S-INC-2025-004"
                    className="w-full p-2 border border-border rounded bg-background font-mono"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowF29Modal(false)}
                  className="px-3 py-1.5 border border-border rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-destructive text-destructive-foreground font-semibold rounded"
                >
                  Submit for Approval
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

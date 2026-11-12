import React, { useState } from "react";
import {
  ApprovalAuthorityRule,
  DelegationRecord,
  RequiredEvidenceChecklist,
  LegalEntityId,
} from "../../types/master-workflow";
import {
  INITIAL_APPROVAL_RULES,
  INITIAL_EVIDENCE_CHECKLISTS,
  INITIAL_DELEGATIONS,
} from "../../data/approval-authority";
import {
  ShieldAlert,
  Sliders,
  UserCheck,
  FileCheck2,
  Plus,
  CheckCircle2,
  Building,
} from "lucide-react";
import { toast } from "sonner";

export function MasterWorkflowSettingsPanel({
  selectedEntity,
}: {
  selectedEntity: LegalEntityId | "ALL";
}) {
  const [activeTab, setActiveTab] = useState<"authority" | "evidence" | "delegations">("authority");
  const [rules, setRules] = useState<ApprovalAuthorityRule[]>(INITIAL_APPROVAL_RULES);
  const [delegations, setDelegations] = useState<DelegationRecord[]>(INITIAL_DELEGATIONS);
  const [evidenceList] = useState<RequiredEvidenceChecklist[]>(INITIAL_EVIDENCE_CHECKLISTS);

  // New delegation form state
  const [newDelegation, setNewDelegation] = useState({
    delegateeName: "",
    delegateeRole: "Chief Operating Officer",
    scope: "Financial & Procurement Approvals",
    maxAmount: 1000000,
    currency: "MWK",
    startDate: new Date().toISOString().substring(0, 10),
    endDate: new Date(Date.now() + 14 * 86400000).toISOString().substring(0, 10),
    reason: "",
  });

  const handleAddDelegation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDelegation.delegateeName || !newDelegation.reason) {
      toast.error("Please enter delegatee name and business justification");
      return;
    }
    const created: DelegationRecord = {
      id: `del-${Date.now()}`,
      delegatorUserId: "current-user",
      delegatorName: "Current Authorized Signer",
      delegatorRole: "Executive Signer",
      delegateeUserId: `usr-${Date.now()}`,
      delegateeName: newDelegation.delegateeName,
      delegateeRole: newDelegation.delegateeRole,
      scope: newDelegation.scope,
      maxAmount: Number(newDelegation.maxAmount),
      currency: newDelegation.currency,
      startDate: newDelegation.startDate,
      endDate: newDelegation.endDate,
      status: "Active",
      reason: newDelegation.reason,
    };
    setDelegations([created, ...delegations]);
    toast.success(
      `Approval authority delegated to ${newDelegation.delegateeName} up to ${newDelegation.currency} ${Number(newDelegation.maxAmount).toLocaleString()}.`,
    );
    setNewDelegation({
      delegateeName: "",
      delegateeRole: "Chief Operating Officer",
      scope: "Financial & Procurement Approvals",
      maxAmount: 1000000,
      currency: "MWK",
      startDate: new Date().toISOString().substring(0, 10),
      endDate: new Date(Date.now() + 14 * 86400000).toISOString().substring(0, 10),
      reason: "",
    });
  };

  return (
    <div className="space-y-6">
      {/* Sub tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <button
          onClick={() => setActiveTab("authority")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
            activeTab === "authority"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <Sliders className="w-4 h-4" />
          Approval Authority Matrix (Rules)
        </button>
        <button
          onClick={() => setActiveTab("evidence")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
            activeTab === "evidence"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <FileCheck2 className="w-4 h-4" />
          Required Evidence Checklists
        </button>
        <button
          onClick={() => setActiveTab("delegations")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
            activeTab === "delegations"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <UserCheck className="w-4 h-4" />
          Approval Delegations
        </button>
      </div>

      {/* AUTHORITY TABLE */}
      {activeTab === "authority" && (
        <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-foreground">
                Approval Authority Matrix (Enforced Rule Table)
              </h3>
              <p className="text-xs text-muted-foreground">
                If no rule matches a record submission, the system blocks creation with &ldquo;No
                approval rule configured&rdquo;.
              </p>
            </div>
            <div className="text-xs font-mono font-medium px-2 py-1 bg-muted rounded">
              Default Currency: MWK
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border border-border rounded-lg">
              <thead className="bg-muted text-muted-foreground font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="p-3">Form Code</th>
                  <th className="p-3">Title</th>
                  <th className="p-3">Currency</th>
                  <th className="p-3">Threshold From</th>
                  <th className="p-3">Threshold To</th>
                  <th className="p-3">Reviewer Role</th>
                  <th className="p-3">Approver Role</th>
                  <th className="p-3">2nd Approver?</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rules.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/40 transition-colors">
                    <td className="p-3 font-mono font-bold text-primary">{r.formCode}</td>
                    <td className="p-3 font-medium text-foreground">{r.formTitle}</td>
                    <td className="p-3 font-mono font-bold">{r.currency}</td>
                    <td className="p-3 font-mono">{r.amountFrom.toLocaleString()}</td>
                    <td className="p-3 font-mono">{r.amountTo.toLocaleString()}</td>
                    <td className="p-3 font-medium text-muted-foreground capitalize">
                      {r.reviewerRole.replace(/_/g, " ")}
                    </td>
                    <td className="p-3 font-semibold text-foreground capitalize">
                      {r.approverRole.replace(/_/g, " ")}
                    </td>
                    <td className="p-3">
                      {r.requiresSecondApprover ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          Yes ({r.secondApproverRole})
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-[11px]">No</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EVIDENCE CHECKLISTS */}
      {activeTab === "evidence" && (
        <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-bold text-foreground">
              Required Evidence Checklist by Form Type
            </h3>
            <p className="text-xs text-muted-foreground">
              Submission is blocked until each mandatory item is attached or an official
              justification is recorded.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {evidenceList.map((chk) => (
              <div
                key={chk.formCode}
                className="border border-border rounded-lg p-4 bg-muted/20 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <span className="font-mono font-bold text-primary text-sm">
                    {chk.formCode} Required Attachments
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-muted">
                    {chk.requiredAttachments.length} Requirements
                  </span>
                </div>
                <div className="space-y-2">
                  {chk.requiredAttachments.map((att) => (
                    <div key={att.id} className="flex items-start gap-2 text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      <div>
                        <div className="font-semibold text-foreground flex items-center gap-1.5">
                          <span>{att.label}</span>
                          {att.mandatory ? (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 rounded">
                              MANDATORY
                            </span>
                          ) : (
                            <span className="text-[10px] text-muted-foreground font-medium">
                              Optional
                            </span>
                          )}
                        </div>
                        <p className="text-muted-foreground text-[11px]">{att.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DELEGATIONS */}
      {activeTab === "delegations" && (
        <div className="space-y-6">
          <div className="bg-card border border-border rounded-xl p-5 shadow-xs">
            <h3 className="text-base font-bold text-foreground mb-1">
              Active Authority Delegations
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              When approval authority is delegated, both the delegator and delegatee names are
              permanently saved on decisions.
            </p>

            <div className="space-y-3">
              {delegations.map((d) => (
                <div
                  key={d.id}
                  className="border border-border rounded-lg p-4 bg-muted/10 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground text-sm">{d.delegateeName}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground font-medium">
                        {d.delegateeRole}
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {d.status}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Delegated by <strong className="text-foreground">{d.delegatorName}</strong> (
                      {d.delegatorRole}) · Limit:{" "}
                      <strong className="text-foreground font-mono">
                        {d.currency} {d.maxAmount.toLocaleString()}
                      </strong>
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Period: {d.startDate} to {d.endDate} · Reason: {d.reason}
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setDelegations(
                        delegations.map((item) =>
                          item.id === d.id ? { ...item, status: "Revoked" } : item,
                        ),
                      );
                      toast.info(`Delegation ${d.id} has been revoked.`);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20"
                  >
                    Revoke Authority
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* New delegation creator */}
          <form
            onSubmit={handleAddDelegation}
            className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4"
          >
            <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" />
              Delegate Approval Authority to Colleague
            </h4>

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-semibold text-muted-foreground mb-1 block">
                  Delegatee Colleague Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Grace Phiri"
                  value={newDelegation.delegateeName}
                  onChange={(e) =>
                    setNewDelegation({ ...newDelegation, delegateeName: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-border rounded-lg bg-card text-foreground"
                />
              </div>

              <div>
                <label className="font-semibold text-muted-foreground mb-1 block">
                  Delegatee Role
                </label>
                <input
                  type="text"
                  required
                  value={newDelegation.delegateeRole}
                  onChange={(e) =>
                    setNewDelegation({ ...newDelegation, delegateeRole: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-border rounded-lg bg-card text-foreground"
                />
              </div>

              <div>
                <label className="font-semibold text-muted-foreground mb-1 block">
                  Maximum Approval Limit ({newDelegation.currency})
                </label>
                <input
                  type="number"
                  required
                  value={newDelegation.maxAmount}
                  onChange={(e) =>
                    setNewDelegation({ ...newDelegation, maxAmount: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-border rounded-lg bg-card text-foreground font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-muted-foreground mb-1 block">
                  Expiry End Date
                </label>
                <input
                  type="date"
                  required
                  value={newDelegation.endDate}
                  onChange={(e) => setNewDelegation({ ...newDelegation, endDate: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-card text-foreground"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-semibold text-muted-foreground mb-1 block">
                  Business Reason / Justification
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Executive Director on donor engagement mission abroad"
                  value={newDelegation.reason}
                  onChange={(e) => setNewDelegation({ ...newDelegation, reason: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-card text-foreground"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-xs shadow-xs hover:bg-primary/90 transition-colors"
              >
                Sign & Activate Delegation
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

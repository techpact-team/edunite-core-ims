import React, { useState } from "react";
import { useIMS } from "../ims-context";
import { Users, FileSpreadsheet, ShieldAlert, CheckCircle, Clock, AlertTriangle, UserPlus, Briefcase, Upload } from "lucide-react";
import { LeaveRequest, GrievanceCase, ProfileChangeRequest, UserAccount, FileAttachment } from "../ims-types";
import { FileUploader } from "./FileUploader";
import { humanFileSize } from "../file-utils";

export function HRModule() {
  const { currentUser, state, reviewLeaveRequest, reviewProfileChange, uploadEmployeeDoc, attachFile, removeAttachment, attachmentsForCategory, downloadAttachment } = useIMS();
  const [activeHRTab, setActiveHRTab] = useState<"leaves" | "employees" | "profile-updates" | "grievances" | "docs">("leaves");

  const [docEmployeeId, setDocEmployeeId] = useState("E2S-006");
  const [docTitle, setDocTitle] = useState("");
  const [docCategory, setDocCategory] = useState<any>("Employment Contract");
  const [docVersion, setDocVersion] = useState("v1.0");

  const isHRAdmin = currentUser.role === "hr_admin" || currentUser.role === "system_admin";
  const isSupervisor = currentUser.role === "supervisor";
  const isExec = currentUser.role === "executive_director";

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    uploadEmployeeDoc({
      employeeId: docEmployeeId,
      title: docTitle,
      category: docCategory,
      version: docVersion,
      fileSize: "1.2 MB",
      status: "Active",
      confidential: true,
    });
    setDocTitle("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-4 rounded-xl border border-border">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            Human Resources & Talent Management
          </h2>
          <p className="text-xs text-muted-foreground">
            Personnel administration, 26 standard HR forms, contract lifecycle, leaves and confidential cases.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(["leaves", "employees", "profile-updates", "grievances", "docs"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveHRTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                activeHRTab === tab ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.replace("-", " ")}
            </button>
          ))}
        </div>
      </div>

      {activeHRTab === "leaves" && (
        <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              Employee Leave Requests & Multi-Tier Approval Register
            </h3>
            <span className="text-xs text-muted-foreground">Workflow: Employee ➔ Supervisor ➔ HR ➔ Executive Director</span>
          </div>

          <div className="space-y-3">
            {state.leaveRequests.map((req: LeaveRequest) => {
              const canSupervisorAct = isSupervisor && req.status === "Submitted";
              const canHRAct = isHRAdmin && req.status === "Supervisor Approved";
              const canExecAct = isExec && req.status === "HR Validated";

              return (
                <div key={req.id} className="p-4 rounded-xl border border-border bg-card space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-primary">{req.reference}</span>
                      <span className="mx-2 text-muted-foreground">•</span>
                      <span className="font-bold text-foreground">{req.employeeName} ({req.employeeId})</span>
                      <span className="mx-2 text-muted-foreground">•</span>
                      <span className="text-muted-foreground">{req.leaveType} ({req.daysRequested} Days)</span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-amber-100 text-amber-800">
                      {req.status}
                    </span>
                  </div>

                  <div className="text-muted-foreground">
                    Dates: <span className="text-foreground font-medium">{req.startDate} to {req.endDate}</span> • Handover: <span className="text-foreground font-medium">{req.coveringColleague}</span>
                  </div>
                  <div className="text-muted-foreground italic">Reason: {req.reason} • Handover Notes: {req.handoverNotes}</div>

                  <div className="flex items-center gap-2 pt-2 border-t border-border">
                    {canSupervisorAct && (
                      <button
                        onClick={() => reviewLeaveRequest(req.id, "Supervisor Approved", "Supervisor endorsed coverage.")}
                        className="px-3 py-1 rounded bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                      >
                        Supervisor Endorse ➔ Route to HR
                      </button>
                    )}
                    {canHRAct && (
                      <button
                        onClick={() => reviewLeaveRequest(req.id, "HR Validated", "HR verified leave balance and policy compliance.")}
                        className="px-3 py-1 rounded bg-blue-600 text-white font-semibold hover:bg-blue-700"
                      >
                        HR Validate ➔ Route to Management
                      </button>
                    )}
                    {canExecAct && (
                      <button
                        onClick={() => reviewLeaveRequest(req.id, "Approved", "Executive Director formal sign-off granted.")}
                        className="px-3 py-1 rounded bg-primary text-primary-foreground font-semibold hover:bg-primary/90"
                      >
                        Executive Director Final Approval
                      </button>
                    )}
                    {(canSupervisorAct || canHRAct || canExecAct) && (
                      <button
                        onClick={() => reviewLeaveRequest(req.id, "Rejected", "Declined due to operational coverage requirements.")}
                        className="px-3 py-1 rounded bg-destructive text-destructive-foreground font-semibold hover:bg-destructive/90"
                      >
                        Reject
                      </button>
                    )}
                    {!canSupervisorAct && !canHRAct && !canExecAct && (
                      <span className="text-[11px] text-muted-foreground italic">
                        Current stage is waiting for assigned role action ({req.status}).
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeHRTab === "employees" && (
        <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
          <h3 className="font-bold text-sm text-foreground">Edunite2Serve Personnel Master Directory</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {state.users.map((u: UserAccount) => (
              <div key={u.id} className="p-4 rounded-xl border border-border bg-card space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-primary">{u.employeeId}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded font-semibold bg-emerald-100 text-emerald-800">{u.employmentStatus}</span>
                </div>
                <div className="font-bold text-sm text-foreground">{u.name}</div>
                <div className="text-muted-foreground">{u.jobTitle}</div>
                <div className="text-[11px] text-muted-foreground">Contract: {u.contractStartDate} to {u.contractEndDate}</div>
                <div className="text-[11px] text-muted-foreground">Leave Bal: {u.leaveBalance.annual} days annual • {u.leaveBalance.sick} days sick</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeHRTab === "profile-updates" && (
        <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
          <h3 className="font-bold text-sm text-foreground">Employee Profile Change Review (HR Queue)</h3>
          <div className="space-y-3">
            {state.profileChangeRequests.map((req: ProfileChangeRequest) => (
              <div key={req.id} className="p-4 border border-border rounded-xl bg-card space-y-2 text-xs">
                <div className="flex justify-between items-center font-bold">
                  <span>{req.employeeName} ({req.employeeId}) — {req.fieldName}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded uppercase bg-amber-100 text-amber-800">{req.status}</span>
                </div>
                <div className="text-muted-foreground">Old: <span className="line-through">{req.oldValue}</span> ➔ New: <span className="font-semibold text-foreground">{req.newValue}</span></div>
                <div className="text-muted-foreground">Reason: {req.reason}</div>
                {isHRAdmin && req.status === "Pending HR Review" && (
                  <div className="flex gap-2 pt-2 border-t border-border">
                    <button
                      onClick={() => reviewProfileChange(req.id, "Approved", "Verified supporting documents.")}
                      className="px-3 py-1 rounded bg-emerald-600 text-white font-semibold"
                    >
                      Approve & Update Official Record
                    </button>
                    <button
                      onClick={() => reviewProfileChange(req.id, "Rejected", "Incomplete verification details.")}
                      className="px-3 py-1 rounded bg-destructive text-destructive-foreground font-semibold"
                    >
                      Reject Change
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeHRTab === "grievances" && (
        <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-destructive font-bold text-sm">
            <ShieldAlert className="w-5 h-5" />
            Confidential Grievance & Misconduct Investigation Register
          </div>
          <p className="text-xs text-muted-foreground">Restricted to HR Administrator and Executive Director.</p>
          <div className="space-y-3 text-xs">
            {state.grievances.map((c: GrievanceCase) => (
              <div key={c.id} className="p-4 rounded-xl border border-destructive/20 bg-destructive/5 space-y-2">
                <div className="flex justify-between items-center font-bold">
                  <span className="font-mono text-destructive">{c.reference}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded uppercase bg-destructive/20 text-destructive">{c.status}</span>
                </div>
                <div>Category: <span className="font-semibold">{c.category}</span> • Investigator: <span className="font-semibold">{c.assignedInvestigator}</span></div>
                <p className="text-muted-foreground">{c.summary}</p>
                {c.findingsSummary && <div className="text-[11px] text-foreground font-medium">Findings: {c.findingsSummary}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeHRTab === "docs" && (
        <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
          <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
            <Upload className="w-4 h-4 text-primary" />
            Upload & Manage Official Employee Document (HR-02)
          </h3>
          <form onSubmit={handleUpload} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <select value={docEmployeeId} onChange={(e) => setDocEmployeeId(e.target.value)} className="p-2 border border-border rounded bg-background">
              {state.users.map((u: UserAccount) => (
                <option key={u.id} value={u.employeeId}>{u.name} ({u.employeeId})</option>
              ))}
            </select>
            <input type="text" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="Document Title (e.g. Appointment Letter)" className="p-2 border border-border rounded bg-background" required />
            <select value={docCategory} onChange={(e) => setDocCategory(e.target.value as any)} className="p-2 border border-border rounded bg-background">
              <option value="Employment Contract">Employment Contract</option>
              <option value="Contract Renewal">Contract Renewal</option>
              <option value="Appointment Letter">Appointment Letter</option>
              <option value="Job Description">Job Description</option>
            </select>
            <button type="submit" className="p-2 bg-primary text-primary-foreground font-semibold rounded hover:bg-primary/90">
              Register to Confidential File
            </button>
          </form>
          <div className="pt-2 border-t border-border">
            <FileUploader
              category={`hr-doc:${docEmployeeId}`}
              attachments={attachmentsForCategory(`hr-doc:${docEmployeeId}`)}
              onUploaded={attachFile}
              onRemoved={removeAttachment}
              label="Attach signed contract / HR document to secure storage"
            />
          </div>
        </div>
      )}
    </div>
  );
}

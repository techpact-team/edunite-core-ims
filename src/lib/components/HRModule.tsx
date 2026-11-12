import React, { useState } from "react";
import { useIMS } from "../ims-context";
import { Users, Clock, ShieldAlert, Upload, ShieldCheck } from "lucide-react";
import {
  LeaveRequest,
  GrievanceCase,
  ProfileChangeRequest,
  UserAccount,
  EmployeeDocument,
} from "../ims-types";
import { FileUploader } from "./FileUploader";
import { HRWorkflowView } from "./workflow/hr/HRWorkflowView";
import {
  PageHeader,
  SectionCard,
  SubTabs,
  StatCard,
  StatusBadge,
  Field,
  PrimaryButton,
  SecondaryButton,
  EmptyState,
  InfoCallout,
  RefChip,
} from "./ui-primitives";

export function HRModule() {
  const {
    currentUser,
    state,
    reviewLeaveRequest,
    reviewProfileChange,
    uploadEmployeeDoc,
    attachFile,
    removeAttachment,
    attachmentsForCategory,
  } = useIMS();
  const [activeHRTab, setActiveHRTab] = useState<
    "forms" | "leaves" | "employees" | "profile-updates" | "grievances" | "docs"
  >("forms");

  const [docEmployeeId, setDocEmployeeId] = useState("E2S-030");
  const [docTitle, setDocTitle] = useState("");
  const [docCategory, setDocCategory] =
    useState<EmployeeDocument["category"]>("Employment Contract");
  const [docVersion, setDocVersion] = useState("v1.0");

  const isHRAdmin = currentUser.role === "hr_admin" || currentUser.role === "system_admin";
  const isSupervisor = currentUser.role === "supervisor";
  const isExec = currentUser.role === "executive_director";

  const inputCls =
    "w-full text-xs p-2 rounded border border-input bg-background focus:ring-1 focus:ring-ring focus:outline-none";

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

  const pendingLeaves = state.leaveRequests.filter(
    (l: LeaveRequest) => l.status !== "Approved" && !l.status.includes("Rejected"),
  ).length;
  const pendingProfile = state.profileChangeRequests.filter(
    (p: ProfileChangeRequest) => p.status === "Pending HR Review",
  ).length;

  const tabs = [
    { id: "forms", label: "HR Forms (HR 01–11)" },
    { id: "leaves", label: "Leave Register", badge: isHRAdmin ? pendingLeaves : undefined },
    { id: "employees", label: "Employee Directory" },
    {
      id: "profile-updates",
      label: "Profile Updates",
      badge: isHRAdmin ? pendingProfile : undefined,
    },
    { id: "grievances", label: "Grievances" },
    { id: "docs", label: "Documents" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="HR & People Management"
        description="Personnel administration, contract lifecycle, leave, attendance and confidential cases — 26 standard HR forms."
        icon={Users}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard
          label="Personnel"
          value={state.users.length}
          hint="All employees"
          icon={Users}
          tone="neutral"
        />
        <StatCard
          label="Leave Pending"
          value={pendingLeaves}
          hint="Awaiting review"
          icon={Clock}
          tone="pending"
        />
        <StatCard
          label="Profile Updates"
          value={pendingProfile}
          hint="Awaiting HR review"
          icon={ShieldCheck}
          tone="review"
        />
      </div>

      <SubTabs
        tabs={tabs}
        active={activeHRTab}
        onChange={(t) => setActiveHRTab(t as typeof activeHRTab)}
      />

      {activeHRTab === "forms" && <HRWorkflowView />}

      {activeHRTab === "leaves" && (
        <SectionCard
          title="Leave Requests & Approval Register"
          description="Employee → Supervisor → HR → Executive Director"
          icon={Clock}
          bodyClassName="space-y-3"
        >
          {state.leaveRequests.length === 0 ? (
            <EmptyState message="No leave requests." />
          ) : (
            state.leaveRequests.map((req: LeaveRequest) => {
              const canSupervisorAct = isSupervisor && req.status === "Submitted";
              const canHRAct = isHRAdmin && req.status === "Supervisor Approved";
              const canExecAct = isExec && req.status === "HR Validated";
              return (
                <div
                  key={req.id}
                  className="p-4 rounded-lg border border-border bg-card space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <RefChip>{req.reference}</RefChip>
                      <span className="font-semibold text-foreground">
                        {req.employeeName} ({req.employeeId})
                      </span>
                      <span className="text-muted-foreground">
                        {req.leaveType} · {req.daysRequested} days
                      </span>
                    </div>
                    <StatusBadge status={req.status} />
                  </div>
                  <div className="text-muted-foreground">
                    {req.startDate} → {req.endDate} · Covering:{" "}
                    <span className="text-foreground font-medium">{req.coveringColleague}</span>
                  </div>
                  {req.reason && (
                    <div className="text-[11px] text-muted-foreground italic">{req.reason}</div>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
                    {canSupervisorAct && (
                      <PrimaryButton
                        onClick={() =>
                          reviewLeaveRequest(
                            req.id,
                            "Supervisor Approved",
                            "Supervisor endorsed coverage.",
                          )
                        }
                      >
                        Supervisor Endorse → HR
                      </PrimaryButton>
                    )}
                    {canHRAct && (
                      <PrimaryButton
                        onClick={() =>
                          reviewLeaveRequest(
                            req.id,
                            "HR Validated",
                            "HR verified leave balance and policy.",
                          )
                        }
                      >
                        HR Validate → Management
                      </PrimaryButton>
                    )}
                    {canExecAct && (
                      <PrimaryButton
                        onClick={() =>
                          reviewLeaveRequest(
                            req.id,
                            "Approved",
                            "Executive Director sign-off granted.",
                          )
                        }
                      >
                        Executive Director Approval
                      </PrimaryButton>
                    )}
                    {(canSupervisorAct || canHRAct || canExecAct) && (
                      <SecondaryButton
                        onClick={() => reviewLeaveRequest(req.id, "Rejected", "Declined.")}
                        className="text-destructive hover:bg-destructive/10"
                      >
                        Reject
                      </SecondaryButton>
                    )}
                    {!canSupervisorAct && !canHRAct && !canExecAct && (
                      <span className="text-[11px] text-muted-foreground italic">
                        Awaiting assigned role action ({req.status}).
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </SectionCard>
      )}

      {activeHRTab === "employees" && (
        <SectionCard
          title="Employee Directory"
          description="Master personnel records — restricted fields visible to HR only"
          icon={Users}
          bodyClassName="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3"
        >
          {state.users.map((u: UserAccount) => (
            <div
              key={u.id}
              className="p-4 rounded-lg border border-border bg-card space-y-2 text-xs"
            >
              <div className="flex items-center justify-between">
                <RefChip>{u.employeeId}</RefChip>
                <StatusBadge status={u.employmentStatus} />
              </div>
              <div className="font-bold text-sm text-foreground">{u.name}</div>
              <div className="text-muted-foreground">{u.jobTitle}</div>
              <div className="text-[11px] text-muted-foreground">
                Contract: {u.contractStartDate} → {u.contractEndDate}
              </div>
              <div className="text-[11px] text-muted-foreground">
                Leave balance: {u.leaveBalance.annual} annual · {u.leaveBalance.sick} sick
              </div>
            </div>
          ))}
        </SectionCard>
      )}

      {activeHRTab === "profile-updates" && (
        <SectionCard
          title="Profile Change Review Queue"
          description="Employee-initiated updates requiring HR validation"
          icon={ShieldCheck}
          bodyClassName="space-y-3"
        >
          {state.profileChangeRequests.length === 0 ? (
            <EmptyState message="No pending profile changes." />
          ) : (
            state.profileChangeRequests.map((req: ProfileChangeRequest) => (
              <div
                key={req.id}
                className="p-4 rounded-lg border border-border bg-card space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                  <span className="text-foreground">
                    {req.employeeName} ({req.employeeId}) — {req.fieldName}
                  </span>
                  <StatusBadge status={req.status} />
                </div>
                <div className="text-muted-foreground">
                  <span className="line-through">{req.oldValue}</span> →{" "}
                  <span className="font-semibold text-foreground">{req.newValue}</span>
                </div>
                <div className="text-muted-foreground text-[11px]">Reason: {req.reason}</div>
                {isHRAdmin && req.status === "Pending HR Review" && (
                  <div className="flex gap-2 pt-2 border-t border-border">
                    <PrimaryButton
                      onClick={() =>
                        reviewProfileChange(req.id, "Approved", "Verified supporting documents.")
                      }
                    >
                      Approve & Update Record
                    </PrimaryButton>
                    <SecondaryButton
                      onClick={() =>
                        reviewProfileChange(req.id, "Rejected", "Incomplete verification.")
                      }
                      className="text-destructive hover:bg-destructive/10"
                    >
                      Reject Change
                    </SecondaryButton>
                  </div>
                )}
              </div>
            ))
          )}
        </SectionCard>
      )}

      {activeHRTab === "grievances" && (
        <SectionCard
          title="Confidential Grievance & Investigation Register"
          description="Restricted to HR Administrators and Executive Director"
          icon={ShieldAlert}
          bodyClassName="space-y-3"
        >
          <InfoCallout tone="danger" icon={ShieldAlert}>
            Case files are confidential. Investigator, decision-maker and appeal reviewer roles are
            kept separate. Conflict-of-interest flags route directly to Executive Director
            oversight.
          </InfoCallout>
          {state.grievances.length === 0 ? (
            <EmptyState message="No confidential cases on record." />
          ) : (
            state.grievances.map((c: GrievanceCase) => (
              <div
                key={c.id}
                className="p-4 rounded-lg border border-destructive/20 bg-destructive/5 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                  <RefChip>{c.reference}</RefChip>
                  <StatusBadge status={c.status} />
                </div>
                <div className="text-muted-foreground">
                  Category: <span className="font-semibold text-foreground">{c.category}</span> ·
                  Investigator:{" "}
                  <span className="font-semibold text-foreground">{c.assignedInvestigator}</span>
                </div>
                <p className="text-muted-foreground">{c.summary}</p>
                {c.findingsSummary && (
                  <div className="text-[11px] text-foreground font-medium">
                    Findings: {c.findingsSummary}
                  </div>
                )}
              </div>
            ))
          )}
        </SectionCard>
      )}

      {activeHRTab === "docs" && (
        <SectionCard
          title="Upload & Manage Employee Documents"
          description="HR-02 · signed contracts, appointment letters and HR records"
          icon={Upload}
          bodyClassName="space-y-4"
        >
          <form
            onSubmit={handleUpload}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          >
            <Field label="Employee" required>
              <select
                value={docEmployeeId}
                onChange={(e) => setDocEmployeeId(e.target.value)}
                className={inputCls}
              >
                {state.users.map((u: UserAccount) => (
                  <option key={u.id} value={u.employeeId}>
                    {u.name} ({u.employeeId})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Document Title" required>
              <input
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="e.g. Appointment Letter"
                className={inputCls}
                required
              />
            </Field>
            <Field label="Category" required>
              <select
                value={docCategory}
                onChange={(e) => setDocCategory(e.target.value as EmployeeDocument["category"])}
                className={inputCls}
              >
                <option value="Employment Contract">Employment Contract</option>
                <option value="Contract Renewal">Contract Renewal</option>
                <option value="Appointment Letter">Appointment Letter</option>
                <option value="Job Description">Job Description</option>
                <option value="Appraisal">Performance / Probation Review</option>
                <option value="Clearance">Clearance</option>
              </select>
            </Field>
            <Field label="Version">
              <input
                type="text"
                value={docVersion}
                onChange={(e) => setDocVersion(e.target.value)}
                className={inputCls}
              />
            </Field>
            <div className="sm:col-span-2 lg:col-span-4">
              <PrimaryButton type="submit" className="w-full sm:w-auto">
                <Upload className="w-3.5 h-3.5" /> Register to Confidential File
              </PrimaryButton>
            </div>
          </form>
          <div className="pt-3 border-t border-border">
            <FileUploader
              category={`hr-doc:${docEmployeeId}`}
              attachments={attachmentsForCategory(`hr-doc:${docEmployeeId}`)}
              onUploaded={attachFile}
              onRemoved={removeAttachment}
              label="Attach signed contract / HR document to secure storage"
            />
          </div>
        </SectionCard>
      )}
    </div>
  );
}

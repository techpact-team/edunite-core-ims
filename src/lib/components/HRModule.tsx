import React, { useState } from "react";
import { useIMS } from "../ims-context";
import {
  Users,
  Clock,
  ShieldAlert,
  Upload,
  ShieldCheck,
  CalendarClock,
  FileText,
  Settings,
  Landmark,
} from "lucide-react";
import {
  LeaveRequest,
  GrievanceCase,
  ProfileChangeRequest,
  UserAccount,
  EmployeeDocument,
} from "../ims-types";
import { FileUploader } from "./FileUploader";
import { HRCustomizer } from "./HRCustomizer";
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

type HRTab = "overview" | "people" | "leave" | "attendance";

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
  const [activeHRTab, setActiveHRTab] = useState<HRTab>("overview");

  const [docEmployeeId, setDocEmployeeId] = useState("");
  const [docTitle, setDocTitle] = useState("");
  const [docCategory, setDocCategory] =
    useState<EmployeeDocument["category"]>("Employment Contract");
  const [docVersion, setDocVersion] = useState("v1.0");

  const isHRAdmin = currentUser.role === "hr_admin" || currentUser.role === "system_admin";
  const isSupervisor = currentUser.role === "supervisor";
  const isExec = currentUser.role === "executive_director";
  const isHRStaff = isHRAdmin || isSupervisor || isExec || currentUser.role === "coo";

  const inputCls =
    "w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent focus:outline-none";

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
  const pendingResponses = state.hrFormResponses.length;
  const pendingDocs = state.employeeDocs.filter((d) => d.status === "Pending Review").length;
  const awaitingLeave = state.leaveRequests.filter(
    (l) =>
      l.status === "Submitted" ||
      l.status === "Supervisor Approved" ||
      l.status === "HR Validated" ||
      l.status === "In Review",
  );

  const tabs: {
    id: HRTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: "overview", label: "Overview", icon: Landmark },
    { id: "people", label: "People", icon: Users, badge: state.users.length },
    { id: "leave", label: "Leave", icon: Clock, badge: pendingLeaves },
    { id: "attendance", label: "Attendance", icon: CalendarClock },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-center gap-2 border-b border-border pb-4">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveHRTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all font-medium text-base ${
              activeHRTab === t.id
                ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
            }`}
          >
            <t.icon className="w-4 h-4" />
            <span className="font-semibold">{t.label}</span>
            {t.badge !== undefined && t.badge > 0 && (
              <span className="ml-2 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-primary text-primary-foreground">
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {activeHRTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <StatCard
              label="Personnel"
              value={state.users.length}
              hint="All employees"
              icon={Users}
              tone="neutral"
            />
            <StatCard
              label="Pending Leave"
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
            <StatCard
              label="Form Responses"
              value={pendingResponses}
              hint="Awaiting review"
              icon={FileText}
              tone="info"
            />
            <StatCard
              label="Docs Pending Review"
              value={pendingDocs}
              hint="Awaiting review"
              icon={ShieldAlert}
              tone="warning"
            />
          </div>

          <SectionCard
            title="Pending Leave Requests"
            description="Leave requests awaiting action at each stage"
            icon={Clock}
            bodyClassName="space-y-3"
          >
            {awaitingLeave.length === 0 ? (
              <EmptyState message="No pending leave requests." />
            ) : (
              awaitingLeave.map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-3 text-base"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <RefChip>{req.reference}</RefChip>
                      <span className="font-bold text-foreground text-base">
                        {req.employeeName} ({req.employeeId})
                      </span>
                    </div>
                    <StatusBadge status={req.status} />
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {req.leaveType} · {req.startDate} → {req.endDate} · {req.daysRequested} days
                  </div>
                  <div className="text-sm text-muted-foreground italic">{req.reason}</div>
                  <div className="flex gap-3 pt-3 border-t border-border">
                    {req.status === "Submitted" && isSupervisor && (
                      <PrimaryButton
                        onClick={() =>
                          reviewLeaveRequest(
                            req.id,
                            "Supervisor Approved",
                            "Supervisor endorsed coverage.",
                          )
                        }
                      >
                        Supervisor Endorse
                      </PrimaryButton>
                    )}
                    {req.status === "Supervisor Approved" && isHRAdmin && (
                      <PrimaryButton
                        onClick={() =>
                          reviewLeaveRequest(req.id, "HR Validated", "HR verified leave balance.")
                        }
                      >
                        HR Validate
                      </PrimaryButton>
                    )}
                    {req.status === "HR Validated" && isExec && (
                      <PrimaryButton
                        onClick={() =>
                          reviewLeaveRequest(req.id, "Approved", "Executive Director sign-off.")
                        }
                      >
                        Executive Approve
                      </PrimaryButton>
                    )}
                    {(req.status === "Submitted" ||
                      req.status === "Supervisor Approved" ||
                      req.status === "HR Validated") && (
                      <SecondaryButton
                        onClick={() => reviewLeaveRequest(req.id, "Rejected", "Declined.")}
                        className="text-destructive hover:bg-destructive/10"
                      >
                        Reject
                      </SecondaryButton>
                    )}
                  </div>
                </div>
              ))
            )}
          </SectionCard>

          <SectionCard
            title="HR Items Requiring Attention"
            description="Profile updates, form responses and documents needing HR review"
            icon={ShieldAlert}
            bodyClassName="space-y-3"
          >
            {pendingProfile > 0 || pendingResponses > 0 || pendingDocs > 0 ? (
              <div className="space-y-3">
                {pendingProfile > 0 && (
                  <div className="p-4 rounded-xl border border-border bg-card">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-foreground">Profile Change Requests</span>
                      <StatusBadge status="Pending Review" />
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {pendingProfile} employee-initiated update(s) awaiting HR validation.
                    </div>
                    <SecondaryButton
                      onClick={() => setActiveHRTab("people")}
                      className="mt-3 text-base px-5 py-2"
                    >
                      Review Profile Updates
                    </SecondaryButton>
                  </div>
                )}
                {pendingResponses > 0 && (
                  <div className="p-4 rounded-xl border border-border bg-card">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-foreground">Form Responses</span>
                      <StatusBadge status="Pending Review" />
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {pendingResponses} new form response(s) awaiting review.
                    </div>
                    <SecondaryButton
                      onClick={() => setActiveHRTab("people")}
                      className="mt-3 text-base px-5 py-2"
                    >
                      View Form Responses
                    </SecondaryButton>
                  </div>
                )}
                {pendingDocs > 0 && (
                  <div className="p-4 rounded-xl border border-border bg-card">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-foreground">
                        Documents Pending Review
                      </span>
                      <StatusBadge status="Pending Review" />
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {pendingDocs} document(s) awaiting HR review.
                    </div>
                    <SecondaryButton
                      onClick={() => setActiveHRTab("people")}
                      className="mt-3 text-base px-5 py-2"
                    >
                      Review Documents
                    </SecondaryButton>
                  </div>
                )}
              </div>
            ) : (
              <EmptyState message="No items requiring attention." hint="All caught up." />
            )}
          </SectionCard>
        </div>
      )}

      {activeHRTab === "people" && (
        <SectionCard
          title="Employee Directory"
          description="Master personnel records - restricted fields visible to HR only"
          icon={Users}
          bodyClassName="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3"
        >
          {state.users.length === 0 ? (
            <EmptyState message="No employees on record." />
          ) : (
            state.users.map((u: UserAccount) => (
              <div
                key={u.id}
                className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-3 text-base"
              >
                <div className="flex items-center justify-between">
                  <RefChip>{u.employeeId}</RefChip>
                  <StatusBadge status={u.employmentStatus} />
                </div>
                <div className="font-bold text-base text-foreground">{u.name}</div>
                <div className="text-sm text-muted-foreground">{u.jobTitle}</div>
                <div className="text-sm text-muted-foreground">Department: {u.departmentId}</div>
                <div className="text-sm text-muted-foreground">
                  Contract: {u.contractStartDate} → {u.contractEndDate}
                </div>
                <div className="text-sm text-muted-foreground">
                  Leave balance: {u.leaveBalance.annual} annual · {u.leaveBalance.sick} sick
                </div>
              </div>
            ))
          )}
        </SectionCard>
      )}

      {activeHRTab === "leave" && (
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
                  className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-3 text-base"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <RefChip>{req.reference}</RefChip>
                      <span className="font-bold text-foreground text-base">
                        {req.employeeName} ({req.employeeId})
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {req.leaveType} · {req.daysRequested} days
                      </span>
                    </div>
                    <StatusBadge status={req.status} />
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {req.startDate} → {req.endDate} · Covering:{" "}
                    <span className="text-foreground font-medium">{req.coveringColleague}</span>
                  </div>
                  {req.reason && (
                    <div className="text-sm text-muted-foreground italic">{req.reason}</div>
                  )}
                  <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-border">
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
                      <span className="text-sm text-muted-foreground italic">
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

      {activeHRTab === "attendance" && (
        <SectionCard
          title="Attendance & Overtime"
          description="Record attendance and display approved absences"
          icon={CalendarClock}
          bodyClassName="space-y-4"
        >
          <InfoCallout tone="info" icon={CalendarClock}>
            Attendance recording and overtime requests are managed through the HR workflow (HR
            06–07). Use the HR workflow tab for detailed attendance and overtime entries.
          </InfoCallout>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl border border-border bg-card shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-foreground text-sm">Total Employees</span>
                <span className="text-lg font-bold text-foreground">{state.users.length}</span>
              </div>
              <div className="text-sm text-muted-foreground">Active personnel on record.</div>
            </div>
            <div className="p-5 rounded-xl border border-border bg-card shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-foreground text-sm">Pending Leave</span>
                <span className="text-lg font-bold text-amber-600">{pendingLeaves}</span>
              </div>
              <div className="text-sm text-muted-foreground">Leave requests awaiting approval.</div>
            </div>
          </div>
        </SectionCard>
      )}

      {activeHRTab === "people" && (
        <div className="space-y-5">
          {/* HR Form Builder (Customizer) */}
          {isHRStaff && (
            <SectionCard
              title="HR Form Builder"
              description="Create, customise, and publish HR forms without code"
              icon={Settings}
              actions={
                <PrimaryButton
                  onClick={() => {
                    // Scroll to form builder section below
                    document
                      .getElementById("hr-form-builder")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  Open Form Builder
                </PrimaryButton>
              }
            >
              <InfoCallout tone="info" icon={Settings}>
                The HR Form Builder lets authorised HR personnel create custom forms, add questions,
                configure approval workflows, and collect staff responses - all connected to EMIS
                records.
              </InfoCallout>
            </SectionCard>
          )}

          {/* Employee Documents */}
          <SectionCard
            title="Upload & Manage Employee Documents"
            description="HR-02 · signed contracts, appointment letters and HR records"
            icon={Upload}
            bodyClassName="space-y-4"
          >
            <form
              onSubmit={handleUpload}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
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
                <PrimaryButton type="submit" className="w-full sm:w-auto text-base px-5 py-2.5">
                  <Upload className="w-4 h-4" /> Register to Confidential File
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

          {/* HR Form Builder (embedded) */}
          <SectionCard
            id="hr-form-builder"
            title="Custom HR Forms"
            description="Published forms available for staff submission"
            icon={FileText}
          >
            <HRCustomizer />
          </SectionCard>
        </div>
      )}

      {/* Profile Updates (inline in people or overview - kept for backward compat) */}
      {state.profileChangeRequests.length > 0 && activeHRTab === "people" && (
        <SectionCard
          title="Profile Change Review Queue"
          description="Employee-initiated updates requiring HR validation"
          icon={ShieldCheck}
          bodyClassName="space-y-3"
        >
          {state.profileChangeRequests.map((req: ProfileChangeRequest) => (
            <div
              key={req.id}
              className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-3 text-base"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 font-semibold">
                <span className="text-foreground text-base">
                  {req.employeeName} ({req.employeeId}) - {req.fieldName}
                </span>
                <StatusBadge status={req.status} />
              </div>
              <div className="text-sm text-muted-foreground">
                <span className="line-through">{req.oldValue}</span> →{" "}
                <span className="font-bold text-foreground">{req.newValue}</span>
              </div>
              <div className="text-sm text-muted-foreground">Reason: {req.reason}</div>
              {isHRAdmin && req.status === "Pending HR Review" && (
                <div className="flex gap-3 pt-3 border-t border-border">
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
          ))}
        </SectionCard>
      )}

      {/* Grievances (inline - restricted) */}
      {isHRAdmin && state.grievances.length > 0 && activeHRTab === "people" && (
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
          {state.grievances.map((c: GrievanceCase) => (
            <div
              key={c.id}
              className="p-4 rounded-xl border border-destructive/20 bg-destructive/5 shadow-sm space-y-3 text-base"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 font-bold">
                <RefChip>{c.reference}</RefChip>
                <StatusBadge status={c.status} />
              </div>
              <div className="text-sm text-muted-foreground">
                Category: <span className="font-semibold text-foreground">{c.category}</span> ·
                Investigator:{" "}
                <span className="font-bold text-foreground">{c.assignedInvestigator}</span>
              </div>
              <p className="text-muted-foreground">{c.summary}</p>
              {c.findingsSummary && (
                <div className="text-sm text-foreground font-medium">
                  Findings: {c.findingsSummary}
                </div>
              )}
            </div>
          ))}
        </SectionCard>
      )}
    </div>
  );
}

export default HRModule;

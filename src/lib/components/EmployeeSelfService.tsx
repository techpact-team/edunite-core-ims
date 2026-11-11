import React, { useState } from "react";
import { useIMS } from "../ims-context";
import { User, FileCheck, Calendar, Clock, ShieldCheck, Send, CheckCircle2, AlertTriangle, Lock, Download, FileText } from "lucide-react";
import { EmployeeDocument, LeaveRequest, ProfileChangeRequest, FinancialRequest, FileAttachment } from "../ims-types";
import { FileUploader } from "./FileUploader";
import { humanFileSize } from "../file-utils";

export function EmployeeSelfService() {
  const { currentUser, state, submitProfileChange, submitLeaveRequest, submitGrievance, submitFinancialRequest, attachFile, removeAttachment, attachmentsForCategory, downloadAttachment, downloadEmployeeDocument } = useIMS();
  const [activeSubTab, setActiveSubTab] = useState<"profile" | "leave" | "documents" | "forms" | "grievance">("profile");

  const [editingField, setEditingField] = useState<"phone" | "address" | "emergency" | null>(null);
  const [newValue, setNewValue] = useState("");
  const [changeReason, setChangeReason] = useState("");

  const [leaveType, setLeaveType] = useState<LeaveRequest["leaveType"]>("Annual Leave");
  const [startDate, setStartDate] = useState("2025-05-05");
  const [endDate, setEndDate] = useState("2025-05-09");
  const [resumptionDate, setResumptionDate] = useState("2025-05-12");
  const [daysRequested, setDaysRequested] = useState(5);
  const [coveringColleague, setCoveringColleague] = useState("");
  const [handoverNotes, setHandoverNotes] = useState("");
  const [leaveReason, setLeaveReason] = useState("");
  const [sickLeaveHasMedical, setSickLeaveHasMedical] = useState(false);

  const [grvCategory, setGrvCategory] = useState<any>("Grievance");
  const [grvDate, setGrvDate] = useState("2025-04-01");
  const [grvImplicated, setGrvImplicated] = useState("");
  const [grvSummary, setGrvSummary] = useState("");
  const [grvConflictCheck, setGrvConflictCheck] = useState(false);

  const [finFormCode, setFinFormCode] = useState("F04");
  const [finAmount, setFinAmount] = useState(150);
  const [finPayee, setFinPayee] = useState(currentUser.name);
  const [finPurpose, setFinPurpose] = useState("");
  const [finBudgetLine, setFinBudgetLine] = useState("EDU-301 Travel & Field Per Diem");

  const myDept = state.departments.find((d) => d.id === currentUser.departmentId);
  const mySupervisor = state.users.find((u) => u.id === currentUser.supervisorId);
  const myDocuments = state.employeeDocs.filter((d: EmployeeDocument) => d.employeeId === currentUser.employeeId);
  const myLeaves = state.leaveRequests.filter((l: LeaveRequest) => l.employeeId === currentUser.employeeId);
  const myProfileRequests = state.profileChangeRequests.filter((p: ProfileChangeRequest) => p.employeeId === currentUser.employeeId);
  const myFinRequests = state.financialRequests.filter((f: FinancialRequest) => f.requesterId === currentUser.employeeId);

  // Live attachments for current session, keyed by category tag
  const leaveAttachments = attachmentsForCategory(`leave:${currentUser.employeeId}`);
  const finAttachments = attachmentsForCategory(`fin:${currentUser.employeeId}`);
  const grvAttachments = attachmentsForCategory(`grievance:${currentUser.employeeId}`);

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingField || !newValue.trim() || !changeReason.trim()) return;
    let fieldTitle = editingField === "phone" ? "Official Mobile Phone" : editingField === "address" ? "Residential Address" : "Emergency Contact";
    let oldVal = editingField === "phone" ? (currentUser.phone ?? "None") : editingField === "address" ? (currentUser.address ?? "None") : (currentUser.emergencyContact?.phone ?? "None");
    submitProfileChange(fieldTitle, oldVal, newValue, changeReason);
    setEditingField(null);
    setNewValue("");
    setChangeReason("");
  };

  const handleLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!coveringColleague.trim() || !handoverNotes.trim()) return;
    if (leaveType === "Sick Leave" && !sickLeaveHasMedical && leaveAttachments.length === 0) {
      // Soft reminder: sick leave should route medical evidence via restricted HR storage
    }
    submitLeaveRequest({
      employeeId: currentUser.employeeId,
      employeeName: currentUser.name,
      departmentId: currentUser.departmentId,
      leaveType,
      startDate,
      endDate,
      resumptionDate,
      daysRequested: Number(daysRequested),
      coveringColleague,
      handoverNotes,
      reason: leaveReason,
      ...(leaveType === "Sick Leave" ? { medicalDocAttached: leaveAttachments.length > 0 || sickLeaveHasMedical } : {}),
    });
    setCoveringColleague("");
    setHandoverNotes("");
    setLeaveReason("");
    setSickLeaveHasMedical(false);
  };

  const handleGrievanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grvSummary.trim()) return;
    submitGrievance({
      category: grvCategory,
      incidentDate: grvDate,
      ...(grvImplicated ? { implicatedPerson: grvImplicated } : {}),
      summary: grvSummary,
      isConflictOfInterest: grvConflictCheck,
    });
    setGrvSummary("");
    setGrvImplicated("");
    setGrvConflictCheck(false);
  };

  const handleFinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!finPurpose.trim() || finAmount <= 0) return;
    const formNames: Record<string, string> = {
      F04: "Staff Travel & Field Cash Advance",
      F05: "Staff Expense Reimbursement Claim",
      F01: "Direct Payment Requisition",
    };
    submitFinancialRequest({
      formCode: finFormCode,
      formName: formNames[finFormCode] ?? "Staff Financial Requisition",
      amount: Number(finAmount),
      currency: "USD",
      payee: finPayee,
      purpose: finPurpose,
      budgetLine: finBudgetLine,
    });
    setFinPurpose("");
  };

  const renderAttachmentList = (atts: FileAttachment[], category: string) =>
    atts.length === 0 ? null : (
      <div className="space-y-1 pt-1">
        <div className="text-[10px] font-semibold text-muted-foreground uppercase">Attached ({atts.length})</div>
        {atts.map((att) => (
          <div key={att.id} className="flex items-center gap-2 p-1.5 rounded border border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20 text-[11px]">
            <FileText className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <div className="flex-1 min-w-0 truncate">{att.name}</div>
            <span className="text-muted-foreground text-[10px]">{humanFileSize(att.size)}</span>
            <button type="button" onClick={() => downloadAttachment(att.id)} className="text-primary hover:underline" title="Download">DL</button>
            <button type="button" onClick={() => removeAttachment(att.id)} className="text-muted-foreground hover:text-destructive" title="Remove">✕</button>
          </div>
        ))}
      </div>
    );

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-emerald-900 to-emerald-950 text-white rounded-xl p-6 shadow-sm border border-emerald-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs uppercase font-bold tracking-wider text-emerald-300 px-2 py-0.5 bg-emerald-800/60 rounded">
              Employee Self-Service (ESS)
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Welcome back, {currentUser.name}</h1>
            <p className="text-xs text-emerald-200">
              Employee ID: <span className="font-mono font-bold text-white">{currentUser.employeeId}</span> • {currentUser.jobTitle} • {myDept?.name ?? "General"}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="bg-black/30 border border-white/10 rounded-lg p-2.5">
              <div className="text-xl font-bold text-emerald-400">{currentUser.leaveBalance.annual}</div>
              <div className="text-[10px] text-emerald-200 uppercase tracking-wide">Annual Leave Bal</div>
            </div>
            <div className="bg-black/30 border border-white/10 rounded-lg p-2.5">
              <div className="text-xl font-bold text-amber-300">{myLeaves.length}</div>
              <div className="text-[10px] text-emerald-200 uppercase tracking-wide">My Leave Requests</div>
            </div>
            <div className="bg-black/30 border border-white/10 rounded-lg p-2.5">
              <div className="text-xl font-bold text-sky-300">{myDocuments.length}</div>
              <div className="text-[10px] text-emerald-200 uppercase tracking-wide">My Contracts</div>
            </div>
            <div className="bg-black/30 border border-white/10 rounded-lg p-2.5">
              <div className="text-xl font-bold text-purple-300">{myFinRequests.length}</div>
              <div className="text-[10px] text-emerald-200 uppercase tracking-wide">Claims / Advances</div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex border-b border-border space-x-4 text-xs font-semibold">
        {(["profile", "leave", "documents", "forms", "grievance"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveSubTab(tab)}
            className={`pb-2.5 border-b-2 capitalize transition-colors ${
              activeSubTab === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab === "profile" ? "Personal Profile & Changes" : tab === "leave" ? "Leave Requests" : tab === "documents" ? "Contracts & HR Records" : tab === "forms" ? "Finance Requests (F01-F05)" : "Grievance / Incident"}
          </button>
        ))}
      </div>

      {activeSubTab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
              <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                <User className="w-4 h-4 text-primary" />
                Employment Record (Read-Only Controlled Fields)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-muted/40 rounded-lg space-y-1">
                  <span className="text-muted-foreground font-medium">Full Name</span>
                  <div className="font-semibold text-foreground">{currentUser.name}</div>
                </div>
                <div className="p-3 bg-muted/40 rounded-lg space-y-1">
                  <span className="text-muted-foreground font-medium">Employee ID</span>
                  <div className="font-mono font-bold text-primary">{currentUser.employeeId}</div>
                </div>
                <div className="p-3 bg-muted/40 rounded-lg space-y-1">
                  <span className="text-muted-foreground font-medium">Job Title</span>
                  <div className="font-semibold text-foreground">{currentUser.jobTitle}</div>
                </div>
                <div className="p-3 bg-muted/40 rounded-lg space-y-1">
                  <span className="text-muted-foreground font-medium">Department</span>
                  <div className="font-semibold text-foreground">{myDept?.name ?? "General"}</div>
                </div>
                <div className="p-3 bg-muted/40 rounded-lg space-y-1">
                  <span className="text-muted-foreground font-medium">Supervisor</span>
                  <div className="font-semibold text-foreground">{mySupervisor?.name ?? "Executive Directorate"}</div>
                </div>
                <div className="p-3 bg-muted/40 rounded-lg space-y-1">
                  <span className="text-muted-foreground font-medium">Contract Tenure</span>
                  <div className="font-semibold text-foreground">{currentUser.contractStartDate} to {currentUser.contractEndDate}</div>
                </div>
              </div>
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Security Protocol:</span> Controlled employment attributes (ID, Title, Salary, Supervisor, Tenure) can only be altered through authorised HR Administrator workflows.
                </div>
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
              <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Permitted Profile Fields (Governed Update Process)
              </h3>
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-3 border border-border rounded-lg bg-card">
                  <div>
                    <span className="text-muted-foreground">Mobile Phone</span>
                    <div className="font-semibold text-foreground mt-0.5">{currentUser.phone ?? "Not set"}</div>
                  </div>
                  <button onClick={() => { setEditingField("phone"); setNewValue(currentUser.phone ?? ""); }} className="text-primary hover:underline font-semibold">
                    Edit Phone
                  </button>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg bg-card">
                  <div>
                    <span className="text-muted-foreground">Residential Address</span>
                    <div className="font-semibold text-foreground mt-0.5">{currentUser.address ?? "Not set"}</div>
                  </div>
                  <button onClick={() => { setEditingField("address"); setNewValue(currentUser.address ?? ""); }} className="text-primary hover:underline font-semibold">
                    Edit Address
                  </button>
                </div>
              </div>

              {editingField && (
                <form onSubmit={handleProfileSubmit} className="mt-4 p-4 border border-primary/30 rounded-lg bg-primary/5 space-y-3">
                  <div className="font-bold text-xs text-primary flex items-center justify-between">
                    <span>Submit Proposed Change for {editingField.toUpperCase()}</span>
                    <button type="button" onClick={() => setEditingField(null)} className="text-muted-foreground text-[11px]">Cancel</button>
                  </div>
                  <input type="text" value={newValue} onChange={(e) => setNewValue(e.target.value)} className="w-full text-xs p-2 rounded border border-border bg-background" placeholder="Enter updated value" required />
                  <input type="text" value={changeReason} onChange={(e) => setChangeReason(e.target.value)} className="w-full text-xs p-2 rounded border border-border bg-background" placeholder="State reason for update" required />
                  <button type="submit" className="px-4 py-1.5 rounded bg-primary text-primary-foreground text-xs font-semibold">
                    Submit for HR Approval
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-card border border-border rounded-xl p-4 shadow-xs space-y-3">
              <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                Profile Change History
              </h4>
              {myProfileRequests.length === 0 ? (
                <p className="text-xs text-muted-foreground">No recent update requests.</p>
              ) : (
                <div className="space-y-2">
                  {myProfileRequests.map((req: ProfileChangeRequest) => (
                    <div key={req.id} className="p-2.5 rounded-lg border border-border text-xs space-y-1 bg-muted/20">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-foreground">{req.fieldName}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded font-semibold bg-emerald-100 text-emerald-800">{req.status}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground">New: {req.newValue}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "leave" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
              <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                Submit Leave Form (HR-09)
              </h3>
              <form onSubmit={handleLeaveSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="font-medium text-foreground block mb-1">Leave Type</label>
                  <select value={leaveType} onChange={(e) => setLeaveType(e.target.value as any)} className="w-full p-2 border border-border rounded bg-background">
                    <option value="Annual Leave">Annual Leave ({currentUser.leaveBalance.annual} days remaining)</option>
                    <option value="Sick Leave">Sick Leave ({currentUser.leaveBalance.sick} days)</option>
                    <option value="Compassionate">Compassionate Leave</option>
                    <option value="Maternity/Paternity">Maternity/Paternity</option>
                    <option value="Study Leave">Study Leave</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full p-2 border border-border rounded bg-background" required />
                  <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full p-2 border border-border rounded bg-background" required />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" min={1} value={daysRequested} onChange={(e) => setDaysRequested(Number(e.target.value))} className="w-full p-2 border border-border rounded bg-background" placeholder="Days" required />
                  <input type="date" value={resumptionDate} onChange={(e) => setResumptionDate(e.target.value)} className="w-full p-2 border border-border rounded bg-background" required />
                </div>
                <input type="text" value={coveringColleague} onChange={(e) => setCoveringColleague(e.target.value)} placeholder="Covering Colleague Name" className="w-full p-2 border border-border rounded bg-background" required />
                <textarea rows={2} value={handoverNotes} onChange={(e) => setHandoverNotes(e.target.value)} placeholder="Handover notes & task status" className="w-full p-2 border border-border rounded bg-background" required />
                <textarea rows={2} value={leaveReason} onChange={(e) => setLeaveReason(e.target.value)} placeholder="Reason (optional)" className="w-full p-2 border border-border rounded bg-background" />
                {leaveType === "Sick Leave" && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={sickLeaveHasMedical} onChange={(e) => setSickLeaveHasMedical(e.target.checked)} />
                    <span>Medical certificate submitted via restricted HR route</span>
                  </label>
                )}
                <FileUploader
                  category={`leave:${currentUser.employeeId}`}
                  attachments={leaveAttachments}
                  onUploaded={attachFile}
                  onRemoved={removeAttachment}
                  label="Supporting document / medical certificate"
                />
                <button type="submit" className="w-full py-2 bg-primary text-primary-foreground font-semibold rounded flex items-center justify-center gap-1.5">
                  <Send className="w-3.5 h-3.5" /> Submit to Supervisor
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-3">
              <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-primary" />
                Leave Tracking & Approval Stages
              </h3>
              <div className="space-y-3">
                {myLeaves.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No leave requests yet.</p>
                ) : (
                  myLeaves.map((lve: LeaveRequest) => (
                    <div key={lve.id} className="p-4 rounded-xl border border-border bg-card space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-primary">{lve.reference}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-amber-100 text-amber-800">{lve.status}</span>
                      </div>
                      <div className="text-muted-foreground">{lve.leaveType} ({lve.daysRequested} days) from {lve.startDate} to {lve.endDate}. Covering colleague: {lve.coveringColleague}</div>
                      <div className="border-t border-border pt-2 text-[11px] text-muted-foreground">
                        Approval Audit: {lve.approvalFlow.map((step) => `${step.stage}: ${step.comments ?? "In progress"}`).join(" ➔ ")}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "documents" && (
        <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
          <h3 className="font-bold text-foreground text-sm">My Official Employment Contracts & HR Records</h3>
          <p className="text-[11px] text-muted-foreground">Access is enforced: you may only view and download documents belonging to your own employee record ({currentUser.employeeId}).</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {myDocuments.length === 0 ? (
              <p className="text-xs text-muted-foreground col-span-full">No documents on file for your employee record.</p>
            ) : (
              myDocuments.map((doc: EmployeeDocument) => (
                <div key={doc.id} className="p-4 rounded-xl border border-border space-y-2 text-xs">
                  <div className="flex justify-between text-[10px] text-primary font-bold">
                    <span>{doc.category}</span>
                    <span>{doc.fileSize}</span>
                  </div>
                  <h4 className="font-bold text-foreground">{doc.title}</h4>
                  <div className="text-muted-foreground text-[11px]">Upload Date: {doc.uploadDate} • {doc.version}</div>
                  {doc.confidential && (
                    <div className="text-[10px] text-amber-700 dark:text-amber-400 flex items-center gap-1"><Lock className="w-3 h-3" /> Confidential — restricted access</div>
                  )}
                  <button
                    onClick={() => downloadEmployeeDocument(doc, currentUser.employeeId)}
                    className="w-full mt-2 py-1.5 rounded bg-secondary text-secondary-foreground font-semibold flex items-center justify-center gap-1.5 hover:bg-secondary/80"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Verified PDF
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeSubTab === "forms" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
            <h3 className="font-bold text-foreground text-sm">Submit Financial Request (F01 - F05)</h3>
            <form onSubmit={handleFinSubmit} className="space-y-3 text-xs">
              <select value={finFormCode} onChange={(e) => setFinFormCode(e.target.value)} className="w-full p-2 border border-border rounded bg-background">
                <option value="F04">F04 - Staff Travel & Field Cash Advance</option>
                <option value="F05">F05 - Staff Expense Reimbursement Claim</option>
                <option value="F01">F01 - Direct Payment Voucher</option>
              </select>
              <input type="number" min={1} value={finAmount} onChange={(e) => setFinAmount(Number(e.target.value))} placeholder="Amount in USD" className="w-full p-2 border border-border rounded bg-background" required />
              <input type="text" value={finPayee} onChange={(e) => setFinPayee(e.target.value)} placeholder="Payee Name" className="w-full p-2 border border-border rounded bg-background" required />
              <textarea rows={3} value={finPurpose} onChange={(e) => setFinPurpose(e.target.value)} placeholder="State business purpose & deliverables" className="w-full p-2 border border-border rounded bg-background" required />
              <FileUploader
                category={`fin:${currentUser.employeeId}`}
                attachments={finAttachments}
                onUploaded={attachFile}
                onRemoved={removeAttachment}
                label="Receipts / supporting evidence"
              />
              <button type="submit" className="w-full py-2 bg-primary text-primary-foreground font-semibold rounded">
                Submit for Staff Finance Verification
              </button>
            </form>
          </div>
          <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-foreground text-sm">My Submitted Financial Requests</h3>
            <div className="space-y-2 text-xs">
              {myFinRequests.length === 0 ? (
                <p className="text-xs text-muted-foreground">No financial requests submitted yet.</p>
              ) : (
                myFinRequests.map((req: FinancialRequest) => (
                  <div key={req.id} className="p-3 border border-border rounded-lg space-y-1">
                    <div className="flex justify-between font-bold">
                      <span className="text-primary">{req.reference} ({req.formCode})</span>
                      <span>{req.currency} {req.amount.toLocaleString()}</span>
                    </div>
                    <div className="text-muted-foreground">{req.purpose}</div>
                    <div className="text-[10px] text-amber-700 font-semibold">Status: {req.status}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "grievance" && (
        <div className="max-w-2xl mx-auto bg-card border border-destructive/30 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-destructive font-bold text-sm">
            <AlertTriangle className="w-5 h-5" />
            Confidential Grievance & Misconduct Reporting
          </div>
          <p className="text-xs text-muted-foreground">
            Confidential intake with conflict-of-interest bypass. Bypasses immediate supervisors when flagged, routing directly to Executive Leadership.
          </p>
          <form onSubmit={handleGrievanceSubmit} className="space-y-3 text-xs">
            <input type="date" value={grvDate} onChange={(e) => setGrvDate(e.target.value)} className="w-full p-2 border border-border rounded bg-background" required />
            <input type="text" value={grvImplicated} onChange={(e) => setGrvImplicated(e.target.value)} placeholder="Implicated person (optional)" className="w-full p-2 border border-border rounded bg-background" />
            <textarea rows={4} value={grvSummary} onChange={(e) => setGrvSummary(e.target.value)} placeholder="Factual description of the incident" className="w-full p-2 border border-border rounded bg-background" required />
            <FileUploader
              category={`grievance:${currentUser.employeeId}`}
              attachments={grvAttachments}
              onUploaded={attachFile}
              onRemoved={removeAttachment}
              label="Evidence / supporting documents (restricted HR storage)"
            />
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={grvConflictCheck} onChange={(e) => setGrvConflictCheck(e.target.checked)} />
              <span>Flag Conflict of Interest: Route directly to Executive Leadership</span>
            </label>
            <button type="submit" className="w-full py-2 bg-destructive text-destructive-foreground font-semibold rounded">
              Submit Secure Report
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
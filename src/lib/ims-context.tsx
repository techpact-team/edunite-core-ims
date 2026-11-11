import React, { createContext, useContext, useState, useEffect } from "react";
import { IMSState, getInitialState, saveState } from "./ims-store";
import {
  UserAccount,
  UserRole,
  LeaveRequest,
  FinancialRequest,
  ProcurementRequisition,
  GrievanceCase,
  EmployeeDocument,
  Department,
} from "./ims-types";
import { toast } from "sonner";
import { handleProfileChangeSubmit, createAuditLog } from "./actions/profile-actions";
import { handleLeaveSubmit, handleLeaveReview } from "./actions/leave-actions";

export const BRAND_LOGO_URL =
  "https://vibe.filesafe.space/1794402760003288526/attachments/e77fc155-ec50-48a8-9745-7e57155f01f8.jpg";

interface IMSContextType {
  state: IMSState;
  currentUser: UserAccount;
  switchUser: (userId: string) => void;
  submitProfileChange: (fieldName: string, oldValue: string, newValue: string, reason: string) => void;
  reviewProfileChange: (requestId: string, status: "Approved" | "Rejected", notes: string) => void;
  acknowledgePolicy: (policyId: string) => void;
  submitLeaveRequest: (data: Omit<LeaveRequest, "id" | "reference" | "status" | "approvalFlow" | "createdAt">) => void;
  reviewLeaveRequest: (
    requestId: string,
    action: "Supervisor Approved" | "HR Validated" | "Approved" | "Rejected" | "Returned for Correction",
    comments: string
  ) => void;
  submitFinancialRequest: (data: {
    formCode: string;
    formName: string;
    amount: number;
    currency: "USD" | "KES" | "EUR" | "GBP";
    payee: string;
    purpose: string;
    budgetLine: string;
    projectOrGrantId?: string;
  }) => void;
  advanceFinancialRequest: (
    requestId: string,
    action: "Staff Recommended" | "Admin Recommended" | "Management Recommended" | "ED Approved" | "Rejected" | "Returned",
    comments: string
  ) => void;
  disbursePayment: (
    requestId: string,
    paymentMethod: "Bank Wire / EFT" | "Cheque" | "Mobile Money" | "Petty Cash",
    voucherNo: string,
    evidenceRef: string
  ) => void;
  submitGrievance: (data: {
    category: GrievanceCase["category"];
    incidentDate: string;
    implicatedPerson?: string;
    summary: string;
    isConflictOfInterest: boolean;
  }) => void;
  submitProcurement: (data: {
    title: string;
    estimatedCost: number;
    currency: string;
    quotationsReceived: number;
    vendorSelected?: string;
  }) => void;
  uploadEmployeeDoc: (doc: Omit<EmployeeDocument, "id" | "uploadDate">) => void;
  markNotificationRead: (id: string) => void;
  addDepartment: (dept: Omit<Department, "id" | "budgetSpent" | "employeeCount">) => void;
}

const IMSContext = createContext<IMSContextType | undefined>(undefined);

export function IMSProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<IMSState>(() => getInitialState());

  useEffect(() => {
    saveState(state);
  }, [state]);

  const currentUser: UserAccount =
    state.users.find((u) => u.id === state.currentUserId) ?? state.users[0]!;

  const switchUser = (userId: string) => {
    const target = state.users.find((u) => u.id === userId);
    if (!target) return;
    setState((prev) => ({ ...prev, currentUserId: userId }));
    toast.info(`Switched persona to ${target.name} (${target.role})`);
  };

  const submitProfileChange = (
    fieldName: string,
    oldValue: string,
    newValue: string,
    reason: string
  ) => {
    const patch = handleProfileChangeSubmit(state, currentUser, fieldName, oldValue, newValue, reason);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Profile change request submitted to HR for validation.");
  };

  const reviewProfileChange = (
    requestId: string,
    status: "Approved" | "Rejected",
    notes: string
  ) => {
    const req = state.profileChangeRequests.find((r) => r.id === requestId);
    if (!req) return;

    let updatedUsers = [...state.users];
    if (status === "Approved") {
      updatedUsers = updatedUsers.map((u) => {
        if (u.employeeId === req.employeeId) {
          if (req.fieldName.toLowerCase().includes("phone")) {
            return { ...u, phone: req.newValue };
          }
          if (req.fieldName.toLowerCase().includes("address")) {
            return { ...u, address: req.newValue };
          }
        }
        return u;
      });
    }

    const updatedRequests = state.profileChangeRequests.map((r) =>
      r.id === requestId
        ? {
            ...r,
            status,
            reviewedBy: currentUser.name,
            reviewedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
            reviewNotes: notes,
          }
        : r
    );

    const audit = createAuditLog(
      currentUser,
      `PROFILE_CHANGE_${status.toUpperCase()}`,
      "EMPLOYEE_PROFILE",
      req.employeeId,
      `HR ${status.toLowerCase()} update for ${req.fieldName}: ${notes}`
    );

    setState((prev) => ({
      ...prev,
      users: updatedUsers,
      profileChangeRequests: updatedRequests,
      auditLogs: [audit, ...prev.auditLogs],
    }));

    toast.success(`Profile update request marked as ${status}.`);
  };

  const acknowledgePolicy = (policyId: string) => {
    if (currentUser.acknowledgedPolicyIds.includes(policyId)) return;

    const updatedUser = {
      ...currentUser,
      acknowledgedPolicyIds: [...currentUser.acknowledgedPolicyIds, policyId],
    };

    const audit = createAuditLog(
      currentUser,
      "POLICY_ACKNOWLEDGED",
      "ORGANIZATIONAL_POLICY",
      policyId,
      `Acknowledged receipt and compliance with policy by ${currentUser.name}`
    );

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === currentUser.id ? updatedUser : u)),
      auditLogs: [audit, ...prev.auditLogs],
    }));

    toast.success("Policy acknowledged and recorded in your employee audit trail.");
  };

  const submitLeaveRequest = (
    data: Omit<LeaveRequest, "id" | "reference" | "status" | "approvalFlow" | "createdAt">
  ) => {
    const patch = handleLeaveSubmit(state, currentUser, data);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Leave request submitted to supervisor.");
  };

  const reviewLeaveRequest = (
    requestId: string,
    action: "Supervisor Approved" | "HR Validated" | "Approved" | "Rejected" | "Returned for Correction",
    comments: string
  ) => {
    const patch = handleLeaveReview(state, currentUser, requestId, action, comments);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success(`Leave request updated: ${action}`);
  };

  const submitFinancialRequest = (data: {
    formCode: string;
    formName: string;
    amount: number;
    currency: "USD" | "KES" | "EUR" | "GBP";
    payee: string;
    purpose: string;
    budgetLine: string;
    projectOrGrantId?: string;
  }) => {
    const ref = `E2S-FIN-2025-${Math.floor(1000 + Math.random() * 9000)}`;
    const newReq: FinancialRequest = {
      id: `fin-req-${Date.now()}`,
      formCode: data.formCode,
      formName: data.formName,
      reference: ref,
      requesterId: currentUser.employeeId,
      requesterName: currentUser.name,
      departmentId: currentUser.departmentId,
      ...(data.projectOrGrantId ? { projectOrGrantId: data.projectOrGrantId } : {}),
      amount: data.amount,
      currency: data.currency,
      payee: data.payee,
      purpose: data.purpose,
      budgetLine: data.budgetLine,
      status: "Submitted to Staff Finance",
      supportingDocsCount: 2,
      createdAt: new Date().toISOString().replace("T", " ").substring(0, 10),
      approvalHistory: [
        {
          stepName: "Request Submission",
          actorName: currentUser.name,
          role: currentUser.role,
          action: "Submitted",
          date: new Date().toISOString().replace("T", " ").substring(0, 16),
          comments: `Requisition initiated for ${data.currency} ${data.amount.toLocaleString()}`,
        },
      ],
    };

    const audit = createAuditLog(
      currentUser,
      "FINANCIAL_REQUISITION_SUBMITTED",
      "FINANCE_DISBURSEMENT",
      ref,
      `Requested ${data.currency} ${data.amount} for ${data.payee} on budget line ${data.budgetLine}`
    );

    setState((prev) => ({
      ...prev,
      financialRequests: [newReq, ...prev.financialRequests],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    toast.success(`Financial Requisition ${ref} routed to Staff Finance.`);
  };

  const advanceFinancialRequest = (
    requestId: string,
    action: "Staff Recommended" | "Admin Recommended" | "Management Recommended" | "ED Approved" | "Rejected" | "Returned",
    comments: string
  ) => {
    const req = state.financialRequests.find((f) => f.id === requestId);
    if (!req) return;

    if (req.requesterId === currentUser.employeeId) {
      toast.error("Segregation of duties violation: You cannot approve or recommend your own transaction!");
      return;
    }

    let newStatus = req.status;
    if (action === "Staff Recommended") newStatus = "Admin Finance Review";
    else if (action === "Admin Recommended" || action === "Management Recommended") newStatus = "Awaiting Executive Director Approval";
    else if (action === "ED Approved") {
      if (currentUser.role !== "executive_director") {
        toast.error("Authority Matrix Violation: Final financial approval is restricted to the Executive Director!");
        return;
      }
      newStatus = "Approved by Executive Director";
    } else if (action === "Rejected") newStatus = "Rejected";
    else if (action === "Returned") newStatus = "Returned for Correction";

    const historyEntry = {
      stepName: `${currentUser.role.toUpperCase()} Action`,
      actorName: currentUser.name,
      role: currentUser.role,
      action: action === "ED Approved" ? ("Approved" as const) : ("Recommended" as const),
      date: new Date().toISOString().replace("T", " ").substring(0, 16),
      comments,
    };

    const updated = state.financialRequests.map((f) =>
      f.id === requestId
        ? {
            ...f,
            status: newStatus,
            approvalHistory: [...f.approvalHistory, historyEntry],
          }
        : f
    );

    const audit = createAuditLog(
      currentUser,
      `FINANCE_${action.toUpperCase().replace(/\s+/g, "_")}`,
      "FINANCE_DISBURSEMENT",
      req.reference,
      `Action ${action} by ${currentUser.name} (${currentUser.role}). Comments: ${comments}`
    );

    setState((prev) => ({
      ...prev,
      financialRequests: updated,
      auditLogs: [audit, ...prev.auditLogs],
    }));

    toast.success(`Financial Voucher ${req.reference}: ${action}`);
  };

  const disbursePayment = (
    requestId: string,
    paymentMethod: "Bank Wire / EFT" | "Cheque" | "Mobile Money" | "Petty Cash",
    voucherNo: string,
    evidenceRef: string
  ) => {
    const req = state.financialRequests.find((f) => f.id === requestId);
    if (!req) return;

    if (req.status !== "Approved by Executive Director") {
      toast.error("Internal Control Error: Disbursement cannot occur before formal Executive Director approval!");
      return;
    }

    const paymentDetails = {
      voucherNo,
      paymentMethod,
      processedBy: currentUser.name,
      processedDate: new Date().toISOString().replace("T", " ").substring(0, 16),
      paymentEvidenceRef: evidenceRef,
    };

    const historyEntry = {
      stepName: "Staff Finance Payment Disbursement",
      actorName: currentUser.name,
      role: currentUser.role,
      action: "Payment Disbursed" as const,
      date: new Date().toISOString().replace("T", " ").substring(0, 16),
      comments: `Payment released via ${paymentMethod} under voucher ${voucherNo}. Evidence receipt: ${evidenceRef}`,
    };

    const updated = state.financialRequests.map((f) =>
      f.id === requestId
        ? {
            ...f,
            status: "Paid & Reconciled" as const,
            paymentDetails,
            approvalHistory: [...f.approvalHistory, historyEntry],
          }
        : f
    );

    const audit = createAuditLog(
      currentUser,
      "PAYMENT_DISBURSED_RECONCILED",
      "FINANCE_DISBURSEMENT",
      req.reference,
      `Disbursed ${req.currency} ${req.amount} via ${paymentMethod}. Voucher: ${voucherNo}, Evidence: ${evidenceRef}`
    );

    setState((prev) => ({
      ...prev,
      financialRequests: updated,
      auditLogs: [audit, ...prev.auditLogs],
    }));

    toast.success(`Payment disbursed and voucher ${voucherNo} reconciled.`);
  };

  const submitGrievance = (data: {
    category: GrievanceCase["category"];
    incidentDate: string;
    implicatedPerson?: string;
    summary: string;
    isConflictOfInterest: boolean;
  }) => {
    const ref = `E2S-HR-CONF-2025-${Math.floor(100 + Math.random() * 900)}`;
    const newCase: GrievanceCase = {
      id: `grv-${Date.now()}`,
      reference: ref,
      reportingEmployeeId: currentUser.employeeId,
      reportingEmployeeName: "Confidential Reporter",
      category: data.category,
      incidentDate: data.incidentDate,
      ...(data.implicatedPerson ? { implicatedPerson: data.implicatedPerson } : {}),
      assignedInvestigator: data.isConflictOfInterest ? "Executive Director Oversight" : "HR Lead",
      summary: data.summary,
      evidenceFilesCount: 1,
      status: "Confidential - Logged",
      isConflictOfInterestFlagged: data.isConflictOfInterest,
      alternativeRouteUsed: data.isConflictOfInterest,
      createdAt: new Date().toISOString().replace("T", " ").substring(0, 10),
    };

    const audit = createAuditLog(
      currentUser,
      "CONFIDENTIAL_GRIEVANCE_FILED",
      "HR_CASE_MANAGEMENT",
      ref,
      `Confidential incident registered under category: ${data.category}. Conflict check flag: ${data.isConflictOfInterest}`
    );

    setState((prev) => ({
      ...prev,
      grievances: [newCase, ...prev.grievances],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    toast.success(`Grievance record ${ref} securely created in confidential HR register.`);
  };

  const submitProcurement = (data: {
    title: string;
    estimatedCost: number;
    currency: string;
    quotationsReceived: number;
    vendorSelected?: string;
  }) => {
    const ref = `E2S-PRC-2025-${Math.floor(1000 + Math.random() * 9000)}`;
    const newPrc: ProcurementRequisition = {
      id: `prc-${Date.now()}`,
      reference: ref,
      title: data.title,
      requesterName: currentUser.name,
      department:
        state.departments.find((d) => d.id === currentUser.departmentId)?.name || "General Department",
      estimatedCost: data.estimatedCost,
      currency: data.currency,
      ...(data.vendorSelected ? { vendorSelected: data.vendorSelected } : {}),
      quotationsReceived: data.quotationsReceived,
      status: "Budget Check",
      conflictOfInterestDeclared: true,
      createdAt: new Date().toISOString().replace("T", " ").substring(0, 10),
    };

    const audit = createAuditLog(
      currentUser,
      "PROCUREMENT_REQUISITION_CREATED",
      "PROCUREMENT",
      ref,
      `Requisition for ${data.title} (${data.currency} ${data.estimatedCost}) with ${data.quotationsReceived} quotations.`
    );

    setState((prev) => ({
      ...prev,
      procurementRequisitions: [newPrc, ...prev.procurementRequisitions],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    toast.success(`Procurement Requisition ${ref} created successfully.`);
  };

  const uploadEmployeeDoc = (doc: Omit<EmployeeDocument, "id" | "uploadDate">) => {
    const newDoc: EmployeeDocument = {
      ...doc,
      id: `edoc-${Date.now()}`,
      uploadDate: new Date().toISOString().replace("T", " ").substring(0, 10),
    };

    const audit = createAuditLog(
      currentUser,
      "EMPLOYEE_DOCUMENT_UPLOADED",
      "CONTRACTS_DOCUMENTS",
      doc.employeeId,
      `Uploaded ${doc.category}: ${doc.title} (${doc.version})`
    );

    setState((prev) => ({
      ...prev,
      employeeDocs: [newDoc, ...prev.employeeDocs],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    toast.success(`Document "${doc.title}" recorded for employee ${doc.employeeId}.`);
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const addDepartment = (dept: Omit<Department, "id" | "budgetSpent" | "employeeCount">) => {
    const newDept: Department = {
      ...dept,
      id: `dept-${Date.now()}`,
      budgetSpent: 0,
      employeeCount: 1,
    };

    const audit = createAuditLog(
      currentUser,
      "DEPARTMENT_CREATED",
      "ORGANIZATION_STRUCTURE",
      dept.code,
      `Created department ${dept.name} with head ${dept.headName}`
    );

    setState((prev) => ({
      ...prev,
      departments: [...prev.departments, newDept],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    toast.success(`Department ${dept.name} added to organization.`);
  };

  return (
    <IMSContext.Provider
      value={{
        state,
        currentUser,
        switchUser,
        submitProfileChange,
        reviewProfileChange,
        acknowledgePolicy,
        submitLeaveRequest,
        reviewLeaveRequest,
        submitFinancialRequest,
        advanceFinancialRequest,
        disbursePayment,
        submitGrievance,
        submitProcurement,
        uploadEmployeeDoc,
        markNotificationRead,
        addDepartment,
      }}
    >
      {children}
    </IMSContext.Provider>
  );
}

export function useIMS() {
  const context = useContext(IMSContext);
  if (!context) {
    throw new Error("useIMS must be used within an IMSProvider");
  }
  return context;
}

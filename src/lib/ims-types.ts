// Edunite2Serve Integrated Management System (IMS) - Unified Types & Mock Database Architecture

export type UserRole =
  | "system_admin" // Lead Administrator / System Administrator
  | "executive_director" // Executive Director
  | "hr_admin" // HR Administrator / HR Officer
  | "admin_finance" // Admin Finance / Finance Manager
  | "staff_finance" // Staff Finance / Finance Officer
  | "management_finance" // Management Finance / Financial Reviewer
  | "supervisor" // Supervisor / Department Head
  | "employee" // Employee / Staff Self-Service User
  | "auditor"; // Auditor / Compliance Reviewer

export interface UserAccount {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId: string;
  jobTitle: string;
  avatarUrl?: string;
  supervisorId?: string;
  phone?: string;
  address?: string;
  emergencyContact?: {
    name: string;
    relationship: string;
    phone: string;
  };
  employmentStatus: "Full-Time Active" | "Probation" | "Contract" | "Part-Time";
  contractStartDate: string;
  contractEndDate: string;
  leaveBalance: {
    annual: number;
    sick: number;
    compassionate: number;
    maternityPaternity: number;
  };
  acknowledgedPolicyIds: string[];
}

export interface Department {
  id: string;
  name: string;
  code: string;
  headEmployeeId: string;
  headName: string;
  budgetAllocated: number;
  budgetSpent: number;
  currency: string;
  employeeCount: number;
  description: string;
  active: boolean;
}

export interface PolicyDocument {
  id: string;
  reference: string;
  title: string;
  category: "HR" | "Finance" | "Procurement" | "Operations" | "Governance" | "Safety";
  version: string;
  documentOwner: string;
  approvedBy: string;
  approvalReference: string;
  approvalDate: string;
  effectiveDate: string;
  reviewDate: string;
  status: "Draft (Proposed)" | "Approved & Active" | "Under Review" | "Superseded";
  isProposed?: boolean; // Notice regarding board approval
  summary: string;
  fileSize: string;
  downloadUrl?: string;
  acknowledgementRequired: boolean;
}

export interface EmployeeDocument {
  id: string;
  employeeId: string;
  title: string;
  category:
    | "Employment Contract"
    | "Contract Renewal"
    | "Appointment Letter"
    | "Job Description"
    | "Appraisal"
    | "Clearance";
  version: string;
  uploadDate: string;
  expiryDate?: string;
  fileSize: string;
  status: "Active" | "Signed & Verified" | "Pending Review" | "Expiring Soon";
  confidential: boolean;
}

export interface ProfileChangeRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  fieldName: string;
  oldValue: string;
  newValue: string;
  reason: string;
  submittedAt: string;
  status: "Pending HR Review" | "Approved" | "Rejected";
  reviewedBy?: string;
  reviewNotes?: string;
  reviewedAt?: string;
}

export interface LeaveRequest {
  id: string;
  reference: string;
  employeeId: string;
  employeeName: string;
  departmentId: string;
  leaveType:
    "Annual Leave" | "Sick Leave" | "Compassionate" | "Maternity/Paternity" | "Study Leave";
  startDate: string;
  endDate: string;
  resumptionDate: string;
  daysRequested: number;
  coveringColleague: string;
  handoverNotes: string;
  reason: string;
  medicalDocAttached?: boolean;
  status:
    | "Submitted"
    | "Supervisor Approved"
    | "HR Validated"
    | "Approved"
    | "Rejected"
    | "Returned for Correction";
  approvalFlow: {
    stage: "Supervisor" | "HR" | "Management" | "Completed";
    reviewedBy?: string;
    actionDate?: string;
    comments?: string;
  }[];
  createdAt: string;
}

export interface GrievanceCase {
  id: string;
  reference: string;
  reportingEmployeeId: string;
  reportingEmployeeName: string;
  category: "Grievance" | "Misconduct Allegation" | "Workplace Harassment" | "Health & Safety";
  incidentDate: string;
  implicatedPerson?: string | undefined;
  assignedInvestigator?: string | undefined;
  summary: string;
  evidenceFilesCount: number;
  status:
    | "Confidential - Logged"
    | "Investigation Active"
    | "Findings Submitted"
    | "Decision & Disciplinary"
    | "Closed"
    | "Under Appeal";
  isConflictOfInterestFlagged: boolean;
  alternativeRouteUsed: boolean;
  createdAt: string;
  findingsSummary?: string;
  outcome?: string;
}

export interface FinancialRequest {
  id: string;
  formCode: string; // F01 - F48 (e.g. F01 Payment Voucher, F04 Cash Advance, F07 Requisition)
  formName: string;
  reference: string;
  requesterId: string;
  requesterName: string;
  departmentId: string;
  projectOrGrantId?: string | undefined;
  amount: number;
  currency: "USD" | "KES" | "EUR" | "GBP";
  payee: string;
  purpose: string;
  budgetLine: string;
  status:
    | "Draft"
    | "Submitted to Staff Finance"
    | "Admin Finance Review"
    | "Management Finance Review"
    | "Awaiting Executive Director Approval"
    | "Approved by Executive Director"
    | "Payment Processing by Staff Finance"
    | "Paid & Reconciled"
    | "Rejected"
    | "Returned for Correction";
  supportingDocsCount: number;
  createdAt: string;
  approvalHistory: {
    stepName: string;
    actorName: string;
    role: UserRole;
    action:
      "Submitted" | "Recommended" | "Approved" | "Rejected" | "Returned" | "Payment Disbursed";
    date: string;
    comments: string;
  }[];
  paymentDetails?: {
    voucherNo: string;
    paymentMethod: "Bank Wire / EFT" | "Cheque" | "Mobile Money" | "Petty Cash";
    processedBy: string;
    processedDate: string;
    paymentEvidenceRef: string;
  };
}

export interface ProcurementRequisition {
  id: string;
  reference: string;
  title: string;
  requesterName: string;
  department: string;
  estimatedCost: number;
  currency: string;
  vendorSelected?: string | undefined;
  quotationsReceived: number;
  status:
    | "Requisition Submitted"
    | "Budget Check"
    | "Sourcing Quotations"
    | "Comparison & Selection"
    | "PO Issued"
    | "Goods Received & Inspected"
    | "Invoice Matched & Sent to Finance";
  conflictOfInterestDeclared: boolean;
  createdAt: string;
}

export interface ProjectGrant {
  id: string;
  code: string;
  title: string;
  donor: string;
  managerName: string;
  totalGrant: number;
  disbursedAmount: number;
  spentAmount: number;
  currency: string;
  startDate: string;
  endDate: string;
  reportingDeadline: string;
  status: "Active" | "Pipeline" | "Reporting Due" | "Closeout Phase" | "Audited";
  restrictedFundsNotes: string;
}

export interface AssetRecord {
  id: string;
  assetTag: string;
  description: string;
  category:
    "IT Hardware" | "Office Furniture" | "Vehicles" | "Machinery & Power" | "Medical & Educational";
  purchaseDate: string;
  purchaseValue: number;
  currency: string;
  fundingSource: string;
  location: string;
  assignedEmployeeName: string;
  department: string;
  condition:
    "Brand New" | "Good Working" | "Fair" | "Needs Maintenance" | "Decommissioned / Disposed";
  custodianNotes: string;
}

export interface SystemNotification {
  id: string;
  recipientRole?: UserRole;
  recipientEmployeeId?: string;
  title: string;
  description: string;
  relatedRecordRef: string;
  module: "HR" | "Finance" | "Procurement" | "Contracts" | "Policies" | "Compliance";
  createdAt: string;
  read: boolean;
  urgency: "Normal" | "Important" | "Urgent Action Required";
}

export interface AuditTrailLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  recordType: string;
  recordRef: string;
  details: string;
  ipAddress?: string;
}

// ---- File attachment support (real uploads, persisted to localStorage) ----

export interface FileAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number; // bytes
  dataUrl: string; // base64 data URL — persists in localStorage and powers real downloads
  category: string;
  uploadedAt: string;
}

// ---- Digital form catalogue (26 HR forms + F01-F48 Finance forms) ----

export interface CatalogField {
  label: string;
  required?: boolean;
  type?: "text" | "date" | "number" | "currency" | "textarea" | "file" | "select";
}

export interface FormCatalogEntry {
  code: string;
  title: string;
  category: string;
  ownerRole: UserRole;
  employeeAccessible: boolean;
  approvalRoute: string[];
  fields: CatalogField[];
  description: string;
}

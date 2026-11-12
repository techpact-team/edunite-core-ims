// Edunite2Serve Integrated Management System (IMS) - Unified Types & Mock Database Architecture

export type UserRole =
  | "platform_admin" // Platform Admin (manages users and settings only, cannot approve anything)
  | "board" // Board Member
  | "executive_director" // Executive Director (ED)
  | "lead_admin" // Lead Admin (operations administrator)
  | "finance_admin" // Finance Admin (finance setup, releases payments, posts journals)
  | "management_finance" // Finance Management (reviews and approves finance records)
  | "staff_finance" // Finance Staff (prepares finance records)
  | "independent_reviewer" // Independent Reviewer
  | "hr_admin" // HR Admin
  | "line_manager" // Line Manager (Department Head / Supervisor)
  | "employee" // Employee (staff and interns)
  | "grant_owner" // Project or Grant Owner
  | "procurement_officer" // Procurement Officer
  | "asset_custodian" // Asset Custodian
  | "compliance_officer" // Compliance Officer
  | "auditor" // External Auditor (read-only, time-limited access)
  | "partner" // Partner (external, can only submit grant reports)
  | "system_admin" // Legacy compatibility alias for Platform Admin
  | "admin_finance" // Legacy compatibility alias
  | "supervisor"; // Legacy compatibility alias for Line Manager

export interface UserAccount {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId: string;
  jobTitle: string;
  // Position label within the Edunite2Serve hierarchy (e.g. "Executive Lead",
  // "COO / Acting HR", "FARM STEW VLC Lead Coordinator"). Drives dashboard
  // personalisation without granting additional permissions.
  position?: string;
  // Optional secondary department assignments (same person, multiple teams)
  // e.g. the Graphic Designer is shared between FARM STEW VLC and ICT & Marketing.
  secondaryDepartments?: {
    departmentId: string;
    role: UserRole;
    jobTitle: string;
    supervisorId?: string;
  }[];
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

/** All department ids Edunite2Serve uses, including the new programme areas. */
export type DepartmentId =
  | "dept-exec"
  | "dept-fin"
  | "dept-hr"
  | "dept-ict-mkt"
  | "dept-meal"
  | "dept-vlc"
  | "dept-farmstew"
  | "dept-enterprise"
  | "dept-school-cert"
  | "dept-tier3"
  | "dept-tier5"
  | "dept-audit";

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
  entityId?: "E2S-MW" | "E2S-US";
  reference: string;
  version?: number;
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
    | "Draft"
    | "Submitted"
    | "In Review"
    | "Approved"
    | "Returned"
    | "Declined"
    | "Executed"
    | "Filed"
    | "Locked"
    | "Supervisor Approved"
    | "HR Validated"
    | "Rejected"
    | "Returned for Correction";
  signOff?: {
    preparedBy?: { name: string; role: string; signedAt: string; userId: string };
    reviewedBy?: {
      name: string;
      role: string;
      signedAt: string;
      userId: string;
      comments?: string;
    };
    decidedBy?: {
      name: string;
      role: string;
      signedAt: string;
      decision: string;
      userId: string;
      comments?: string;
    };
  };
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
  entityId?: "E2S-MW" | "E2S-US"; // Multi-entity support
  formCode: string; // F01 - F48 (e.g. F01 Payment Voucher, F04 Cash Advance, F07 Requisition)
  formName: string;
  reference: string;
  version?: number;
  requesterId: string;
  requesterName: string;
  departmentId: string;
  projectOrGrantId?: string | undefined;
  amount: number;
  currency: "MWK" | "USD" | "KES" | "EUR" | "GBP";
  payee: string;
  purpose: string;
  budgetLine: string;
  status:
    | "Draft"
    | "Submitted"
    | "In Review"
    | "Approved"
    | "Returned"
    | "Declined"
    | "Executed"
    | "Filed"
    | "Locked"
    | "Voided"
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
  signOff?: {
    preparedBy?: { name: string; role: string; signedAt: string; userId: string };
    reviewedBy?: {
      name: string;
      role: string;
      signedAt: string;
      userId: string;
      comments?: string;
    };
    decidedBy?: {
      name: string;
      role: string;
      signedAt: string;
      decision: string;
      userId: string;
      comments?: string;
    };
    executedBy?: {
      name: string;
      role: string;
      signedAt: string;
      userId: string;
      voucherNo?: string;
    };
  };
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
  entityId?: "E2S-MW" | "E2S-US";
  reference: string;
  version?: number;
  title: string;
  requesterName: string;
  requesterId?: string;
  department: string;
  estimatedCost: number;
  currency: string;
  vendorSelected?: string | undefined;
  quotationsReceived: number;
  status:
    | "Draft"
    | "Submitted"
    | "In Review"
    | "Approved"
    | "Returned"
    | "Declined"
    | "Executed"
    | "Filed"
    | "Locked"
    | "Requisition Submitted"
    | "Budget Check"
    | "Sourcing Quotations"
    | "Comparison & Selection"
    | "PO Issued"
    | "Goods Received & Inspected"
    | "Invoice Matched & Sent to Finance";
  signOff?: {
    preparedBy?: { name: string; role: string; signedAt: string; userId: string };
    reviewedBy?: {
      name: string;
      role: string;
      signedAt: string;
      userId: string;
      comments?: string;
    };
    decidedBy?: {
      name: string;
      role: string;
      signedAt: string;
      decision: string;
      userId: string;
      comments?: string;
    };
  };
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

/* ------------------------------------------------------------------ */
/* Organisational governance, strategy, risk & compliance additions    */
/* ------------------------------------------------------------------ */

export interface ManagementDecision {
  id: string;
  reference: string;
  title: string;
  meeting: string; // e.g. "Board Meeting Mar-2025"
  category: "Board Resolution" | "Management Decision" | "Action Point" | "Policy Approval";
  description: string;
  responsiblePerson: string;
  dueDate: string;
  status: "Open" | "In Progress" | "Implemented" | "Overdue" | "Closed";
  createdAt: string;
}

export interface DelegationOfAuthority {
  id: string;
  reference: string;
  delegateeName: string;
  delegateeRole: UserRole;
  authorityScope: string;
  approvalLimitCurrency: string;
  approvalLimitAmount: number | null; // null = pending Board configuration
  effectiveDate: string;
  reviewDate: string;
  approvedBy: string;
  status: "Active" | "Pending Board Approval" | "Revoked" | "Expired";
}

export interface COIDeclaration {
  id: string;
  reference: string;
  declarantName: string;
  declarantRole: UserRole;
  relatedActivity: string;
  natureOfInterest: string;
  declaredAt: string;
  mitigatingAction: string;
  status: "Declared" | "Reviewed" | "Escalated" | "Resolved";
}

export interface StrategicObjective {
  id: string;
  code: string;
  title: string;
  pillar: string;
  owner: string;
  kpi: string;
  kpiTarget: string;
  kpiActual: string;
  period: string; // e.g. "FY2025"
  progressPct: number;
  status: "On Track" | "Behind" | "At Risk" | "Achieved" | "Not Started";
  lastReviewedAt: string;
}

export interface WorkPlanActivity {
  id: string;
  reference: string;
  departmentId: string;
  activity: string;
  responsiblePerson: string;
  startDate: string;
  dueDate: string;
  milestone: string;
  progressPct: number;
  status: "Planned" | "In Progress" | "Delayed" | "Completed" | "Overdue";
  notes: string;
}

export interface RiskItem {
  id: string;
  reference: string;
  category:
    | "Strategic"
    | "Financial"
    | "Operational"
    | "Human Resource"
    | "Compliance & Legal"
    | "Information Security"
    | "Project & Grant"
    | "Safeguarding & Reputational";
  description: string;
  owner: string;
  likelihood: "Low" | "Medium" | "High";
  impact: "Low" | "Medium" | "High";
  rating: "Low" | "Medium" | "High" | "Critical";
  existingControls: string;
  mitigationActions: string;
  reviewDate: string;
  status: "Identified" | "Mitigated" | "Monitoring" | "Escalated" | "Closed";
}

export interface SafeguardingReport {
  id: string;
  reference: string;
  category:
    | "Safeguarding Concern"
    | "Whistleblowing"
    | "Financial Misconduct"
    | "Harassment"
    | "Ethics Breach"
    | "Conflict of Interest";
  channel: "Confidential Form" | "Anonymous Channel" | "Management Referral";
  incidentDate: string;
  summary: string;
  assignedTo: string;
  isImplicatedInChain: boolean;
  alternativeRouteUsed: boolean;
  status:
    | "Confidential - Logged"
    | "Under Investigation"
    | "Findings Submitted"
    | "Resolved"
    | "Escalated to Board";
  resolutionNotes: string;
  createdAt: string;
}

export interface ComplianceObligation {
  id: string;
  reference: string;
  obligation: string;
  authority: string; // e.g. "Kenya Revenue Authority", "Donor Agreement"
  category: "Statutory" | "Donor" | "Employment" | "Contractual" | "Regulatory";
  dueDate: string;
  evidenceRef: string;
  responsiblePerson: string;
  status: "Compliant" | "Action Required" | "Overdue" | "Upcoming" | "Pending Verification";
}

export interface Announcement {
  id: string;
  reference: string;
  scope: "Organisation-wide" | "Departmental" | "Management";
  title: string;
  body: string;
  postedBy: string;
  postedAt: string;
  audienceDepartmentId?: string;
  pinned: boolean;
}

export interface ServiceRequest {
  id: string;
  reference: string;
  category: "IT Support" | "Facilities" | "Maintenance" | "General Request";
  title: string;
  description: string;
  requestedBy: string;
  requestedByEmployeeId: string;
  assignedTo: string;
  priority: "Low" | "Normal" | "High" | "Urgent";
  status: "Submitted" | "Assigned" | "In Progress" | "Resolved" | "Closed";
  createdAt: string;
  resolutionNotes: string;
}

export interface SupplierContract {
  id: string;
  reference: string;
  supplierName: string;
  contractTitle: string;
  category: string;
  startDate: string;
  endDate: string;
  value: number;
  currency: string;
  performanceRating: "Not Assessed" | "Good" | "Satisfactory" | "Needs Improvement" | "Suspended";
  complianceStatus: "Verified" | "Pending Verification" | "Expired Documentation";
  status: "Active" | "Expiring Soon" | "Renewal Due" | "Suspended" | "Closed";
}

export interface ProjectMilestone {
  id: string;
  projectGrantId: string;
  milestone: string;
  targetDate: string;
  achievedDate: string | null;
  status: "Planned" | "In Progress" | "Achieved" | "Overdue";
  notes: string;
}

export interface AssetMaintenance {
  id: string;
  assetId: string;
  assetTag: string;
  type: "Scheduled" | "Repair" | "Inspection" | "Servicing";
  scheduledDate: string;
  completedDate: string | null;
  cost: number;
  currency: string;
  performedBy: string;
  notes: string;
  status: "Scheduled" | "Completed" | "Overdue";
}

/* ------------------------------------------------------------------ */
/* Superadmin Control Centre — organisation settings, user management, */
/* roles/permissions, employee-ID generation, email notifications       */
/* ------------------------------------------------------------------ */

export interface OrgSettings {
  name: string;
  tagline: string;
  logoUrl: string;
  address: string;
  officialEmail: string;
  phone: string;
  website: string;
  registrationNo: string;
  country: string;
  timezone: string;
  dateFormat: string;
  currency: string;
  emailSignature: string;
}

export interface EmployeeIdConfig {
  prefix: string; // e.g. "E2S"
  useDeptPrefix: boolean; // department-specific prefix segment
  digits: number; // number of zero-padded digits
  nextSequence: number; // next number to assign
  reuseAfterDeparture: boolean; // false by policy — IDs are permanent
}

export type AccountStatus =
  "Invitation Pending" | "Active" | "Suspended" | "Deactivated" | "Password Reset Required";

export interface ManagedUser {
  id: string;
  staffId: string;
  name: string;
  email: string;
  departmentId: string;
  position: string;
  role: UserRole;
  accountStatus: AccountStatus;
  lastLogin: string | null;
  createdAt: string;
}

export interface RoleDefinition {
  id: string;
  name: string;
  description: string;
  active: boolean;
  moduleAccess: string[]; // e.g. ["hr:view","finance:approve"]
  workflowAccess: string[]; // e.g. ["submit","review","approve"]
  dataAccess: string[]; // e.g. ["own","department"]
  userCount: number;
}

export interface EmailTemplate {
  id: string;
  category: string;
  subject: string;
  body: string;
  enabled: boolean;
}

export type EmailStatus = "Queued" | "Sent" | "Delivered" | "Failed" | "Bounced" | "Retrying";

export interface EmailLog {
  id: string;
  recipient: string;
  category: string;
  subject: string;
  sentAt: string;
  relatedRef: string;
  status: EmailStatus;
  failureReason: string | null;
}

// Unified Organisational Workflow — shared types, lifecycle & constants.
//
// One integrated workflow layer that sits on top of the existing
// CrossDepartmentCoordination, OperationalReporting, LeadInboxView and EMIS
// workflow modules. All modules keep their own responsibilities; this layer
// provides the consolidated request lifecycle, approval inbox, task tracking,
// activity history, organisational reporting and cross-workflow connections.

export const WORKFLOW_TABLE = "emis_cross_dept_requests" as const;
export const HISTORY_TABLE = "emis_workflow_history" as const;
export const TASKS_TABLE = "emis_workflow_tasks" as const;

/** Standard unified request lifecycle. */
export const LIFECYCLE: readonly string[] = [
  "Draft",
  "Submitted",
  "Under Review",
  "Returned for Correction",
  "Resubmitted",
  "Approved",
  "In Progress",
  "Completed",
  "Verified",
  "Closed",
] as const;

/** Terminal / non-advancing outcomes. */
export const TERMINAL_STATUSES = new Set(["Closed", "Rejected", "Cancelled"]);

export const REQUEST_CATEGORIES: readonly string[] = [
  "General",
  "HR Request",
  "Finance Requisition",
  "Procurement Request",
  "Programme Activity",
  "MEAL Monitoring",
  "Staff Assignment",
  "Executive Decision",
  "Regional Field Report",
  "Departmental Work Plan",
  "Asset / Inventory",
  "Transport / Vehicle",
  "IT / Systems",
  "Compliance / Audit",
] as const;

export const PRIORITIES = ["Low", "Normal", "High", "Urgent"] as const;

/** Next valid statuses from a given status, used to drive the action menu. */
export function nextStatuses(status: string): string[] {
  switch (status) {
    case "Draft":
      return ["Submitted"];
    case "Submitted":
    case "Resubmitted":
      return ["Under Review", "Returned for Correction", "Rejected"];
    case "Under Review":
      return ["Approved", "Returned for Correction", "Rejected"];
    case "Returned for Correction":
      return ["Resubmitted"];
    case "Approved":
      return ["In Progress"];
    case "In Progress":
      return ["Completed"];
    case "Completed":
      return ["Verified", "Closed"];
    case "Verified":
      return ["Closed"];
    default:
      return [];
  }
}

export interface WorkflowRequest {
  id: string;
  reference: string;
  original_reference: string | null;
  parent_request_id: string | null;
  originating_department_code: string;
  receiving_department_code: string;
  requesting_employee: string | null;
  request_category: string | null;
  assigned_reviewer: string | null;
  responsible_officer: string | null;
  priority: string;
  title: string;
  description: string;
  status: string;
  due_date: string | null;
  required_completion_date: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  created_by_staff_id: string | null;
  supporting_docs: unknown[] | null;
  comments: unknown[] | null;
}

export interface WorkflowHistoryEntry {
  id: string;
  request_id: string;
  actor_staff_id: string | null;
  actor_name: string | null;
  action: string;
  from_status: string | null;
  to_status: string | null;
  comments: string;
  created_at: string;
}

export interface WorkflowTask {
  id: string;
  request_id: string;
  title: string;
  description: string;
  responsible_employee: string | null;
  responsible_staff_id: string | null;
  department_code: string | null;
  deadline: string | null;
  priority: string;
  progress: number;
  status: string;
  comments: unknown[] | null;
  evidence: unknown[] | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface DeptOption {
  code: string;
  name: string;
}

export interface StaffOption {
  staff_id: string;
  full_name: string;
  position: string;
  department_code: string | null;
}

/** Generate a unique reference for a new request. */
export function newReference(prefix = "UWF"): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;
}

export function isOverdue(due: string | null, completedAt: string | null): boolean {
  if (!due || completedAt) return false;
  return new Date(due) < new Date();
}

/** Inbox buckets computed from the request + task sets. */
export interface InboxBuckets {
  pendingApprovals: WorkflowRequest[];
  pendingReviews: WorkflowRequest[];
  returned: WorkflowRequest[];
  overdue: WorkflowRequest[];
  awaitingVerification: WorkflowRequest[];
  assignedActions: WorkflowTask[];
}

export function classifyInbox(
  requests: WorkflowRequest[],
  tasks: WorkflowTask[],
  myDepartmentCode?: string,
): InboxBuckets {
  const inScope = (r: WorkflowRequest) =>
    !myDepartmentCode ||
    r.originating_department_code === myDepartmentCode ||
    r.receiving_department_code === myDepartmentCode;

  const scoped = requests.filter(inScope);
  return {
    pendingApprovals: scoped.filter((r) => r.status === "Approved"),
    pendingReviews: scoped.filter(
      (r) => r.status === "Submitted" || r.status === "Resubmitted" || r.status === "Under Review",
    ),
    returned: scoped.filter((r) => r.status === "Returned for Correction"),
    overdue: scoped.filter(
      (r) =>
        !TERMINAL_STATUSES.has(r.status) &&
        isOverdue(r.required_completion_date ?? r.due_date, r.completed_at),
    ),
    awaitingVerification: scoped.filter((r) => r.status === "Completed"),
    assignedActions: tasks.filter(
      (t) => t.status === "Pending" || t.status === "In Progress",
    ),
  };
}

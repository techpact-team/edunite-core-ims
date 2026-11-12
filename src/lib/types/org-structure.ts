import type { UserRole } from "../ims-types";

/**
 * Edunite2Serve organisational structure types.
 *
 * Supports configurable departments, sub-departments, teams, positions,
 * vacant positions, multi-department assignments and historical
 * reporting-line / assignment changes — see chunk 02 of the master prompt.
 */

export type PositionStatus = "filled" | "vacant";

export interface PositionDefinition {
  id: string;
  title: string;
  departmentId: string;
  /** Optional sub-grouping within a department (e.g. "Technical Team"). */
  team?: string;
  /** Expected reporting role for whoever fills this position. */
  reportsToRole?: UserRole;
  /** Whether the position is currently filled or vacant. */
  status: PositionStatus;
  /** Employee id when filled. */
  employeeId?: string;
}

/** A historical record of a department or supervisor assignment change. */
export interface AssignmentHistoryEntry {
  id: string;
  employeeId: string;
  employeeName: string;
  /** What changed: joined a dept, left a dept, supervisor change, acting appointment. */
  changeType:
    | "Department Assignment"
    | "Department Transfer"
    | "Supervisor Change"
    | "Acting Appointment Start"
    | "Acting Appointment End"
    | "Secondary Assignment Added"
    | "Secondary Assignment Removed";
  departmentId?: string;
  departmentName?: string;
  oldSupervisorId?: string;
  oldSupervisorName?: string;
  newSupervisorId?: string;
  newSupervisorName?: string;
  /** Optional acting role context (higher role, prorated allowance, etc.). */
  actingRole?: string;
  startDate?: string;
  endDate?: string;
  recordedAt: string;
  recordedBy: string;
  reason?: string;
}

/** A node in the reporting hierarchy tree. */
export interface OrgChartNode {
  user: {
    id: string;
    employeeId: string;
    name: string;
    role: UserRole;
    jobTitle: string;
    position?: string;
    departmentId: string;
  };
  reportsTo: string | null;
  reportsToName?: string;
  reportsToPosition?: string;
  directReports: OrgChartNode[];
}

/** Information flow direction for the org dataflow diagram. */
export type DataflowDirection = "downward" | "upward" | "horizontal";

export interface DataflowLane {
  id: string;
  label: string;
  direction: DataflowDirection;
  items: string[];
}

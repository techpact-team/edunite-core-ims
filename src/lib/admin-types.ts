import type { UserRole } from "./ims-types";
import type { Responsibility } from "./data/roles";

/**
 * Superadmin Control Centre types — organisation settings, user management,
 * roles/permissions, employee-ID generation and email notifications.
 *
 * Extracted from ims-types.ts so the core types file stays maintainable.
 * ManagedUser and RoleDefinition are extended to support multi-role
 * assignments, record-level responsibilities, reporting relationships and
 * temporary role assignments.
 */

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
  | "Invitation Pending"
  | "Active"
  | "Suspended"
  | "Deactivated"
  | "Password Reset Required";

/**
 * Additional department assignment for a managed user. Supports one primary
 * department plus secondary assignments without duplicate accounts.
 */
export interface SecondaryAssignment {
  departmentId: string;
  role: UserRole;
  position: string;
  supervisorId?: string;
  startDate?: string;
  endDate?: string;
}

export interface ManagedUser {
  id: string;
  staffId: string;
  name: string;
  email: string;
  departmentId: string; // primary department
  position: string; // primary position / job title
  role: UserRole; // primary role
  // Additional roles held by the same account (multi-role support).
  additionalRoles?: UserRole[];
  // Secondary department assignments (same person, multiple teams).
  secondaryAssignments?: SecondaryAssignment[];
  // Record-level responsibilities that do not require a separate login role
  // (Project Owner, Grant Owner, Asset Custodian, Supervisor).
  responsibilities?: Responsibility[];
  // Reporting manager (supervisor) for the primary assignment.
  reportingManagerId?: string;
  // Temporary role assignment window. When set, the elevated role applies
  // only between these dates (e.g. acting appointments).
  roleStartDate?: string;
  roleEndDate?: string;
  accountStatus: AccountStatus;
  lastLogin: string | null;
  createdAt: string;
}

export interface RoleDefinition {
  id: string;
  name: string;
  description: string;
  active: boolean;
  archived: boolean; // archived roles are hidden from assignment but retained
  isSystem: boolean; // system roles cannot be deleted or have their name changed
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

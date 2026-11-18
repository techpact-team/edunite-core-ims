import type { SuperAdminOverviewStats, SuperAdminStaffItem } from "@/lib/superadmin.functions";

export type SuperAdminTab =
  | "overview"
  | "users"
  | "roster"
  | "departments"
  | "rbac"
  | "invitations"
  | "workflows"
  | "audit"
  | "settings"
  | "maintenance"
  | "auth2fa";

export interface SuperAdminState {
  stats: SuperAdminOverviewStats | null;
  staffList: SuperAdminStaffItem[];
  auditLogs: any[];
  accessGrants: any[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
}

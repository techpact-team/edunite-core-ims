import type { SuperAdminOverviewStats, SuperAdminStaffItem } from "@/lib/superadmin.functions";

export type SuperAdminTab =
  | "overview"
  | "users"
  | "departments"
  | "rbac"
  | "invitations"
  | "auth2fa"
  | "audit"
  | "settings";

export interface SuperAdminState {
  stats: SuperAdminOverviewStats | null;
  staffList: SuperAdminStaffItem[];
  auditLogs: any[];
  accessGrants: any[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
}

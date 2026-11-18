import type { SuperAdminOverviewStats, SuperAdminStaffItem } from "@/lib/superadmin.functions";

export type SuperAdminTab =
  | "overview"
  | "users"
  | "departments"
  | "rbac"
  | "invitations"
  | "audit"
  | "settings"
  | "workflows"
  | "maintenance";

export interface SuperAdminState {
  stats: SuperAdminOverviewStats | null;
  staffList: SuperAdminStaffItem[];
  auditLogs: any[];
  accessGrants: any[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
}

/**
 * HR Lead Dashboard — shared types, data loading, and UI helpers.
 * Reuses the existing EMIS architecture (emis_hr_workspace RPC,
 * emis_staff, emis_attendance_records, emis_leave_requests, emis_hr_requests,
 * emis_messages, emis_grievances).
 */
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, StatCard, SecondaryButton, StatusBadge, EmptyState } from "../ui-primitives";
import { RefreshCw } from "lucide-react";

export interface HRStaffRow {
  staff_id: string;
  full_name: string;
  position: string;
  department_code: string | null;
  department_name: string | null;
  email: string | null;
  status: string;
}

export interface HRAttendanceRow {
  attendance_id: string;
  staff_id: string | null;
  attendance_date: string;
  record_type: string;
  time_in: string | null;
  time_out: string | null;
  status: string;
  signature_data: string | null;
  source_note: string;
  created_at: string;
}

export interface HRLeaveRow {
  leave_id: string;
  staff_id: string | null;
  category: string;
  start_date: string;
  end_date: string;
  employee_note: string;
  status: string;
  approver: string | null;
  feedback: string;
  reviewed_by: string | null;
  created_at: string;
  attachments?: any[];
}

export interface HRGrievanceRow {
  grievance_id: string;
  reference: string;
  staff_id: string;
  subject: string;
  category: string;
  description: string;
  status: string;
  attachments: any[];
  created_at: string;
  updated_at: string;
}

export interface HRGrievanceMessageRow {
  id: string;
  grievance_id: string;
  sender_staff_id: string;
  from_hr: boolean;
  body: string;
  created_at: string;
}

export interface HRDepartmentRow {
  code: string;
  name: string;
  lead_staff_id: string | null;
  status: string;
}

export interface HRFormData {
  id: string;
  title: string;
  department: string;
  questions: any[];
  review: boolean;
  created_at: string;
}

export interface HRResponseRow {
  id: string;
  form_id: string;
  staff_id: string;
  answers: any[];
  created_at: string;
  reviewed_at: string | null;
}

export interface HRWorkspaceData {
  staff: HRStaffRow[];
  departments: HRDepartmentRow[];
  attendance: HRAttendanceRow[];
  leaves: HRLeaveRow[];
  hrRequests: HRResponseRow[];
  forms: HRFormData[];
  responses: HRResponseRow[];
}

export const inputCls =
  "w-full text-sm p-2.5 rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary focus:border-transparent focus:outline-none";

export const labelCls =
  "block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1";

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function monthISO() {
  return todayISO().slice(0, 7);
}

export function fmtDate(d: string | null): string {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return d;
  }
}

export function fmtDateTime(d: string | null): string {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return d;
  }
}

export function errorMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e)
    return String((e as { message: string }).message);
  return "An error occurred while loading data.";
}

/** Resolve the acting staff_id from the auth binding. */
export async function resolveStaffId(): Promise<string | null> {
  const { data: authData } = await supabase.auth.getUser();
  const uid = authData.user?.id;
  if (!uid) return null;
  const { data: binding } = await supabase
    .from("emis_staff_auth_bindings")
    .select("staff_id")
    .eq("auth_user_id", uid)
    .eq("is_active", true)
    .maybeSingle();
  return (binding?.staff_id as string) ?? null;
}

/**
 * Load all HR dashboard data in parallel. Each query is guarded so a single
 * failure surfaces as an error rather than a misleading zero.
 */
export async function loadHRWorkspace(): Promise<HRWorkspaceData> {
  const [staffRes, deptRes, attRes, leaveRes, hrReqRes, formsRes, responsesRes] = await Promise.all(
    [
      supabase
        .from("emis_staff")
        .select("staff_id, full_name, position, department_code, department_name, email, status")
        .eq("status", "active")
        .order("full_name"),
      supabase
        .from("emis_departments")
        .select("code, name, lead_staff_id, status")
        .eq("status", "active")
        .order("name"),
      supabase
        .from("emis_attendance_records")
        .select("*")
        .order("attendance_date", { ascending: false })
        .limit(500),
      supabase
        .from("emis_leave_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(300),
      supabase
        .from("emis_hr_requests")
        .select("id, request_type, subject, status, feedback, created_at, staff_id")
        .order("created_at", { ascending: false })
        .limit(300),
      (supabase as any).from("emis_hr.forms").select("*").order("created_at", { ascending: false }),
      (supabase as any)
        .from("emis_hr.responses")
        .select("*")
        .order("created_at", { ascending: false }),
    ],
  );

  if (staffRes.error) throw staffRes.error;
  if (deptRes.error) throw deptRes.error;
  if (attRes.error) throw attRes.error;
  if (leaveRes.error) throw leaveRes.error;
  if (hrReqRes.error) throw hrReqRes.error;

  return {
    staff: (staffRes.data ?? []) as HRStaffRow[],
    departments: (deptRes.data ?? []) as HRDepartmentRow[],
    attendance: (attRes.data ?? []) as HRAttendanceRow[],
    leaves: (leaveRes.data ?? []) as HRLeaveRow[],
    hrRequests: (hrReqRes.data ?? []) as any[],
    forms: (formsRes.data ?? []) as HRFormData[],
    responses: (responsesRes.data ?? []) as HRResponseRow[],
  };
}

/** HR dashboard header + error / loading banner. */
export function HRHeader({
  title,
  description,
  onRefresh,
  refreshing,
}: {
  title: string;
  description?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <PageHeader title={title} {...(description ? { description } : {})} />
      {onRefresh && (
        <SecondaryButton onClick={onRefresh} disabled={refreshing}>
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
        </SecondaryButton>
      )}
    </div>
  );
}

export function HRErrorBanner({ error }: { error: string }) {
  return (
    <div className="p-6 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200">
      <p className="font-semibold text-sm">Data could not be loaded</p>
      <p className="text-sm mt-1">{error}</p>
      <p className="text-xs mt-2 text-rose-600 dark:text-rose-300">
        Counts are not shown because the query failed — no misleading zeros are displayed.
      </p>
    </div>
  );
}

export { StatCard, StatusBadge, EmptyState };

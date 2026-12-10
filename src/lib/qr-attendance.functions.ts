/**
 * QR Code Attendance — server functions.
 *
 * - Admin: create/list/revoke locations, issue signed QR tokens.
 * - Staff: register attendance by validating a scanned QR payload + GPS.
 * - HR/Admin: reporting.
 *
 * All validation happens on the backend via RPCs (emis_qr_issue,
 * emis_qr_register, emis_qr_admin_locations, emis_qr_reporting).
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  isCallerSuperAdmin,
  requireActiveStaffMiddleware,
  type StaffAuthContext,
} from "./server-guards";

function canManageQrLocations(staff: StaffAuthContext): boolean {
  if (isCallerSuperAdmin(staff)) return true;
  const hrPerms = new Set(["hr.manage", "attendance.record", "system.super_admin.access"]);
  const hrRoles = new Set(["hr_lead", "hr_admin", "coo", "hr-workspace", "hr-module"]);
  return (
    staff.permissions.some((p) => hrPerms.has(p)) ||
    staff.roles.some((r) => hrRoles.has(r)) ||
    Boolean(staff.dashboardKey && hrRoles.has(staff.dashboardKey))
  );
}

/* ------------------------------------------------------------------ */
/* Admin: list locations                                               */
/* ------------------------------------------------------------------ */
type RpcSupabase = {
  rpc: (
    fn: string,
    params?: Record<string, unknown>,
  ) => Promise<{ data: unknown; error: { message: string } | null }>;
};

export const listQrLocationsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const result = await (context.supabase as unknown as RpcSupabase).rpc(
      "emis_qr_admin_locations",
    );
    if (result.error) throw new Error(result.error.message);
    return (result.data ?? []) as unknown as QrLocationItem[];
  });

/* ------------------------------------------------------------------ */
/* Admin: create / update / revoke location                            */
/* ------------------------------------------------------------------ */
const LocationInput = z.object({
  locationId: z.string().uuid().optional(),
  locationCode: z.string().min(1).max(60),
  locationName: z.string().min(1).max(120),
  departmentCode: z.string().max(40).optional(),
  locationType: z
    .enum([
      "office",
      "regional",
      "department",
      "training",
      "programme",
      "event",
      "workshop",
      "project",
    ])
    .default("office"),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  geofenceRadiusM: z.number().int().min(10).max(5000).default(100),
  isActive: z.boolean().default(true),
});

export const saveQrLocationFn = createServerFn({ method: "POST" })
  .middleware([requireActiveStaffMiddleware])
  .validator((d) => LocationInput.parse(d))
  .handler(async ({ data, context }) => {
    if (!canManageQrLocations(context.staff)) {
      throw new Error("HR or administrator permission required to manage attendance locations.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const payload: Record<string, unknown> = {
      location_code: data.locationCode,
      location_name: data.locationName,
      department_code: data.departmentCode ?? null,
      location_type: data.locationType,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      geofence_radius_m: data.geofenceRadiusM,
      is_active: data.isActive,
      updated_at: new Date().toISOString(),
    };
    if (data.locationId) {
      payload["location_id"] = data.locationId;
    }
    const { error } = await supabaseAdmin
      .from("emis_qr_locations")
      .upsert(payload as any, { onConflict: data.locationId ? "location_id" : "location_code" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* Public/Staff: List all active locations with coordinates for GPS Geofencing */
export const listActiveAttendanceLocationsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("emis_qr_locations")
      .select(
        "location_id, location_code, location_name, department_code, location_type, latitude, longitude, geofence_radius_m, is_active",
      )
      .eq("is_active", true)
      .order("location_name", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as QrLocationItem[];
  });

/* Staff: Submit manual attendance strictly verified against GPS geofence */
const ManualAttendanceInput = z.object({
  staffId: z.string().optional(),
  attendanceDate: z.string(),
  timeIn: z.string(),
  timeOut: z.string().optional(),
  remarks: z.string().optional(),
  signature: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  accuracy: z.number().optional(),
  existingId: z.string().uuid().optional(),
});

export const submitAttendanceWithGpsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => ManualAttendanceInput.parse(d))
  .handler(async ({ data, context }) => {
    const result = await (context.supabase as unknown as RpcSupabase).rpc(
      "emis_attendance_verify_gps_and_submit",
      {
        p_staff_id: data.staffId || null,
        p_attendance_date: data.attendanceDate,
        p_time_in: data.timeIn,
        p_time_out: data.timeOut || null,
        p_remarks: data.remarks || "",
        p_signature: data.signature,
        p_lat: data.latitude,
        p_lng: data.longitude,
        p_accuracy: data.accuracy ?? null,
        p_existing_id: data.existingId || null,
      },
    );
    if (result.error) throw new Error(result.error.message);
    return result.data as unknown as {
      ok: boolean;
      attendance_id: string;
      matched_location_name: string;
      distance_m: number;
      geofence_radius_m: number;
    };
  });

const RevokeInput = z.object({ locationId: z.string().uuid() });
export const revokeQrLocationFn = createServerFn({ method: "POST" })
  .middleware([requireActiveStaffMiddleware])
  .validator((d) => RevokeInput.parse(d))
  .handler(async ({ data, context }) => {
    if (!canManageQrLocations(context.staff)) {
      throw new Error("HR or administrator permission required to revoke QR locations.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("emis_qr_locations")
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq("location_id", data.locationId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ------------------------------------------------------------------ */
/* Admin: issue a signed QR token for a location                      */
/* ------------------------------------------------------------------ */
const IssueInput = z.object({ locationId: z.string().uuid() });
export const issueQrTokenFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => IssueInput.parse(d))
  .handler(async ({ data, context }) => {
    const result = await (context.supabase as unknown as RpcSupabase).rpc("emis_qr_issue", {
      p_location_id: data.locationId,
    });
    if (result.error) throw new Error(result.error.message);
    return result.data as unknown as QrTokenIssue;
  });

/* ------------------------------------------------------------------ */
/* Staff: register attendance from a scanned QR + GPS                 */
/* ------------------------------------------------------------------ */
const RegisterInput = z.object({
  nonce: z.string().min(1),
  signature: z.string().min(1),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  accuracy: z.number().optional(),
  exception: z.string().max(1000).optional(),
});

export const registerQrAttendanceFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => RegisterInput.parse(d))
  .handler(async ({ data, context }) => {
    const result = await (context.supabase as unknown as RpcSupabase).rpc("emis_qr_register", {
      p_nonce: data.nonce,
      p_signature: data.signature,
      p_lat: data.latitude ?? null,
      p_lng: data.longitude ?? null,
      p_accuracy: data.accuracy ?? null,
      p_exception: data.exception ?? "",
    });
    if (result.error) throw new Error(result.error.message);
    return result.data as unknown as QrRegisterResult;
  });

/* ------------------------------------------------------------------ */
/* HR/Admin: QR attendance reporting                                  */
/* ------------------------------------------------------------------ */
const ReportInput = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
});
export const qrReportingFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => ReportInput.parse(d))
  .handler(async ({ data, context }) => {
    const result = await (context.supabase as unknown as RpcSupabase).rpc("emis_qr_reporting", {
      p_from: data.from ?? null,
      p_to: data.to ?? null,
    });
    if (result.error) throw new Error(result.error.message);
    return result.data as unknown as QrReport;
  });

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */
export interface QrLocationItem {
  location_id: string;
  location_code: string;
  location_name: string;
  department_code: string | null;
  location_type: string;
  latitude: number | null;
  longitude: number | null;
  geofence_radius_m: number;
  is_active: boolean;
  created_at: string;
}
export interface QrTokenIssue {
  token_id: string;
  location_id: string;
  location_name: string;
  nonce: string;
  signature: string;
  expires_at: string;
  rotation_seconds: number;
  payload: string;
}
export interface QrRegisterResult {
  event_id: string;
  reference_no: string;
  action: string;
  location_name: string;
  qr_status: string;
  gps_status: string;
  distance_m: number | null;
  staff_id: string;
  time: string;
}
export interface QrReport {
  events: {
    event_id: string;
    reference_no: string;
    staff_id: string;
    staff_name: string;
    department: string;
    location_name: string;
    action: string;
    qr_status: string;
    gps_status: string;
    distance_m: number | null;
    created_at: string;
  }[];
  summary: {
    total: number;
    verified: number;
    gps_failures: number;
    by_location: { location: string; count: number }[];
  };
}

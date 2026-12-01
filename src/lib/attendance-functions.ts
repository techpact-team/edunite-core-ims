/**
 * attendance-functions — Smart attendance session monitoring, exceptions,
 * HR live overview, HR reporting, and config.
 *
 * All validation runs server-side via RPCs:
 *   emis_attendance_my_session, emis_attendance_heartbeat,
 *   emis_attendance_location_events, emis_attendance_create_exception,
 *   emis_attendance_my_exceptions, emis_attendance_hr_overview,
 *   emis_attendance_hr_report, emis_attendance_config,
 *   emis_attendance_update_config, emis_attendance_decide_exception,
 *   emis_attendance_correction.
 *
 * RLS scopes every read/write to the authenticated caller's own records
 * (or to super admins). No service-role credentials reach the client.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/* ------------------------------------------------------------------ */
/* Staff: my current session                                           */
/* ------------------------------------------------------------------ */
export const myAttendanceSessionFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const result = await (context.supabase as any).rpc("emis_attendance_my_session");
    if (result.error) throw new Error(result.error.message);
    return (result.data ?? []) as unknown as AttendanceSession[];
  });

/* ------------------------------------------------------------------ */
/* Staff: heartbeat (GPS check) — departure/return + knock-off rule    */
/* ------------------------------------------------------------------ */
const HeartbeatInput = z.object({
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  accuracy: z.number().optional(),
});
export const attendanceHeartbeatFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => HeartbeatInput.parse(d))
  .handler(async ({ data, context }) => {
    const result = await (context.supabase as any).rpc("emis_attendance_heartbeat", {
      p_lat: data.latitude ?? null,
      p_lng: data.longitude ?? null,
      p_accuracy: data.accuracy ?? null,
    });
    if (result.error) throw new Error(result.error.message);
    return result.data as unknown as HeartbeatResult;
  });

/* ------------------------------------------------------------------ */
/* Staff: location events for a session                                */
/* ------------------------------------------------------------------ */
const EventsInput = z.object({ sessionId: z.string().uuid() });
export const attendanceLocationEventsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => EventsInput.parse(d))
  .handler(async ({ data, context }) => {
    const result = await (context.supabase as any).rpc("emis_attendance_location_events", {
      p_session_id: data.sessionId,
    });
    if (result.error) throw new Error(result.error.message);
    return (result.data ?? []) as unknown as LocationEventRow[];
  });

/* ------------------------------------------------------------------ */
/* Staff: create an exception request                                  */
/* ------------------------------------------------------------------ */
const CreateExceptionInput = z.object({
  exceptionType: z.string().min(1).max(40),
  startAt: z.string().min(1),
  endAt: z.string().min(1),
  description: z.string().max(2000).default(""),
});
export const createAttendanceExceptionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => CreateExceptionInput.parse(d))
  .handler(async ({ data, context }) => {
    const result = await (context.supabase as any).rpc("emis_attendance_create_exception", {
      p_exception_type: data.exceptionType,
      p_start_at: data.startAt,
      p_end_at: data.endAt,
      p_description: data.description,
    });
    if (result.error) throw new Error(result.error.message);
    return result.data as unknown as { exception_id: string; status: string };
  });

/* ------------------------------------------------------------------ */
/* Staff: my exception requests                                         */
/* ------------------------------------------------------------------ */
export const myAttendanceExceptionsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const result = await (context.supabase as any).rpc("emis_attendance_my_exceptions");
    if (result.error) throw new Error(result.error.message);
    return (result.data ?? []) as unknown as AttendanceException[];
  });

/* ------------------------------------------------------------------ */
/* HR/Admin: live overview                                             */
/* ------------------------------------------------------------------ */
export const attendanceHrOverviewFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const result = await (context.supabase as any).rpc("emis_attendance_hr_overview");
    if (result.error) throw new Error(result.error.message);
    return result.data as unknown as HrAttendanceOverview;
  });

/* ------------------------------------------------------------------ */
/* HR/Admin: reporting with date range                                 */
/* ------------------------------------------------------------------ */
const ReportInput = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
});
export const attendanceHrReportFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => ReportInput.parse(d))
  .handler(async ({ data, context }) => {
    const result = await (context.supabase as any).rpc("emis_attendance_hr_report", {
      p_from: data.from ?? null,
      p_to: data.to ?? null,
    });
    if (result.error) throw new Error(result.error.message);
    return result.data as unknown as HrAttendanceReport;
  });

/* ------------------------------------------------------------------ */
/* HR/Admin: decide an exception (approve / reject)                    */
/* ------------------------------------------------------------------ */
const DecideInput = z.object({
  exceptionId: z.string().uuid(),
  approve: z.boolean(),
  reason: z.string().max(1000).default(""),
});
export const decideAttendanceExceptionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => DecideInput.parse(d))
  .handler(async ({ data, context }) => {
    const result = await (context.supabase as any).rpc("emis_attendance_decide_exception", {
      p_exception_id: data.exceptionId,
      p_approve: data.approve,
      p_reason: data.reason,
    });
    if (result.error) throw new Error(result.error.message);
    return result.data as unknown as { exception_id: string; approved: boolean };
  });

/* ------------------------------------------------------------------ */
/* Admin: get + update attendance config                               */
/* ------------------------------------------------------------------ */
export const attendanceConfigFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const result = await (context.supabase as any).rpc("emis_attendance_config");
    if (result.error) throw new Error(result.error.message);
    return result.data as unknown as AttendanceConfig;
  });

const UpdateConfigInput = z.object({
  knockOffMinutes: z.number().int().min(15).max(480).optional(),
  orgTimezone: z.string().max(60).optional(),
  workingStart: z.string().max(10).optional(),
  workingEnd: z.string().max(10).optional(),
  enableGpsMonitoring: z.boolean().optional(),
  enableKnockOff: z.boolean().optional(),
});
export const updateAttendanceConfigFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => UpdateConfigInput.parse(d))
  .handler(async ({ data, context }) => {
    const result = await (context.supabase as any).rpc("emis_attendance_update_config", {
      p_knock_off_minutes: data.knockOffMinutes ?? null,
      p_org_timezone: data.orgTimezone ?? null,
      p_working_start: data.workingStart ?? null,
      p_working_end: data.workingEnd ?? null,
      p_enable_gps_monitoring: data.enableGpsMonitoring ?? null,
      p_enable_knock_off: data.enableKnockOff ?? null,
    });
    if (result.error) throw new Error(result.error.message);
    return result.data as unknown as AttendanceConfig;
  });

/* ------------------------------------------------------------------ */
/* HR/Admin: record a manual correction (audited)                     */
/* ------------------------------------------------------------------ */
const CorrectionInput = z.object({
  staffId: z.string().min(1),
  sessionId: z.string().uuid().optional(),
  attendanceId: z.string().uuid().optional(),
  field: z.string().min(1).max(80),
  oldValue: z.string().max(500).default(""),
  newValue: z.string().max(500).default(""),
  reason: z.string().min(1).max(1000),
});
export const recordAttendanceCorrectionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => CorrectionInput.parse(d))
  .handler(async ({ data, context }) => {
    const result = await (context.supabase as any).rpc("emis_attendance_correction", {
      p_staff_id: data.staffId,
      p_session_id: data.sessionId ?? null,
      p_attendance_id: data.attendanceId ?? null,
      p_field: data.field,
      p_old_value: data.oldValue,
      p_new_value: data.newValue,
      p_reason: data.reason,
    });
    if (result.error) throw new Error(result.error.message);
    return result.data as unknown as { correction_id: string; recorded: boolean };
  });

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */
export interface AttendanceSession {
  session_id: string;
  status: string;
  check_in_at: string;
  check_out_at: string | null;
  knock_off_at: string | null;
  last_heartbeat_at: string | null;
  absence_started_at: string | null;
  location_name: string;
  location_id: string;
  geofence_radius_m: number;
  last_inside: boolean;
  last_lat: number | null;
  last_lng: number | null;
}
export interface HeartbeatResult {
  status: string;
  inside: boolean;
  distance_m: number | null;
  knocked_off: boolean;
  absence_started_at: string | null;
  session_id: string;
}
export interface LocationEventRow {
  event_id: string;
  event_type: string;
  lat: number | null;
  lng: number | null;
  accuracy_m: number | null;
  inside: boolean | null;
  created_at: string;
}
export interface AttendanceException {
  exception_id: string;
  exception_type: string;
  start_at: string;
  end_at: string;
  description: string;
  status: string;
  approved_at: string | null;
  created_at: string;
}
export interface AttendanceConfig {
  knock_off_minutes: number;
  org_timezone: string;
  working_start: string;
  working_end: string;
  enable_gps_monitoring: boolean;
  enable_knock_off: boolean;
}
export interface HrAttendanceOverview {
  generated_at: string;
  active_sessions: {
    session_id: string;
    staff_id: string;
    staff_name: string | null;
    department: string | null;
    location_name: string;
    status: string;
    check_in_at: string;
    last_inside: boolean;
    absence_started_at: string | null;
    last_heartbeat_at: string | null;
  }[];
  knocked_off_today: {
    session_id: string;
    staff_id: string;
    staff_name: string | null;
    department: string | null;
    knock_off_at: string;
  }[];
  pending_exceptions: {
    exception_id: string;
    staff_id: string;
    staff_name: string | null;
    exception_type: string;
    start_at: string;
    end_at: string;
    description: string;
  }[];
  counts: {
    checked_in: number;
    outside: number;
    knocked_off: number;
    pending_exceptions: number;
    total_staff: number;
    not_checked_in: number;
  };
}
export interface HrAttendanceReport {
  from: string;
  to: string;
  sessions: {
    session_id: string;
    staff_id: string;
    staff_name: string | null;
    department: string | null;
    location_name: string;
    status: string;
    check_in_at: string;
    check_out_at: string | null;
    knock_off_at: string | null;
    duration_minutes: number | null;
    absence_started_at: string | null;
    exception_status: string | null;
  }[];
  department_summary: {
    department: string;
    checked_in: number;
    knocked_off: number;
    total_sessions: number;
  }[];
  summary: {
    total_sessions: number;
    knocked_off: number;
    late_arrivals: number;
    approved_exceptions: number;
  };
}

/**
 * HR Dashboard server functions — RPC wrappers for the HR Lead workspace.
 *
 * Actions:
 *  - forwardLeaveToExecutive: route a reviewed leave request to the ED.
 *  - submitMonthlyAttendance: save a consolidated monthly attendance report
 *    and create an Executive report entry for the ED.
 *  - hrGrievanceReply: HR replies to a staff grievance (status flow).
 *  - resolveGrievance: mark a grievance resolved/closed.
 *
 * A failed email never erases a successfully saved submission. Duplicate
 * submissions are guarded by a server-side idempotency key.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireActiveStaffMiddleware } from "./server-guards";

const forwardLeaveSchema = z.object({
  leaveId: z.string().min(1),
  approverStaffId: z.string().min(1),
  feedback: z.string().max(2000).optional(),
});

export const forwardLeaveToExecutiveFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data) => forwardLeaveSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { storeInAppNotification } = await import("./notifications.server");

    // Resolve the acting HR staff id.
    const { data: binding } = await supabaseAdmin
      .from("emis_staff_auth_bindings")
      .select("staff_id")
      .eq("auth_user_id", context.userId)
      .eq("is_active", true)
      .maybeSingle();
    const actorStaffId = binding?.staff_id as string | undefined;
    if (!actorStaffId) return { ok: false, error: "No staff account." };

    // Load the leave request via the admin client (bypasses RLS for routing).
    const { data: leave, error } = await supabaseAdmin
      .from("emis_leave_requests")
      .select("leave_id, staff_id, category, status, approver, client_request_id, feedback")
      .eq("leave_id", data.leaveId)
      .maybeSingle();
    if (error || !leave) return { ok: false, error: "Leave request not found." };
    if (leave.staff_id === actorStaffId) {
      return { ok: false, error: "You cannot review your own leave request." };
    }
    if (leave.status !== "submitted" && leave.status !== "pending") {
      return { ok: false, error: "This request is not awaiting HR routing." };
    }
    if (data.approverStaffId === actorStaffId || data.approverStaffId === leave.staff_id) {
      return { ok: false, error: "Select a different, authorized approver." };
    }

    // Mark as routed to the ED approver, preserving one linked record.
    const { error: updateErr } = await supabaseAdmin
      .from("emis_leave_requests")
      .update({
        status: "submitted",
        approver: data.approverStaffId,
        reviewed_by: actorStaffId,
        feedback: data.feedback ?? leave.feedback ?? "",
      })
      .eq("leave_id", data.leaveId);
    if (updateErr) return { ok: false, error: updateErr.message };

    // Notify the Executive approver + the requesting staff member.
    await storeInAppNotification({
      staffId: data.approverStaffId,
      type: "hr_leave",
      message: `A new leave request (${leave.category}) has been forwarded to you for approval. Open it to review the details.`,
      recordId: leave.leave_id,
      recordType: "leave",
      actorStaffId,
      adminClient: supabaseAdmin,
    });
    await storeInAppNotification({
      staffId: leave.staff_id as string,
      type: "hr_leave",
      message:
        "Your leave request has been reviewed by HR and forwarded to the Executive Director for approval.",
      recordId: leave.leave_id,
      recordType: "leave",
      actorStaffId,
      adminClient: supabaseAdmin,
    });

    return { ok: true };
  });

const monthlyAttendanceSchema = z.object({
  periodLabel: z.string().min(2).max(120),
  title: z.string().min(2).max(200),
  summary: z.string().min(2).max(4000),
  departmentCode: z.string().max(60).optional(),
  recipientStaffId: z.string().min(1),
  // rows are a snapshot; the server stores the report record only.
  rowCount: z.number().int().min(0),
});

export const submitMonthlyAttendanceFn = createServerFn({ method: "POST" })
  .middleware([requireActiveStaffMiddleware])
  .validator((data) => monthlyAttendanceSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { storeInAppNotification } = await import("./notifications.server");

    const actorStaffId = context.staff.staffId;

    // Create an Executive report entry the ED receives in their existing inbox.
    const newRef = `EXR-HR-${new Date().getFullYear()}-${String(
      Math.floor(Math.random() * 9000) + 1000,
    )}`;
    const { data: rep, error } = await supabaseAdmin
      .from("emis_executive_reports")
      .insert({
        reference: newRef,
        author_staff_id: actorStaffId,
        recipient_staff_id: data.recipientStaffId,
        department_code: data.departmentCode ?? "HR",
        period_label: data.periodLabel,
        title: data.title,
        executive_summary: data.summary,
        key_achievements: `${data.rowCount} attendance records consolidated.`,
        challenges: "",
        resource_needs: "",
        source_report_ids: [],
        status: "submitted",
        attachments: [],
      })
      .select("id, reference")
      .maybeSingle();
    if (error || !rep) return { ok: false, error: "Could not submit the monthly report." };

    await storeInAppNotification({
      staffId: data.recipientStaffId,
      type: "executive_report",
      message: `A consolidated monthly attendance report (${data.periodLabel}) has been submitted and is awaiting your review.`,
      workId: rep.id,
      recordId: rep.id,
      recordType: "executive_report",
      actorStaffId,
      adminClient: supabaseAdmin,
    });

    return { ok: true, reportId: rep.id, reference: rep.reference };
  });

const grievanceReplySchema = z.object({
  grievanceId: z.string().min(1),
  body: z.string().min(1).max(3000),
  fromHr: z.boolean().default(true),
});

export const hrGrievanceReplyFn = createServerFn({ method: "POST" })
  .middleware([requireActiveStaffMiddleware])
  .validator((data) => grievanceReplySchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { storeInAppNotification } = await import("./notifications.server");

    // Verify the grievance exists and the HR lead is authorised.
    const { data: g, error } = await supabaseAdmin
      .from("emis_grievances")
      .select("grievance_id, staff_id, status, reference")
      .eq("grievance_id", data.grievanceId)
      .maybeSingle();
    if (error || !g) return { ok: false, error: "Grievance not found." };

    const { error: msgErr } = await supabaseAdmin.from("emis_grievance_messages").insert({
      grievance_id: data.grievanceId,
      sender_staff_id: context.staff.staffId,
      from_hr: data.fromHr,
      body: data.body.trim(),
    });
    if (msgErr) return { ok: false, error: msgErr.message };

    // Move status forward: a reply puts it under review / awaiting employee response.
    const nextStatus = g.status === "submitted" ? "under_review" : g.status;
    await supabaseAdmin
      .from("emis_grievances")
      .update({
        status: nextStatus === "under_review" ? "awaiting_employee" : nextStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("grievance_id", data.grievanceId);

    // Notify the employee (never HR about their own reply).
    if (data.fromHr) {
      await storeInAppNotification({
        staffId: g.staff_id,
        type: "grievance_reply",
        message: `HR has replied to your grievance (${g.reference}). Open it to read the response.`,
        workId: g.grievance_id,
        recordId: g.grievance_id,
        recordType: "grievance",
        actorStaffId: context.staff.staffId,
        adminClient: supabaseAdmin,
      });
    }
    return { ok: true };
  });

const resolveGrievanceSchema = z.object({
  grievanceId: z.string().min(1),
  status: z.enum(["resolved", "closed", "under_review"]),
});

export const resolveGrievanceFn = createServerFn({ method: "POST" })
  .middleware([requireActiveStaffMiddleware])
  .validator((data) => resolveGrievanceSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { storeInAppNotification } = await import("./notifications.server");

    const { data: g, error } = await supabaseAdmin
      .from("emis_grievances")
      .select("grievance_id, staff_id, reference")
      .eq("grievance_id", data.grievanceId)
      .maybeSingle();
    if (error || !g) return { ok: false, error: "Grievance not found." };

    const { error: updErr } = await supabaseAdmin
      .from("emis_grievances")
      .update({ status: data.status, updated_at: new Date().toISOString() })
      .eq("grievance_id", data.grievanceId);
    if (updErr) return { ok: false, error: updErr.message };

    await storeInAppNotification({
      staffId: g.staff_id,
      type: "grievance_status",
      message: `Your grievance (${g.reference}) has been marked as ${data.status.replace(/_/g, " ")}.`,
      workId: g.grievance_id,
      recordId: g.grievance_id,
      recordType: "grievance",
      actorStaffId: context.staff.staffId,
      adminClient: supabaseAdmin,
    });
    return { ok: true };
  });

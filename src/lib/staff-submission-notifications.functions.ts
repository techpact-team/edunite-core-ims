/**
 * Staff submission notifications — RPC wrappers.
 *
 * Called from client components (StaffAttendanceTab, StaffLeaveTab, etc.)
 * after a successful database write. Triggers email + in-app notifications
 * to both the submitting staff member and their configured reporting recipient.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const notifySchema = z.object({
  staffId: z.string().min(1),
  kind: z.enum(["attendance", "leave", "hr_request", "operational_report"]),
  summary: z.string().min(2).max(500),
  category: z.enum(["hr", "operational", "executive"]).optional(),
});

export const notifyStaffSubmissionFn = createServerFn({ method: "POST" })
  .validator((data) => notifySchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { notifyStaffSubmission } = await import("./staff-submission-notifications.server");
    const opts: Parameters<typeof notifyStaffSubmission>[0] = {
      adminClient: supabaseAdmin,
      staffId: data.staffId,
      kind: data.kind,
      summary: data.summary,
    };
    if (data.category) opts.category = data.category;
    try {
      await notifyStaffSubmission(opts);
    } catch (err) {
      console.warn("[notifyStaffSubmissionFn] notification failed:", err);
    }
    return { ok: true };
  });

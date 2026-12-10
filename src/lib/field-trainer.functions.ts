import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Regional Field Trainer — server-side context resolution and notifications.
 *
 * The trainer's own field records are read/written directly from the browser
 * client (RLS scopes every row to `auth.uid() = created_by`). The server
 * resolves only what the browser cannot safely determine itself: the trainer's
 * verified staff identity, the configured National Coordinator (from the real
 * EMIS Staff Directory, never fabricated), whether the caller IS the National
 * Coordinator, the list of assignable regional trainers (for NC assignments),
 * and dispatch of report notifications through the existing EMIS notification
 * + mail services.
 */

export type FieldTrainerCoordinator = {
  staffId: string;
  name: string;
  email: string | null;
} | null;

export type AssignableTrainer = {
  staffId: string;
  name: string;
};

export type FieldTrainerContext = {
  staffId: string | null;
  staffName: string | null;
  coordinator: FieldTrainerCoordinator;
  isNationalCoordinator: boolean;
  trainers: AssignableTrainer[];
};

export type FieldReportNoticeResult = {
  coordinatorName: string;
  coordinatorNotified: { inApp: boolean; email: boolean };
  senderNotified: { inApp: boolean; email: boolean };
};

// Server-only admin client (typed loosely: field tables are not in generated types yet).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AdminClient = any;

type ResolvedCoordinator = {
  staffId: string;
  name: string;
  email: string | null;
};

/**
 * A coordinator is only "available" when an active staff record carries the
 * national_coordinator dashboard_key AND has a live auth binding — i.e. a real
 * person who can sign in and receive the report/message.
 */
async function resolveCoordinator(admin: AdminClient): Promise<ResolvedCoordinator | null> {
  const { data: ncStaff } = await admin
    .from("emis_staff")
    .select("staff_id, full_name")
    .eq("dashboard_key", "national_coordinator")
    .eq("status", "active")
    .limit(1)
    .maybeSingle();
  if (!ncStaff) return null;

  const { data: ncBinding } = await admin
    .from("emis_staff_auth_bindings")
    .select("auth_user_id")
    .eq("staff_id", ncStaff.staff_id)
    .eq("is_active", true)
    .maybeSingle();
  if (!ncBinding?.auth_user_id) return null;

  let email: string | null = null;
  try {
    const { data: ncUser } = await admin.auth.admin.getUserById(ncBinding.auth_user_id);
    email = ncUser.user?.email ?? null;
  } catch {
    email = null;
  }
  return {
    staffId: ncStaff.staff_id,
    name: ncStaff.full_name ?? "National Coordinator",
    email,
  };
}

/** Active regional field trainers the NC can assign work to. */
async function listAssignableTrainers(admin: AdminClient): Promise<AssignableTrainer[]> {
  const { data } = await admin
    .from("emis_staff")
    .select("staff_id, full_name")
    .eq("dashboard_key", "regional_field_trainer")
    .eq("status", "active")
    .order("full_name", { ascending: true });
  if (!data) return [];
  return data
    .filter((s: { staff_id: string | null; full_name: string | null }) => Boolean(s.staff_id))
    .map((s: { staff_id: string; full_name: string | null }) => ({
      staffId: s.staff_id,
      name: s.full_name ?? s.staff_id,
    }));
}

export const getFieldTrainerContext = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const { getSafeAdmin } = await import("@/lib/safe-admin.server");
    const admin = await getSafeAdmin();
    if (!admin) {
      return {
        staffId: null,
        staffName: null,
        coordinator: null,
        isNationalCoordinator: false,
        trainers: [],
      } satisfies FieldTrainerContext;
    }

    // 1. Resolve the trainer's own staff binding + display name.
    const { data: binding } = await admin
      .from("emis_staff_auth_bindings")
      .select("staff_id")
      .eq("auth_user_id", userId)
      .eq("is_active", true)
      .maybeSingle();
    const staffId = binding?.staff_id ?? null;
    let staffName: string | null = null;
    if (staffId) {
      const { data: staff } = await admin
        .from("emis_staff")
        .select("full_name")
        .eq("staff_id", staffId)
        .maybeSingle();
      staffName = staff?.full_name ?? null;
    }

    // 2. Resolve the National Coordinator from the actual Staff Directory.
    const coordinator = await resolveCoordinator(admin);

    // 3. Determine whether the caller is themselves the National Coordinator,
    //    and (if so) load the assignable regional trainers.
    let isNationalCoordinator = false;
    if (staffId) {
      const { data: ncStaff } = await admin
        .from("emis_staff")
        .select("staff_id")
        .eq("staff_id", staffId)
        .eq("dashboard_key", "national_coordinator")
        .eq("status", "active")
        .maybeSingle();
      isNationalCoordinator = Boolean(ncStaff);
    }

    const trainers = isNationalCoordinator ? await listAssignableTrainers(admin) : [];

    return {
      staffId,
      staffName,
      coordinator,
      isNationalCoordinator,
      trainers,
    } satisfies FieldTrainerContext;
  });

/**
 * Dispatches the formal submission notices for a field report:
 * - the National Coordinator receives an in-app notification and email with
 *   the report title, sender, reporting period and a link to the record;
 * - the sender receives a submission confirmation.
 * Every channel reports its real dispatch result — nothing is assumed.
 */
export const notifyFieldReportSubmitted = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) => {
    const input = data as { reportId?: unknown } | null;
    if (typeof input?.reportId !== "string" || !/^[0-9a-f-]{36}$/i.test(input.reportId)) {
      throw new Error("A valid report reference is required.");
    }
    return { reportId: input.reportId };
  })
  .handler(async ({ context, data }) => {
    const { userId } = context;
    const { getSafeAdmin } = await import("@/lib/safe-admin.server");
    const { notifyStaffMember } = await import("@/lib/notifications.server");
    const admin = await getSafeAdmin();
    if (!admin) throw new Error("Notification service is unavailable.");

    // The report must belong to the caller and be in the submitted state.
    const { data: report, error: reportError } = await admin
      .from("emis_field_coordinator_reports")
      .select("record_id, reference, title, reporting_period, status, created_by")
      .eq("record_id", data.reportId)
      .maybeSingle();
    if (reportError) throw new Error(reportError.message);
    if (!report || report.created_by !== userId) throw new Error("Report not found.");
    if (report.status !== "submitted") {
      throw new Error("Only submitted reports can be notified.");
    }

    // Sender identity.
    const { data: senderBinding } = await admin
      .from("emis_staff_auth_bindings")
      .select("staff_id")
      .eq("auth_user_id", userId)
      .eq("is_active", true)
      .maybeSingle();
    const senderStaffId: string | null = senderBinding?.staff_id ?? null;
    if (!senderStaffId) throw new Error("Your account is not linked to a staff record.");

    const { data: senderStaff } = await admin
      .from("emis_staff")
      .select("full_name")
      .eq("staff_id", senderStaffId)
      .maybeSingle();
    const senderName: string = senderStaff?.full_name ?? "Regional Field Trainer";
    let senderEmail: string | null = null;
    try {
      const { data: senderUser } = await admin.auth.admin.getUserById(userId);
      senderEmail = senderUser.user?.email ?? null;
    } catch {
      senderEmail = null;
    }

    // Recipient — must be a real configured National Coordinator.
    const coordinator = await resolveCoordinator(admin);
    if (!coordinator) {
      throw new Error("No National Coordinator is configured. The report remains saved.");
    }

    const period = report.reporting_period ? ` for ${report.reporting_period}` : "";
    const meta = {
      recordId: report.record_id as string,
      recordType: "field_coordinator_report",
      actorStaffId: senderStaffId,
      adminClient: admin,
    };

    const coordinatorRes = await notifyStaffMember({
      ...meta,
      staffId: coordinator.staffId,
      email: coordinator.email,
      name: coordinator.name,
      type: "field_report_submitted",
      message: `${senderName} submitted the field report "${report.title}" (${report.reference})${period}. Open Coordinator Reports to review it.`,
    });

    const senderRes = await notifyStaffMember({
      ...meta,
      staffId: senderStaffId,
      email: senderEmail,
      name: senderName,
      type: "field_report_submitted",
      message: `Your field report "${report.title}" (${report.reference})${period} was submitted to ${coordinator.name}.`,
    });

    return {
      coordinatorName: coordinator.name,
      coordinatorNotified: {
        inApp: coordinatorRes.inApp?.success === true,
        email: coordinatorRes.email?.success === true,
      },
      senderNotified: {
        inApp: senderRes.inApp?.success === true,
        email: senderRes.email?.success === true,
      },
    } satisfies FieldReportNoticeResult;
  });

/**
 * National Coordinator review/return action on a field report. Records a review
 * history entry, updates the report status + feedback, and notifies the report
 * owner of the outcome. Only the configured National Coordinator may call this.
 */
export const reviewFieldReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) => {
    const input = data as {
      reportId?: unknown;
      action?: unknown;
      feedback?: unknown;
    } | null;
    if (typeof input?.reportId !== "string" || !/^[0-9a-f-]{36}$/i.test(input.reportId)) {
      throw new Error("A valid report reference is required.");
    }
    if (input.action !== "reviewed" && input.action !== "returned") {
      throw new Error("Action must be 'reviewed' or 'returned'.");
    }
    return {
      reportId: input.reportId,
      action: input.action as "reviewed" | "returned",
      feedback: typeof input.feedback === "string" ? input.feedback : "",
    };
  })
  .handler(async ({ context, data }) => {
    const { userId } = context;
    const { getSafeAdmin } = await import("@/lib/safe-admin.server");
    const { notifyStaffMember } = await import("@/lib/notifications.server");
    const admin = await getSafeAdmin();
    if (!admin) throw new Error("Service is unavailable.");

    // Caller must be the National Coordinator.
    const { data: ncBinding } = await admin
      .from("emis_staff_auth_bindings")
      .select("staff_id")
      .eq("auth_user_id", userId)
      .eq("is_active", true)
      .maybeSingle();
    const ncStaffId: string | null = ncBinding?.staff_id ?? null;
    if (!ncStaffId) throw new Error("Your account is not linked to a staff record.");

    const { data: ncStaff } = await admin
      .from("emis_staff")
      .select("staff_id, dashboard_key, status")
      .eq("staff_id", ncStaffId)
      .maybeSingle();
    if (!ncStaff || ncStaff.dashboard_key !== "national_coordinator" || ncStaff.status !== "active") {
      throw new Error("Only the National Coordinator may review field reports.");
    }

    // Load the report.
    const { data: report, error: reportError } = await admin
      .from("emis_field_coordinator_reports")
      .select("record_id, reference, title, created_by")
      .eq("record_id", data.reportId)
      .maybeSingle();
    if (reportError) throw new Error(reportError.message);
    if (!report) throw new Error("Report not found.");

    const now = new Date().toISOString();
    const newStatus = data.action === "reviewed" ? "reviewed" : "refinements_requested";

    const { error: updateError } = await admin
      .from("emis_field_coordinator_reports")
      .update({
        status: newStatus,
        review_feedback: data.feedback,
        reviewed_at: now,
        reviewer_staff_id: ncStaffId,
        updated_at: now,
      })
      .eq("record_id", data.reportId);
    if (updateError) throw new Error(updateError.message);

    // Append a review history entry.
    const { error: reviewError } = await admin
      .from("emis_field_report_reviews")
      .insert({
        report_id: data.reportId,
        created_by: userId,
        reviewer_staff_id: ncStaffId,
        action: data.action,
        feedback: data.feedback,
      });
    if (reviewError) throw new Error(reviewError.message);

    // Notify the report owner.
    const { data: ownerBinding } = await admin
      .from("emis_staff_auth_bindings")
      .select("staff_id")
      .eq("auth_user_id", report.created_by)
      .eq("is_active", true)
      .maybeSingle();
    const ownerStaffId: string | null = ownerBinding?.staff_id ?? null;
    let ownerEmail: string | null = null;
    let ownerName = "Regional Field Trainer";
    if (ownerStaffId) {
      const { data: ownerStaff } = await admin
        .from("emis_staff")
        .select("full_name")
        .eq("staff_id", ownerStaffId)
        .maybeSingle();
      ownerName = ownerStaff?.full_name ?? ownerName;
    }
    try {
      const { data: ownerUser } = await admin.auth.admin.getUserById(report.created_by);
      ownerEmail = ownerUser.user?.email ?? null;
    } catch {
      ownerEmail = null;
    }

    const verb = data.action === "reviewed" ? "reviewed and approved" : "returned for correction";
    if (ownerStaffId) {
      await notifyStaffMember({
        recordId: report.record_id,
        recordType: "field_coordinator_report",
        actorStaffId: ncStaffId,
        adminClient: admin,
        staffId: ownerStaffId,
        email: ownerEmail,
        name: ownerName,
        type: "field_report_reviewed",
        message: `The National Coordinator ${verb} your report "${report.title}" (${report.reference}).${data.feedback ? ` Feedback: ${data.feedback}` : ""}`,
      });
    }

    return { status: newStatus, action: data.action };
  });

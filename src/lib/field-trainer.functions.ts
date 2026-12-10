import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Regional Field Trainer — server-side context resolution and notifications.
 *
 * The trainer's own field records are read/written directly from the browser
 * client (RLS scopes every row to `auth.uid() = created_by`). The server
 * resolves only what the browser cannot safely determine itself: the trainer's
 * verified staff identity, the configured National Coordinator (from the real
 * EMIS Staff Directory, never fabricated), and dispatch of report notifications
 * through the existing EMIS notification + mail services.
 */

export type FieldTrainerCoordinator = {
  staffId: string;
  name: string;
  email: string | null;
} | null;

export type FieldTrainerContext = {
  staffId: string | null;
  staffName: string | null;
  coordinator: FieldTrainerCoordinator;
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

export const getFieldTrainerContext = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const { getSafeAdmin } = await import("@/lib/safe-admin.server");
    const admin = await getSafeAdmin();
    if (!admin) {
      return { staffId: null, staffName: null, coordinator: null } satisfies FieldTrainerContext;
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

    return { staffId, staffName, coordinator } satisfies FieldTrainerContext;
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

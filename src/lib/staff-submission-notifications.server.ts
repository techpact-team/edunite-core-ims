/**
 * Staff submission notification helper — server-only.
 *
 * Sends dual-channel notifications (email + in-app) when a staff member
 * submits an attendance, leave, HR request, or operational report.
 *
 * Both the submitting staff member AND their configured reporting recipient
 * receive an email + in-app notification.
 *
 * Recipient is determined from emis_reporting_relationships (configured by
 * Super Admin), never typed by hand into a form.
 */
import { sendMail } from "./mail.server";
import { notificationEmail } from "./mail-templates.server";
import type { SupabaseClient } from "@supabase/supabase-js";

export type StaffSubmissionKind = "attendance" | "leave" | "hr_request" | "operational_report";

export type StaffCategory = "hr" | "operational" | "executive";

type StaffRow = {
  staff_id: string;
  full_name: string | null;
  email: string | null;
  department_name: string | null;
};

type ReportingRouteRow = {
  recipient_staff_id: string;
  category: string;
};

const CATEGORY_FOR_KIND: Record<StaffSubmissionKind, StaffCategory> = {
  attendance: "hr",
  leave: "hr",
  hr_request: "hr",
  operational_report: "operational",
};

const KIND_LABEL: Record<StaffSubmissionKind, string> = {
  attendance: "Attendance Record",
  leave: "Leave Request",
  hr_request: "HR Request",
  operational_report: "Operational Report",
};

export async function notifyStaffSubmission(opts: {
  adminClient: SupabaseClient;
  staffId: string;
  kind: StaffSubmissionKind;
  summary: string;
  category?: StaffCategory;
  /** Record id for deep-linking the in-app notification to the actual record. */
  recordId?: string;
  /** Record type label, e.g. "operational_report". Defaults to the kind. */
  recordType?: string;
}): Promise<void> {
  const effectiveCategory = opts.category ?? CATEGORY_FOR_KIND[opts.kind];
  const recordType = opts.recordType ?? opts.kind;

  // 1. Load the submitting staff member's profile
  const { data: staffRows } = await opts.adminClient
    .from("emis_staff")
    .select("staff_id, full_name, email, department_name")
    .eq("staff_id", opts.staffId)
    .limit(1);
  const staff: StaffRow | null = staffRows?.[0] ?? null;

  const staffName = staff?.full_name || opts.staffId;
  const staffEmail = staff?.email ?? null;

  // 2. Determine the configured recipient(s) for this category
  const { data: routes } = await opts.adminClient
    .from("emis_reporting_relationships")
    .select("recipient_staff_id, category")
    .eq("reporter_staff_id", opts.staffId)
    .eq("category", effectiveCategory)
    .eq("is_active", true);
  const recipientIds = (routes ?? []) as ReportingRouteRow[];

  // 3. Load recipient profiles
  let recipients: StaffRow[] = [];
  if (recipientIds.length > 0) {
    const ids = recipientIds.map((r) => r.recipient_staff_id);
    const { data: rRows } = await opts.adminClient
      .from("emis_staff")
      .select("staff_id, full_name, email, department_name")
      .in("staff_id", ids);
    recipients = (rRows ?? []) as StaffRow[];
  }

  const loginUrl =
    (typeof process !== "undefined" && process.env["APP_BASE_URL"]) ||
    "https://emis.edunite2serve.org";
  const kindLabel = KIND_LABEL[opts.kind];

  // 4. In-app notification to the submitting staff (confirmation copy)
  const staffInApp: Record<string, unknown> = {
    recipient_staff_id: opts.staffId,
    notification_type: `${opts.kind}_confirmation`,
    message:
      `Your ${kindLabel.toLowerCase()} has been submitted successfully. ${opts.summary}`.slice(
        0,
        500,
      ),
    record_type: recordType,
    actor_staff_id: opts.staffId,
  };
  if (opts.recordId) staffInApp["record_id"] = opts.recordId;
  await opts.adminClient.from("emis_notifications").insert(staffInApp);

  // 5. In-app notification to each recipient
  for (const r of recipients) {
    const inApp: Record<string, unknown> = {
      recipient_staff_id: r.staff_id,
      notification_type: `${opts.kind}_submission`,
      message:
        `A ${kindLabel.toLowerCase()} has been submitted by ${staffName} for your review. ${opts.summary}`.slice(
          0,
          500,
        ),
      record_type: recordType,
      actor_staff_id: opts.staffId,
    };
    if (opts.recordId) inApp["record_id"] = opts.recordId;
    await opts.adminClient.from("emis_notifications").insert(inApp);
  }

  // 6. Email to the submitting staff member (confirmation)
  if (staffEmail && /.+@.+\..+/.test(staffEmail)) {
    const { subject, html } = notificationEmail({
      name: staffName,
      title: `${kindLabel} Submitted`,
      message: `Your ${kindLabel.toLowerCase()} has been submitted successfully. ${opts.summary}`,
      loginUrl,
    });
    try {
      await sendMail({ to: staffEmail, subject, html });
    } catch {
      /* non-critical — in-app still delivered */
    }
  }

  // 7. Email to each recipient (review request)
  for (const r of recipients) {
    if (!r.email || !/.+@.+\..+/.test(r.email)) continue;
    const { subject, html } = notificationEmail({
      name: r.full_name || r.staff_id,
      title: `New ${kindLabel} from ${staffName}`,
      message: `${staffName} has submitted a ${kindLabel.toLowerCase()} for your review. ${opts.summary}`,
      loginUrl,
    });
    try {
      await sendMail({ to: r.email, subject, html });
    } catch {
      /* non-critical — in-app still delivered */
    }
  }
}

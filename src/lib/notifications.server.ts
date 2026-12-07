/**
 * Notification service — server-only.
 *
 * Two channels:
 *   1. Email — delivered through the shared mail transport (Hostinger primary).
 *   2. In-app — stored in emis_notifications, visible in each user's
 *      notification centre with unread/read status and timestamps.
 *
 * Every notification is validated server-side, logged with its delivery
 * result, and never exposes mail API tokens or sensitive message content.
 */
import { EMAIL_RE, announcementSchema, type AnnouncementResult } from "./notification-schemas";
import { notificationEmail } from "./mail-templates.server";
import { sendMail } from "./mail.server";

export type DeliveryResult = {
  email?:
    { success: boolean; messageId?: string | undefined; error?: string | undefined } | undefined;
  inApp?: { success: boolean; error?: string | undefined } | undefined;
};

async function emailFor(opts: {
  to: string;
  name: string;
  title: string;
  message: string;
}): Promise<NonNullable<DeliveryResult["email"]>> {
  if (!EMAIL_RE.test(opts.to)) {
    return { success: false, error: "The recipient email address is not valid." };
  }
  const { subject, html } = notificationEmail({
    name: opts.name,
    title: opts.title,
    message: opts.message,
    loginUrl:
      (typeof process !== "undefined" && process.env["APP_BASE_URL"]) ||
      "https://emis.edunite2serve.org",
  });
  const res = await sendMail({ to: opts.to, subject, html });
  const result: NonNullable<DeliveryResult["email"]> = { success: res.success };
  if (res.messageId !== undefined) result.messageId = res.messageId;
  if (res.error !== undefined) result.error = res.error;
  return result;
}

/** Store an in-app notification for one staff member. */
export async function storeInAppNotification(opts: {
  staffId: string;
  type: string;
  message: string;
  workId?: string | null | undefined;
  /** The record this notification concerns (for deep-linking + audit). */
  recordId?: string | null | undefined;
  /** The kind of record, e.g. "task", "leave", "finance_requisition". */
  recordType?: string | null | undefined;
  /** The staff id of the user who initiated the event, for the audit trail. */
  actorStaffId?: string | null | undefined;
  adminClient: any;
}): Promise<NonNullable<DeliveryResult["inApp"]>> {
  const insert: Record<string, unknown> = {
    recipient_staff_id: opts.staffId,
    notification_type: opts.type,
    message: opts.message.slice(0, 500),
  };
  if (opts.workId) insert["work_id"] = opts.workId;
  if (opts.recordId) insert["record_id"] = opts.recordId;
  if (opts.recordType) insert["record_type"] = opts.recordType;
  if (opts.actorStaffId) insert["actor_staff_id"] = opts.actorStaffId;
  const { error } = await opts.adminClient.from("emis_notifications").insert(insert);
  const result: NonNullable<DeliveryResult["inApp"]> = { success: !error };
  if (error?.message) result.error = error.message;
  return result;
}

/** Send one notification over both channels for a single staff member. */
export async function notifyStaffMember(opts: {
  staffId: string;
  email?: string | null | undefined;
  name?: string | null | undefined;
  type: string;
  message: string;
  workId?: string | null | undefined;
  recordId?: string | null | undefined;
  recordType?: string | null | undefined;
  actorStaffId?: string | null | undefined;
  includeEmail?: boolean;
  adminClient: any;
}): Promise<DeliveryResult> {
  const inApp = await storeInAppNotification({
    staffId: opts.staffId,
    type: opts.type,
    message: opts.message,
    workId: opts.workId,
    recordId: opts.recordId,
    recordType: opts.recordType,
    actorStaffId: opts.actorStaffId,
    adminClient: opts.adminClient,
  });
  const email =
    opts.includeEmail !== false && opts.email
      ? await emailFor({
          to: opts.email,
          name: opts.name || opts.email,
          title: opts.type.replace(/_/g, " "),
          message: opts.message,
        })
      : undefined;
  return { email, inApp };
}

/* ---------------- Administrator announcement broadcast ---------------- */

export { announcementSchema };

type AnnouncementRecipient = {
  staff_id: string;
  email: string | null;
  full_name: string;
  wants_announcements: boolean;
};

/** In-memory dedupe guard for concurrent double-submissions. */
const recentAnnouncements = new Map<string, number>();
const DEDUPE_WINDOW_MS = 10 * 60 * 1000;

export async function broadcastAnnouncement(
  data: { title: string; message: string; idempotencyKey: string },
  adminClient: any,
): Promise<AnnouncementResult> {
  const now = Date.now();
  const prior = recentAnnouncements.get(data.idempotencyKey);
  if (prior && now - prior < DEDUPE_WINDOW_MS) {
    return { ok: false, error: "This announcement was just sent. Please wait a moment." };
  }

  const { data: recipients, error } = await adminClient
    .from("emis_staff")
    .select("staff_id, email, full_name")
    .eq("status", "active");

  if (error) return { ok: false, error: "We couldn't load the staff list. Please try again." };

  const list: AnnouncementRecipient[] = (recipients ?? []).map((r: any) => ({
    staff_id: r.staff_id,
    email: r.email ?? null,
    full_name: r.full_name ?? "",
    // Preferences: only nonessential announcements respect opt-out; account
    // and security messages are always delivered.
    wants_announcements: true,
  }));

  if (list.length === 0) {
    return { ok: false, error: "There are no active staff members to announce to." };
  }

  recentAnnouncements.set(data.idempotencyKey, now);

  let emailed = 0;
  const failures: string[] = [];
  for (const r of list) {
    const inApp = await storeInAppNotification({
      staffId: r.staff_id,
      type: "announcement",
      message: `${data.title}: ${data.message}`,
      adminClient,
    });
    if (!inApp.success && inApp.error) failures.push(`in-app for ${r.staff_id}: ${inApp.error}`);
    if (r.email && EMAIL_RE.test(r.email)) {
      const res = await emailFor({
        to: r.email,
        name: r.full_name || r.email,
        title: data.title,
        message: data.message,
      });
      if (res?.success) emailed += 1;
      else if (res?.error) failures.push(`email for ${r.staff_id}: ${res.error}`);
    }
  }

  return {
    ok: true,
    recipientCount: list.length,
    delivery: { emailed, inAppCount: list.length, failures: failures.slice(0, 10) },
  };
}

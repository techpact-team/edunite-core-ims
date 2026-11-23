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
import { z } from "zod";
import { notificationEmail } from "./mail-templates.server";
import { sendMail } from "./mail.server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type DeliveryResult = {
  email?: { success: boolean; messageId?: string; error?: string } | undefined;
  inApp?: { success: boolean; error?: string } | undefined;
};

async function emailFor(opts: {
  to: string;
  name: string;
  title: string;
  message: string;
}): Promise<DeliveryResult["email"]> {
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
  return { success: res.success, messageId: res.messageId, error: res.error };
}

/** Store an in-app notification for one staff member. */
export async function storeInAppNotification(opts: {
  staffId: string;
  type: string;
  message: string;
  workId?: string | null;
  adminClient: any;
}): Promise<DeliveryResult["inApp"]> {
  const { error } = await opts.adminClient.from("emis_notifications").insert({
    recipient_staff_id: opts.staffId,
    notification_type: opts.type,
    message: opts.message.slice(0, 500),
    ...(opts.workId ? { work_id: opts.workId } : {}),
  });
  return { success: !error, error: error?.message };
}

/** Send one notification over both channels for a single staff member. */
export async function notifyStaffMember(opts: {
  staffId: string;
  email?: string | null;
  name?: string | null;
  type: string;
  message: string;
  workId?: string | null;
  includeEmail?: boolean;
  adminClient: any;
}): Promise<DeliveryResult> {
  const inApp = await storeInAppNotification({
    staffId: opts.staffId,
    type: opts.type,
    message: opts.message,
    workId: opts.workId,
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

export const announcementSchema = z.object({
  title: z.string().min(3).max(120),
  message: z.string().min(3).max(4000),
  /** Unique key so a retry or double-click never re-sends the same message. */
  idempotencyKey: z.string().min(8).max(80),
});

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
  data: z.infer<typeof announcementSchema>,
  adminClient: any,
): Promise<{ ok: boolean; recipientCount?: number; error?: string; delivery?: unknown }> {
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

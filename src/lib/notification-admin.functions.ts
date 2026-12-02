import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { announcementSchema, type AnnouncementResult } from "./notification-schemas";
import { isCallerSuperAdmin, resolveCallerStaffContext } from "./server-guards";

/**
 * Administrator-only notification actions.
 */
async function assertSuperAdmin(context: { userId: string }): Promise<boolean> {
  const ctx = await resolveCallerStaffContext(context.userId);
  return isCallerSuperAdmin(ctx);
}

/** Count of active staff — used to confirm before a broadcast is sent. */
export const getAnnouncementRecipientCountFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!(await assertSuperAdmin(context))) {
      return { ok: false as const, error: "You don't have permission to send announcements." };
    }
    const { getSafeAdmin } = await import("@/lib/safe-admin.server");
    const admin = await getSafeAdmin();
    if (!admin) return { ok: false as const, error: "The system is temporarily unavailable." };
    const { count, error } = await admin
      .from("emis_staff")
      .select("staff_id", { count: "exact", head: true })
      .eq("status", "active");
    if (error) return { ok: false as const, error: "We couldn't count the recipients." };
    return { ok: true as const, count: count ?? 0 };
  });

/** Broadcast an announcement to all active staff (email + in-app). */
export const broadcastAnnouncementFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) => announcementSchema.parse(data))
  .handler(async ({ data, context }): Promise<AnnouncementResult> => {
    if (!(await assertSuperAdmin(context))) {
      return { ok: false, error: "You don't have permission to send announcements." };
    }
    const { getSafeAdmin } = await import("@/lib/safe-admin.server");
    const admin = await getSafeAdmin();
    if (!admin) return { ok: false, error: "The system is temporarily unavailable." };
    const { broadcastAnnouncement } = await import("./notifications.server");
    return broadcastAnnouncement(data, admin);
  });

const testEmailSchema = z.object({ to: z.string().email() });

/** Secure administrator test action — sends a branded sample email. */
export const sendTestEmailFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) => testEmailSchema.parse(data))
  .handler(async ({ data, context }) => {
    if (!(await assertSuperAdmin(context))) {
      return { ok: false as const, error: "You don't have permission to send test emails." };
    }
    const { sendMail } = await import("./mail.server");
    const { notificationEmail } = await import("./mail-templates.server");
    const { subject, html } = notificationEmail({
      name: "Administrator",
      title: "Test message",
      message:
        "This is a sample message confirming that EMIS email delivery is working correctly. No action is required.",
      loginUrl:
        (typeof process !== "undefined" && process.env["APP_BASE_URL"]) ||
        "https://emis.edunite2serve.org",
    });
    const res = await sendMail({ to: data.to, subject, html });
    return res.success
      ? ({ ok: true as const, messageId: res.messageId } as const)
      : ({ ok: false as const, error: res.error ?? "The message couldn't be sent." } as const);
  });

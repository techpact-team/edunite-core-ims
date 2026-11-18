import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { sendMail } from "./mail.server";
import { invitationEmail, passwordResetEmail, notificationEmail } from "./mail-templates.server";

const appBaseUrl = () =>
  (typeof process !== "undefined" && process.env["APP_BASE_URL"]) ||
  (typeof process !== "undefined" && process.env["PUBLIC_SITE_URL"]) ||
  "https://emis.edunite2serve.org";

const loginUrl = () => `${appBaseUrl().replace(/\/$/, "")}/auth`;

/* ---------- Account invitation ---------- */

const inviteSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  role: z.string().min(1),
  department: z.string().min(1),
});

export const sendInvitationEmailFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => inviteSchema.parse(data))
  .handler(async ({ data }) => {
    // Generate a real recovery/setup link via the Supabase Admin API so the
    // email contains a token that completes the session on click.
    let setupLink = loginUrl();
    try {
      const { getSafeAdmin } = await import("@/lib/safe-admin.server");
      const admin = await getSafeAdmin();
      if (admin) {
        const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
          type: "recovery",
          email: data.email,
          options: { redirectTo: loginUrl() },
        });
        if (!linkErr && linkData?.properties?.action_link) {
          setupLink = linkData.properties.action_link;
        }
      }
    } catch (e) {
      console.warn("[Invitation] link generation fallback:", e);
    }

    const { subject, html } = invitationEmail({
      name: data.name,
      email: data.email,
      role: data.role,
      department: data.department,
      loginUrl: setupLink,
    });
    const res = await sendMail({ to: data.email, subject, html });
    return res;
  });

/* ---------- Password reset (admin-triggered) ---------- */

const resetSchema = z.object({
  email: z.string().email(),
  resetUrl: z.string().optional(),
});

export const sendPasswordResetEmailFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => resetSchema.parse(data))
  .handler(async ({ data }) => {
    let resetUrl = data.resetUrl || loginUrl();
    try {
      const { getSafeAdmin } = await import("@/lib/safe-admin.server");
      const admin = await getSafeAdmin();
      if (admin) {
        const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
          type: "recovery",
          email: data.email,
          options: { redirectTo: resetUrl },
        });
        if (!linkErr && linkData?.properties?.action_link) {
          resetUrl = linkData.properties.action_link;
        }
      }
    } catch (e) {
      console.warn("[AdminReset] link generation fallback:", e);
    }
    const { subject, html } = passwordResetEmail({ email: data.email, resetUrl });
    const res = await sendMail({ to: data.email, subject, html });
    return res;
  });

/* ---------- Generic in-app notification email ---------- */

const notifSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  title: z.string().min(1),
  message: z.string().min(1),
});

export const sendNotificationEmailFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => notifSchema.parse(data))
  .handler(async ({ data }) => {
    const { subject, html } = notificationEmail({
      name: data.name,
      title: data.title,
      message: data.message,
      loginUrl: loginUrl(),
    });
    const res = await sendMail({ to: data.email, subject, html });
    return res;
  });

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireActiveStaffMiddleware, requireSuperAdminMiddleware } from "./server-guards";
import { sendMail } from "./mail.server";
import { toAppSetupLink } from "./invite-link";
import {
  invitationEmail,
  passwordResetEmail,
  passwordChangedEmail,
  notificationEmail,
} from "./mail-templates.server";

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
  .middleware([requireSuperAdminMiddleware])
  .validator((data: unknown) => inviteSchema.parse(data))
  .handler(async ({ data }) => {
    // Generate a genuine invitation link via the Supabase Admin API.
    // type "invite" is correct for a brand-new user. If the auth user already
    // exists (e.g. a resend), Supabase rejects "invite" — fall back to a
    // "recovery" link so the recipient can still set their password. We never
    // fall back to a tokenless /auth URL.
    let setupLink = loginUrl();
    try {
      const { getSafeAdmin } = await import("@/lib/safe-admin.server");
      const admin = await getSafeAdmin();
      if (admin) {
        const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
          type: "invite",
          email: data.email,
          options: { redirectTo: loginUrl() },
        });
        if (!linkErr && linkData?.properties?.action_link) {
          setupLink = toAppSetupLink(linkData.properties.action_link, loginUrl());
        } else {
          const { data: recData, error: recErr } = await admin.auth.admin.generateLink({
            type: "recovery",
            email: data.email,
            options: { redirectTo: loginUrl() },
          });
          if (!recErr && recData?.properties?.action_link) {
            setupLink = toAppSetupLink(recData.properties.action_link, loginUrl());
          } else if (linkErr) {
            console.warn("[Invitation] invite link generation failed:", linkErr.message);
          } else if (recErr) {
            console.warn("[Invitation] recovery link generation failed:", recErr.message);
          }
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
  .middleware([requireSuperAdminMiddleware])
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
          resetUrl = toAppSetupLink(linkData.properties.action_link, loginUrl());
        } else if (linkErr) {
          console.warn("[AdminReset] recovery link generation failed:", linkErr.message);
        }
      }
    } catch (e) {
      console.warn("[AdminReset] link generation fallback:", e);
    }
    const { subject, html } = passwordResetEmail({ email: data.email, resetUrl });
    const res = await sendMail({ to: data.email, subject, html });
    return res;
  });

/* ---------- Password-changed security notification ---------- */

const passwordChangedSchema = z.object({
  email: z.string().email(),
});

export const sendPasswordChangedEmailFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) => passwordChangedSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { getSafeAdmin } = await import("@/lib/safe-admin.server");
    const admin = await getSafeAdmin();
    const { data: userRes } = admin
      ? await admin.auth.admin.getUserById(context.userId)
      : { data: { user: null } };
    const callerEmail = userRes?.user?.email?.toLowerCase();
    if (!callerEmail || callerEmail !== data.email.toLowerCase()) {
      return { success: false, error: "Unauthorized confirmation target." };
    }
    const { subject, html } = passwordChangedEmail({ email: data.email });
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
  .middleware([requireActiveStaffMiddleware])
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

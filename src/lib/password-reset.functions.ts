import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const resetRequestSchema = z.object({
  email: z.string().email(),
  redirectTo: z.string().optional(),
});

/**
 * Public password-reset request, called from the sign-in page.
 *
 * Uses Supabase's built-in password-recovery email service (the most reliable
 * path on the Cloudflare Workers edge runtime — no custom SMTP/HTTP provider
 * needed). The recovery link redirects to /auth where the session is completed
 * and the user sets a new password.
 *
 * To prevent email enumeration we always return a generic success-shaped
 * response — the actual send result is only surfaced in server logs.
 */
export const requestPasswordResetFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => resetRequestSchema.parse(data))
  .handler(async ({ data }) => {
    const appBaseUrl =
      (typeof process !== "undefined" && process.env["APP_BASE_URL"]) ||
      (typeof process !== "undefined" && process.env["PUBLIC_SITE_URL"]) ||
      "https://emis.edunite2serve.org";
    const redirectTo = data.redirectTo || `${appBaseUrl.replace(/\/$/, "")}/auth`;

    let sent = false;
    let sendError: string | undefined;

    // 1. Try Supabase's built-in resetPasswordEmail via the admin API
    //    (generateLink + send through Supabase's own email service).
    try {
      const { getSafeAdmin } = await import("@/lib/safe-admin.server");
      const admin = await getSafeAdmin();
      if (admin) {
        // generateLink with type 'recovery' creates a real recovery token.
        // The email is sent by Supabase's built-in auth email service.
        const { error: linkErr } = await admin.auth.admin.generateLink({
          type: "recovery",
          email: data.email,
          options: { redirectTo },
        });
        if (linkErr) {
          console.warn("[PasswordReset] Supabase link generation failed:", linkErr.message);
          sendError = linkErr.message;
        } else {
          sent = true;
        }
      }
    } catch (e) {
      console.warn("[PasswordReset] Supabase recovery error:", e);
      sendError = e instanceof Error ? e.message : String(e);
    }

    // 2. Fallback: generate a recovery link and send via custom email transport
    //    (Resend HTTP API or SMTP). This provides branded emails when the
    //    Supabase built-in service is unavailable or unconfigured.
    if (!sent) {
      try {
        const { getSafeAdmin } = await import("@/lib/safe-admin.server");
        const admin = await getSafeAdmin();
        let resetUrl = redirectTo;
        if (admin) {
          const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
            type: "recovery",
            email: data.email,
            options: { redirectTo },
          });
          if (!linkErr && linkData?.properties?.action_link) {
            resetUrl = linkData.properties.action_link;
          }
        }
        const { sendMail } = await import("./mail.server");
        const { passwordResetEmail } = await import("./mail-templates.server");
        const { subject, html } = passwordResetEmail({ email: data.email, resetUrl });
        const res = await sendMail({ to: data.email, subject, html });
        sent = res.success;
        if (!res.success) sendError = res.error;
      } catch (e) {
        console.error("[PasswordReset] custom transport failed:", e);
        sendError = e instanceof Error ? e.message : String(e);
      }
    }

    // Always return success to avoid disclosing whether the email exists.
    if (!sent) {
      console.error("[PasswordReset] all delivery methods failed:", sendError);
    }
    return { success: true };
  });

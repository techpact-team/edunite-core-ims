import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { toAppSetupLink } from "./invite-link";

const resetRequestSchema = z.object({
  email: z.string().email(),
  redirectTo: z.string().optional(),
});

/**
 * Public password-reset request, called from the sign-in page.
 *
 * Generates a real recovery link via the Supabase Admin API and sends a
 * branded email through the configured transport (Resend HTTP API in
 * production, Hostinger SMTP in local dev). The recovery link redirects to
 * /auth where the verified session lets the user set a new password.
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
        if (linkErr) {
          console.warn("[PasswordReset] recovery link generation failed:", linkErr.message);
          sendError = linkErr.message;
        } else if (linkData?.properties?.action_link) {
          resetUrl = toAppSetupLink(linkData.properties.action_link, redirectTo);
        }
      }

      // Send the branded recovery email through the configured transport.
      const { sendMail } = await import("./mail.server");
      const { passwordResetEmail } = await import("./mail-templates.server");
      const { subject, html } = passwordResetEmail({ email: data.email, resetUrl });
      const res = await sendMail({ to: data.email, subject, html });
      sent = res.success;
      if (!res.success) sendError = res.error;
    } catch (e) {
      console.error("[PasswordReset] delivery failed:", e);
      sendError = e instanceof Error ? e.message : String(e);
    }

    if (!sent) {
      console.error("[PasswordReset] delivery failed:", sendError);
    }
    // Always return success to avoid disclosing whether the email exists.
    return { success: true };
  });

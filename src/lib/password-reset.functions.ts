import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const resetRequestSchema = z.object({
  email: z.string().email(),
  redirectTo: z.string().optional(),
});

/**
 * Public password-reset request, called from the sign-in page.
 *
 * Uses the same branded passwordResetEmail template and Resend transport as
 * the admin-triggered reset (src/lib/account-emails.functions.ts) so there is
 * one shared password-reset email service. To prevent email enumeration we
 * always return a generic success-shaped response — the actual send result is
 * only surfaced in server logs, never to the caller.
 */
export const requestPasswordResetFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => resetRequestSchema.parse(data))
  .handler(async ({ data }) => {
    const appBaseUrl =
      (typeof process !== "undefined" && process.env["APP_BASE_URL"]) ||
      (typeof process !== "undefined" && process.env["PUBLIC_SITE_URL"]) ||
      "https://emis.edunite2serve.org";
    let resetUrl = data.redirectTo || `${appBaseUrl.replace(/\/$/, "")}/auth`;

    // Generate a real recovery link through the Supabase Admin API so the
    // email contains a token that completes the session on click. The token is
    // never logged.
    try {
      const { getSafeAdmin } = await import("@/lib/safe-admin.server");
      const supabaseAdmin = await getSafeAdmin();
      if (supabaseAdmin) {
        const { data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
          type: "recovery",
          email: data.email,
          options: { redirectTo: resetUrl },
        });
        if (!linkErr && linkData?.properties?.action_link) {
          resetUrl = linkData.properties.action_link;
        } else if (linkErr) {
          console.warn("[PasswordReset] link generation failed:", linkErr.message);
        }
      }
    } catch (e) {
      console.warn("[PasswordReset] link generation error:", e);
    }

    try {
      const { sendMail } = await import("./mail.server");
      const { passwordResetEmail } = await import("./mail-templates.server");
      const { subject, html } = passwordResetEmail({ email: data.email, resetUrl });
      await sendMail({ to: data.email, subject, html });
    } catch (e) {
      console.error("[PasswordReset] send failed:", e);
    }

    // Always return success to avoid disclosing whether the email exists.
    return { success: true };
  });

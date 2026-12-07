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
      const normalizedEmail = data.email.trim().toLowerCase();

      if (admin) {
        let { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
          type: "recovery",
          email: normalizedEmail,
          options: { redirectTo },
        });

        // If recovery link fails because user is not yet in auth.users, check if they exist in emis_staff
        if (linkErr && linkErr.message.toLowerCase().includes("not found")) {
          const { data: staff } = await (admin as any)
            .from("emis_staff")
            .select("staff_id, full_name, position, email")
            .ilike("email", normalizedEmail)
            .maybeSingle();

          if (staff) {
            // Provision their auth user so they can set up their password
            const targetEmail = staff.email || normalizedEmail;
            const { data: created, error: createErr } = await (admin as any).auth.admin.createUser({
              email: targetEmail,
              email_confirm: true,
              user_metadata: {
                full_name: staff.full_name,
                staff_id: staff.staff_id,
                position: staff.position,
              },
            });
            if (!createErr && created?.user) {
              await (admin as any).from("emis_staff_auth_bindings").upsert(
                {
                  auth_user_id: created.user.id,
                  staff_id: staff.staff_id,
                  is_active: true,
                  bound_at: new Date().toISOString(),
                },
                { onConflict: "staff_id" },
              );
            }
            const retry = await admin.auth.admin.generateLink({
              type: "recovery",
              email: targetEmail,
              options: { redirectTo },
            });
            linkData = retry.data;
            linkErr = retry.error;
          }
        }

        if (linkErr) {
          console.warn("[PasswordReset] recovery link generation failed:", linkErr.message);
          sendError = linkErr.message;
        } else if (linkData?.properties?.action_link) {
          resetUrl = toAppSetupLink(linkData.properties.action_link, redirectTo, normalizedEmail);
        }
      }

      // Only dispatch the email when we actually generated a secure token
      if (resetUrl && resetUrl.includes("token=")) {
        const { sendMail } = await import("./mail.server");
        const { passwordResetEmail } = await import("./mail-templates.server");
        const { subject, html } = passwordResetEmail({ email: normalizedEmail, resetUrl });
        const res = await sendMail({ to: normalizedEmail, subject, html });
        sent = res.success;
        if (!res.success) sendError = res.error;
      } else {
        console.warn(
          "[PasswordReset] No recovery token generated for:",
          normalizedEmail,
          sendError,
        );
      }
    } catch (e) {
      console.error("[PasswordReset] delivery failed:", e);
      sendError = e instanceof Error ? e.message : String(e);
    }

    if (!sent && sendError) {
      console.error("[PasswordReset] delivery warning:", sendError);
    }
    // Always return success to avoid disclosing whether the email exists.
    return { success: true };
  });

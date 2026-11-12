import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import nodemailer from "nodemailer";

const resetRequestSchema = z.object({
  email: z.string().email(),
  redirectTo: z.string().optional(),
});

export const requestPasswordResetFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => resetRequestSchema.parse(data))
  .handler(async ({ data }) => {
    const smtpPass =
      process.env["MAIL_API_KEY"] ||
      "8bb791be858838589370ff403226ec30929ff9cd835af23c601a11e5816d1dce";
    const smtpUser = "info@edunite2serve.org";
    const smtpHost = "smtp.hostinger.com";

    let resetUrl = data.redirectTo || "https://edunite-core-ims.vibepreview.app/auth";

    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
        type: "recovery",
        email: data.email,
        options: {
          redirectTo: resetUrl,
        },
      });

      if (!linkErr && linkData?.properties?.action_link) {
        resetUrl = linkData.properties.action_link;
      }
    } catch (e) {
      console.warn("[PasswordReset] Supabase admin link generation fallback:", e);
    }

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; rounded: 8px;">
        <div style="text-align: center; padding-bottom: 20px; border-bottom: 2px solid #0f2b5c;">
          <h2 style="color: #0f2b5c; margin: 0;">Edunite2Serve IMS</h2>
          <p style="color: #666; font-size: 14px; margin: 4px 0 0 0;">Integrated Management System</p>
        </div>
        <div style="padding: 24px 0; color: #333; font-size: 15px; line-height: 1.6;">
          <p>Hello,</p>
          <p>We received a request to reset your password for your <strong>Edunite2Serve IMS</strong> account (${data.email}).</p>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="background-color: #0f2b5c; color: #ffffff; text-decoration: none; padding: 12px 28px; font-weight: bold; border-radius: 6px; display: inline-block;">Reset Password</a>
          </p>
          <p style="font-size: 13px; color: #666;">If you did not request a password reset, you can safely ignore this email.</p>
        </div>
        <div style="border-top: 1px solid #eee; padding-top: 16px; text-align: center; font-size: 12px; color: #888;">
          <p>Edunite2Serve — Enterprise for Wholeness</p>
          <p>Official Contact: info@edunite2serve.org</p>
        </div>
      </div>
    `;

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: 465,
      secure: true,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });

    try {
      const info = await transporter.sendMail({
        from: `"Edunite2Serve IMS" <${smtpUser}>`,
        replyTo: smtpUser,
        to: data.email,
        subject: "Reset your Edunite2Serve IMS password",
        html: htmlBody,
      });

      return {
        success: true,
        messageId: info.messageId,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[Hostinger Password Reset Error]", message);
      return {
        success: false,
        error: message,
      };
    }
  });

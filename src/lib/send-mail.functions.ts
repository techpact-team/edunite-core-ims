import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import nodemailer from "nodemailer";

const sendEmailSchema = z.object({
  to: z.string().email(),
  subject: z.string().min(1),
  html: z.string().min(1),
  text: z.string().optional(),
  category: z.string().optional(),
  relatedRef: z.string().optional(),
});

export const sendMailFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => sendEmailSchema.parse(data))
  .handler(async ({ data }) => {
    const smtpPass = process.env["MAIL_API_KEY"];
    const smtpUser = "info@edunite2serve.org";
    const smtpHost = "smtp.hostinger.com";

    if (!smtpPass) {
      console.error("[Hostinger SMTP] MAIL_API_KEY secret is not set");
      return { success: false, error: "Email service is not configured." };
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: 465,
      secure: true,
      auth: { user: smtpUser, pass: smtpPass },
    });

    try {
      const info = await transporter.sendMail({
        from: `"Edunite2Serve IMS" <${smtpUser}>`,
        replyTo: smtpUser,
        to: data.to,
        subject: data.subject,
        html: data.html,
        text: data.text || data.html.replace(/<[^>]*>/g, ""),
      });

      return { success: true, messageId: info.messageId, response: info.response };
    } catch (error: unknown) {
      const errMessage = error instanceof Error ? error.message : String(error);
      console.error("[Hostinger SMTP Error]", errMessage);
      return { success: false, error: errMessage };
    }
  });

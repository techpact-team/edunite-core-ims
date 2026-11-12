import nodemailer from "nodemailer";

/**
 * Shared Hostinger SMTP mail helper. Server-only.
 * Reads the mailbox password from the MAIL_API_KEY secret at call time.
 */
export type SendMailResult = {
  success: boolean;
  messageId?: string;
  error?: string;
};

export async function sendMail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<SendMailResult> {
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
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: opts.text || opts.html.replace(/<[^>]*>/g, ""),
    });
    return { success: true, messageId: info.messageId };
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : String(error);
    console.error("[Hostinger SMTP Error]", errMessage);
    return { success: false, error: errMessage };
  }
}

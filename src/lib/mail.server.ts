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
  text?: string | undefined;
}): Promise<SendMailResult> {
  const smtpPass = process.env["MAIL_API_KEY"];
  const smtpUser = "info@edunite2serve.org";
  const smtpHost = "smtp.hostinger.com";

  if (!smtpPass) {
    console.error("[Hostinger SMTP] MAIL_API_KEY secret is not set");
    return {
      success: false,
      error:
        "The MAIL_API_KEY secret is not configured in the application environment. Please configure MAIL_API_KEY with the Hostinger mailbox password for info@edunite2serve.org.",
    };
  }

  // Try port 465 (SSL direct), fallback to port 587 (TLS STARTTLS)
  const portsToTry: Array<{ port: number; secure: boolean }> = [
    { port: 465, secure: true },
    { port: 587, secure: false },
  ];

  let lastError = "";

  for (const { port, secure } of portsToTry) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure,
        auth: { user: smtpUser, pass: smtpPass },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });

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
      lastError = errMessage;
      console.warn(`[Hostinger SMTP Port ${port} Error]`, errMessage);
      // If error is 535 authentication failed, retrying on another port won't fix password issues
      if (errMessage.includes("535") || errMessage.includes("Authentication failed")) {
        return {
          success: false,
          error: `Hostinger SMTP authentication failed (535). The mailbox password stored in MAIL_API_KEY does not match info@edunite2serve.org. Please update MAIL_API_KEY in secrets with the correct Hostinger mailbox password.`,
        };
      }
    }
  }

  return { success: false, error: lastError || "Failed to send email." };
}

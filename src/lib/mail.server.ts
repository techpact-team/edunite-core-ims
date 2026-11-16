import nodemailer from "nodemailer";

export type SendMailResult = {
  success: boolean;
  messageId?: string;
  error?: string;
};

/**
 * Creates a configured Nodemailer transport for Hostinger SMTP.
 * Reads credentials from MAIL_API_KEY (password) at call time.
 */
function createTransport() {
  const password = process.env["MAIL_API_KEY"];
  if (!password) {
    throw new Error(
      "Missing MAIL_API_KEY secret. Please provide the mailbox password for info@edunite2serve.org in Settings or via secrets.",
    );
  }

  // Attempt SSL (Port 465) first, fallback to TLS (Port 587)
  return nodemailer.createTransport({
    host: "smtp.hostinger.com",
    port: 465,
    secure: true, // SSL
    auth: {
      user: "info@edunite2serve.org",
      pass: password,
    },
    tls: {
      rejectUnauthorized: true,
      minVersion: "TLSv1.2",
    },
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

function createFallbackTransport() {
  const password = process.env["MAIL_API_KEY"];
  return nodemailer.createTransport({
    host: "smtp.hostinger.com",
    port: 587,
    secure: false, // STARTTLS
    auth: {
      user: "info@edunite2serve.org",
      pass: password,
    },
    tls: {
      rejectUnauthorized: true,
      minVersion: "TLSv1.2",
    },
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

export async function sendMail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string | undefined;
}): Promise<SendMailResult> {
  const from = '"Edunite2Serve IMS" <info@edunite2serve.org>';

  try {
    const transporter = createTransport();
    const info = await transporter.sendMail({
      from,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: opts.text || opts.html.replace(/<[^>]+>/g, " ").trim(),
    });

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (primaryErr: unknown) {
    console.warn(
      "[Hostinger SMTP] Port 465 SSL attempt failed, trying Port 587 TLS...",
      primaryErr,
    );

    try {
      const fallbackTransporter = createFallbackTransport();
      const info = await fallbackTransporter.sendMail({
        from,
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
        text: opts.text || opts.html.replace(/<[^>]+>/g, " ").trim(),
      });

      return {
        success: true,
        messageId: info.messageId,
      };
    } catch (fallbackErr: unknown) {
      const err = fallbackErr instanceof Error ? fallbackErr : new Error(String(fallbackErr));
      console.error("[Hostinger SMTP] Email sending failed:", err);

      let cleanError = err.message;
      if (cleanError.includes("535") || cleanError.includes("Authentication failed")) {
        cleanError =
          "Hostinger SMTP authentication failed (535). Please verify that the password stored in the MAIL_API_KEY secret matches info@edunite2serve.org exactly.";
      } else if (cleanError.includes("ETIMEDOUT") || cleanError.includes("ECONNREFUSED")) {
        cleanError =
          "Could not establish a connection to smtp.hostinger.com. Please check network connectivity.";
      }

      return {
        success: false,
        error: cleanError,
      };
    }
  }
}

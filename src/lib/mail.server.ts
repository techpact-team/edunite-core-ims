/**
 * Hostinger SMTP Email Transport — server-only.
 *
 * Configured according to Edunite2Serve's official Hostinger Mail account:
 *   SMTP outgoing server: smtp.hostinger.com
 *   Port: 465 (SSL) / 587 (TLS/STARTTLS)
 *   Username: info@edunite2serve.org
 *   From address: info@edunite2serve.org
 *   Password secret: MAIL_API_KEY (or HOSTINGER_SMTP_PASSWORD / RESEND_API_KEY if configured)
 *
 * Uses nodemailer with automatic fallback between port 465 (secure SSL) and
 * port 587 (TLS STARTTLS) to ensure reliable delivery.
 */
import nodemailer from "nodemailer";

export type SendMailResult = {
  success: boolean;
  messageId?: string | undefined;
  error?: string | undefined;
};

const HOSTINGER_USER = "emis@edunite2serve.org";
const HOSTINGER_HOST = "smtp.hostinger.com";

function getPassword(): string | undefined {
  return (
    process.env["MAIL_API_KEY"] ||
    process.env["HOSTINGER_SMTP_PASSWORD"] ||
    process.env["SMTP_PASSWORD"] ||
    process.env["RESEND_API_KEY"]
  );
}

function getFromAddress(): string {
  const explicit = process.env["EMAIL_FROM"];
  if (explicit && explicit.trim()) return explicit.trim();
  return `"Edunite2Serve IMS" <${HOSTINGER_USER}>`;
}

function getReplyTo(): string | undefined {
  const rt = process.env["EMAIL_REPLY_TO"];
  return rt && rt.trim() ? rt.trim() : HOSTINGER_USER;
}

/**
 * Creates a nodemailer transporter for Hostinger SMTP.
 * Defaults to port 465 (direct SSL), or port 587 (TLS).
 */
function createTransporter(port: 465 | 587, password: string) {
  return nodemailer.createTransport({
    host: HOSTINGER_HOST,
    port,
    secure: port === 465, // true for 465, false for 587
    auth: {
      user: HOSTINGER_USER,
      pass: password,
    },
    tls: {
      rejectUnauthorized: true,
      minVersion: "TLSv1.2",
    },
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
}

/**
 * Send an email through Hostinger SMTP.
 * Tries port 465 SSL first; if network/TLS handshake fails, attempts port 587 TLS.
 */
export async function sendMail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string | undefined;
}): Promise<SendMailResult> {
  const password = getPassword();
  if (!password) {
    return {
      success: false,
      error:
        "Email delivery is not configured. Set the Hostinger mailbox password in the MAIL_API_KEY secret.",
    };
  }

  const mailOptions = {
    from: getFromAddress(),
    to: opts.to,
    replyTo: getReplyTo(),
    subject: opts.subject,
    html: opts.html,
    text: opts.text || opts.html.replace(/<[^>]+>/g, " ").trim(),
  };

  // 1. Try port 465 SSL
  try {
    const transporter = createTransporter(465, password);
    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (err465: unknown) {
    const msg465 = err465 instanceof Error ? err465.message : String(err465);
    console.warn("[Hostinger SMTP 465] failed, attempting port 587:", msg465);

    // If authentication error, don't retry port 587 with same bad credentials
    if (msg465.includes("535") || msg465.toLowerCase().includes("authentication failed")) {
      return {
        success: false,
        error:
          "Hostinger SMTP authentication failed (535). Please verify that the password stored in the MAIL_API_KEY secret matches the configured sending mailbox in Hostinger Webmail.",
      };
    }

    // 2. Fallback to port 587 STARTTLS
    try {
      const transporter587 = createTransporter(587, password);
      const info587 = await transporter587.sendMail(mailOptions);
      return { success: true, messageId: info587.messageId };
    } catch (err587: unknown) {
      const msg587 = err587 instanceof Error ? err587.message : String(err587);
      console.error("[Hostinger SMTP 587] failed:", msg587);
      return {
        success: false,
        error: `Hostinger SMTP delivery failed: ${msg587}`,
      };
    }
  }
}

/**
 * Email Transport — server-only.
 *
 * Supports two production transports:
 *
 *   1. Resend HTTP API  — production path on Cloudflare Workers edge runtime.
 *      Activated when RESEND_API_KEY is set. Uses fetch(); no TCP required.
 *
 *   2. Hostinger SMTP   — direct SMTP delivery with TLS/SSL.
 *      Activated when MAIL_API_KEY / HOSTINGER_PASSWORD / SMTP_PASSWORD is set.
 *      Also serves as an automatic fallback if Resend encounters domain or quota limits.
 *
 * From address: invitations@notify.edunite2serve.org (for Resend) or emis@edunite2serve.org (for Hostinger)
 * Reply-to:     info@edunite2serve.org / emis@edunite2serve.org
 */
import nodemailer from "nodemailer";

export type SendMailResult = {
  success: boolean;
  messageId?: string | undefined;
  error?: string | undefined;
};

const DEFAULT_FROM = "emis@edunite2serve.org";
const HOSTINGER_HOST = process.env["SMTP_HOST"] || "smtp.hostinger.com";
const HOSTINGER_USER =
  process.env["SMTP_USER"] || process.env["HOSTINGER_USER"] || "emis@edunite2serve.org";

function getFromAddress(): string {
  const explicit = process.env["EMAIL_FROM"];
  if (explicit && explicit.trim()) return explicit.trim();
  if (process.env["RESEND_API_KEY"]) {
    const resendFrom = process.env["RESEND_FROM"] || "invitations@notify.edunite2serve.org";
    return `"Edunite2Serve EMIS" <${resendFrom}>`;
  }
  return `"Edunite2Serve EMIS" <${HOSTINGER_USER}>`;
}

function getReplyTo(): string | undefined {
  const rt = process.env["EMAIL_REPLY_TO"];
  return rt && rt.trim() ? rt.trim() : DEFAULT_FROM;
}

/* ------------------------------------------------------------------ */
/* 1. Resend HTTP API (production edge-safe)                           */
/* ------------------------------------------------------------------ */

async function sendViaResend(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string | undefined;
}): Promise<SendMailResult> {
  const apiKey = process.env["RESEND_API_KEY"];
  if (!apiKey) {
    return {
      success: false,
      error: "Email delivery is not configured. Add RESEND_API_KEY to Cloud Secrets.",
    };
  }

  const from = getFromAddress();
  const body: Record<string, unknown> = {
    from,
    to: opts.to,
    reply_to: getReplyTo(),
    subject: opts.subject,
    html: opts.html,
  };
  if (opts.text) body["text"] = opts.text;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const text = await res.text();
    let parsed: any = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      /* non-JSON response */
    }

    if (res.ok) {
      const messageId = parsed?.id || parsed?.messageId || undefined;
      return { success: true, messageId };
    }

    const message =
      parsed?.message ||
      parsed?.error ||
      text ||
      `Resend API rejected the request (HTTP ${res.status}).`;
    return { success: false, error: message };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        success: false,
        error: "The email service took too long to respond. Please try again.",
      };
    }
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: `We couldn't reach the email service: ${msg}` };
  } finally {
    clearTimeout(timeout);
  }
}

/* ------------------------------------------------------------------ */
/* 2. Hostinger SMTP (direct delivery & dev fallback)                 */
/* ------------------------------------------------------------------ */

function createSmtpTransporter(port: number, password: string) {
  return nodemailer.createTransport({
    host: HOSTINGER_HOST,
    port,
    secure: port === 465,
    auth: { user: HOSTINGER_USER, pass: password },
    tls: { rejectUnauthorized: true },
  });
}

async function sendViaSmtp(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string | undefined;
}): Promise<SendMailResult> {
  const password =
    process.env["MAIL_API_KEY"] ||
    process.env["HOSTINGER_PASSWORD"] ||
    process.env["SMTP_PASSWORD"];

  if (!password) {
    return {
      success: false,
      error:
        "Hostinger SMTP password is not configured. Set MAIL_API_KEY or HOSTINGER_PASSWORD in Cloud Secrets.",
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

  try {
    const transporter = createSmtpTransporter(465, password);
    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (err465: unknown) {
    const msg465 = err465 instanceof Error ? err465.message : String(err465);
    if (msg465.includes("535") || msg465.toLowerCase().includes("authentication failed")) {
      return {
        success: false,
        error: "Hostinger SMTP authentication failed. Please verify the mailbox password.",
      };
    }
    try {
      const transporter587 = createSmtpTransporter(587, password);
      const info587 = await transporter587.sendMail(mailOptions);
      return { success: true, messageId: info587.messageId };
    } catch (err587: unknown) {
      const msg587 = err587 instanceof Error ? err587.message : String(err587);
      return { success: false, error: `Hostinger SMTP delivery failed: ${msg587}` };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Public sendMail Entry Point (Resend + Hostinger Dual Transport)    */
/* ------------------------------------------------------------------ */

export async function sendMail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string | undefined;
}): Promise<SendMailResult> {
  const hasResend = Boolean(process.env["RESEND_API_KEY"]);
  const hasSmtp = Boolean(
    process.env["MAIL_API_KEY"] ||
      process.env["HOSTINGER_PASSWORD"] ||
      process.env["SMTP_PASSWORD"],
  );

  if (hasResend) {
    const resendResult = await sendViaResend(opts);
    if (resendResult.success) {
      return resendResult;
    }
    // If Resend failed (e.g. domain not verified or quota) and Hostinger SMTP is configured, fall back
    if (hasSmtp) {
      console.warn(
        `[sendMail] Resend attempt failed (${resendResult.error}); attempting Hostinger SMTP fallback.`,
      );
      return sendViaSmtp(opts);
    }
    return resendResult;
  }

  if (hasSmtp) {
    return sendViaSmtp(opts);
  }

  return {
    success: false,
    error:
      "Email delivery is not configured. Add RESEND_API_KEY or Hostinger SMTP credentials (MAIL_API_KEY / HOSTINGER_PASSWORD) to environment secrets.",
  };
}

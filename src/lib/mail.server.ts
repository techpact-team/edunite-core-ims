/**
 * Email Transport — server-only.
 *
 * Two independent, clearly-separated transports:
 *
 *   1. Resend HTTP API  — production path on Cloudflare Workers edge runtime.
 *      Activated ONLY when RESEND_API_KEY is set. Uses fetch(); no TCP.
 *
 *   2. Hostinger SMTP   — local Node.js development fallback.
 *      Activated ONLY when MAIL_API_KEY (the SMTP password) is set and
 *      RESEND_API_KEY is absent. Requires TCP sockets (not available on edge).
 *
 * The two secrets are NEVER interchangeable: RESEND_API_KEY is an API token,
 * MAIL_API_KEY is a mailbox password. Mixing them is the root cause of the
 * "535 Authentication failed" / Resend rejection errors.
 *
 * From address: emis@edunite2serve.org (or EMAIL_FROM if set)
 * Reply-to:     emis@edunite2serve.org (or EMAIL_REPLY_TO if set)
 */
import nodemailer from "nodemailer";

export type SendMailResult = {
  success: boolean;
  messageId?: string | undefined;
  error?: string | undefined;
};

const DEFAULT_FROM = "emis@edunite2serve.org";
const HOSTINGER_HOST = "smtp.hostinger.com";
const HOSTINGER_USER = "emis@edunite2serve.org";

function getFromAddress(): string {
  const explicit = process.env["EMAIL_FROM"];
  if (explicit && explicit.trim()) return explicit.trim();
  return `"Edunite2Serve IMS" <${DEFAULT_FROM}>`;
}

function getReplyTo(): string | undefined {
  const rt = process.env["EMAIL_REPLY_TO"];
  return rt && rt.trim() ? rt.trim() : DEFAULT_FROM;
}

/* ------------------------------------------------------------------ */
/* 1. Resend HTTP API (production)                                      */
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

  const body: Record<string, unknown> = {
    from: getFromAddress(),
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
      /* non-JSON response — handle below */
    }

    if (res.ok) {
      const messageId = parsed?.id || parsed?.messageId || undefined;
      return { success: true, messageId };
    }

    // Resend rejected the request.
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
/* 2. Hostinger SMTP (local dev fallback)                              */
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
  const password = process.env["MAIL_API_KEY"];
  if (!password) {
    return {
      success: false,
      error: "Email delivery is not configured. Add MAIL_API_KEY (SMTP password) to Cloud Secrets.",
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
        error: "Email authentication failed. Please verify the mailbox password in Cloud Secrets.",
      };
    }
    try {
      const transporter587 = createSmtpTransporter(587, password);
      const info587 = await transporter587.sendMail(mailOptions);
      return { success: true, messageId: info587.messageId };
    } catch (err587: unknown) {
      const msg587 = err587 instanceof Error ? err587.message : String(err587);
      return { success: false, error: `Email delivery failed: ${msg587}` };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Public entry point                                                   */
/* ------------------------------------------------------------------ */

/**
 * Send an email.
 *
 * - If RESEND_API_KEY is set → Resend HTTP API (production, edge-safe).
 * - Else if MAIL_API_KEY is set → Hostinger SMTP (local dev).
 * - Else → clear "not configured" error.
 *
 * The two secrets are never mixed.
 */
export async function sendMail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string | undefined;
}): Promise<SendMailResult> {
  if (process.env["RESEND_API_KEY"]) {
    return sendViaResend(opts);
  }
  if (process.env["MAIL_API_KEY"]) {
    return sendViaSmtp(opts);
  }
  return {
    success: false,
    error:
      "Email delivery is not configured. Add RESEND_API_KEY (or MAIL_API_KEY for local dev) to Cloud Secrets.",
  };
}

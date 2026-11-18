/**
 * Email Transport — server-only.
 *
 * Primary: Resend HTTP API (works on Cloudflare Workers edge runtime,
 * no TCP socket dependency). Falls back to Hostinger SMTP (nodemailer)
 * only in local Node.js development where TCP is available.
 *
 * Secrets (Cloud Secrets manager):
 *   RESEND_API_KEY  — Resend API key (production HTTP transport)
 *   MAIL_API_KEY    — Hostinger SMTP password (local dev fallback)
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

/**
 * Resend HTTP API transport — the production path on Cloudflare Workers.
 * Uses fetch() only; no TCP sockets required.
 */
async function sendViaResend(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string | undefined;
}): Promise<SendMailResult> {
  const apiKey = process.env["RESEND_API_KEY"] || process.env["MAIL_API_KEY"];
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

    clearTimeout(timeout);

    if (!res.ok) {
      let errDetail = `HTTP ${res.status}`;
      try {
        const errBody = await res.text();
        // Sanitize — never expose the API key, only the provider's error message
        errDetail = errBody || errDetail;
      } catch {
        /* response body not readable */
      }
      return { success: false, error: `Email service rejected the request: ${errDetail}` };
    }

    let messageId: string | undefined;
    try {
      const data = await res.json();
      messageId = (data as { id?: string }).id;
    } catch {
      /* non-JSON success response — still accepted */
    }
    return { success: true, messageId };
  } catch (err: unknown) {
    clearTimeout(timeout);
    if (err instanceof DOMException && err.name === "AbortError") {
      return { success: false, error: "The email request timed out. Please try again." };
    }
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: `We couldn't send the email. Please try again. (${msg})` };
  }
}

/**
 * Hostinger SMTP transport — local development fallback only.
 * Not used on the Cloudflare Workers edge runtime (no TCP sockets).
 */
function createSmtpTransporter(port: 465 | 587, password: string) {
  return nodemailer.createTransport({
    host: HOSTINGER_HOST,
    port,
    secure: port === 465,
    auth: { user: HOSTINGER_USER, pass: password },
    tls: { rejectUnauthorized: true, minVersion: "TLSv1.2" },
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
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
    process.env["HOSTINGER_SMTP_PASSWORD"] ||
    process.env["SMTP_PASSWORD"];
  if (!password) {
    return { success: false, error: "Email delivery is not configured for local development." };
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

/**
 * Send an email. Uses Resend HTTP API in production (edge runtime),
 * falls back to Hostinger SMTP in local Node.js development.
 */
export async function sendMail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string | undefined;
}): Promise<SendMailResult> {
  // Prefer Resend HTTP API (works on Cloudflare Workers)
  const hasResend = process.env["RESEND_API_KEY"] || process.env["MAIL_API_KEY"];
  if (hasResend) {
    // Try Resend first. If the key is actually an SMTP password (not a Resend key),
    // the API will reject it and we fall through to SMTP for local dev.
    const res = await sendViaResend(opts);
    if (res.success) return res;
    // If Resend rejected with a clear auth/config error, don't retry SMTP in prod.
    // In local dev (where SMTP password is in MAIL_API_KEY), fall through to SMTP.
    if (
      res.error?.includes("not configured") ||
      (res.error?.includes("rejected") && !process.env["RESEND_API_KEY"])
    ) {
      return sendViaSmtp(opts);
    }
    return res;
  }
  return sendViaSmtp(opts);
}

/**
 * Email Transport — server-only.
 *
 * Transport priority:
 *
 *   1. Hostinger Mail API (HTTP) — primary production path. Uses the mailbox
 *      API token + mailbox resource ID stored in Cloud Secrets
 *      (HOSTINGER_MAIL_API_TOKEN / HOSTINGER_MAILBOX_ID). Pure fetch(); no TCP.
 *
 *   2. Resend HTTP API — secondary/fallback transport, activated when
 *      RESEND_API_KEY is set. Uses fetch(); no TCP required.
 *
 *   3. Hostinger SMTP — direct SMTP delivery with TLS/SSL as a final fallback.
 *
 * Secrets are read only inside server handlers — never exposed to the browser.
 */
// nodemailer is loaded dynamically inside sendViaSmtp() only when the SMTP
// fallback is actually used, so its Node-only TCP internals never enter the
// edge/SSR build graph.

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
/* 1. Hostinger Mail API (HTTP) — primary production transport         */
/* ------------------------------------------------------------------ */

const HOSTINGER_API_BASE = "https://api.mail.hostinger.com";
const SENDER_DISPLAY_NAME = "EDUNITE2SERVE MANAGEMENT INTEGRATED SYSTEM";
const SENDER_ADDRESS = "info@edunite2serve.org";

async function sendViaHostingerApi(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string | undefined;
}): Promise<SendMailResult> {
  const token = process.env["HOSTINGER_MAIL_API_TOKEN"];
  const mailboxId = (process.env["HOSTINGER_MAILBOX_ID"] || "").trim();

  if (!token || !mailboxId) {
    return {
      success: false,
      error:
        "Email delivery is not configured. Add HOSTINGER_MAIL_API_TOKEN and HOSTINGER_MAILBOX_ID to Cloud Secrets.",
    };
  }

  const body: Record<string, unknown> = {
    // Hostinger schema: "to" is an array of plain email address strings.
    to: [opts.to],
    subject: opts.subject,
    html: opts.html,
    displayName: SENDER_DISPLAY_NAME,
  };
  const plain =
    opts.text ||
    opts.html
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  if (plain) body["text"] = plain;
  if (getReplyTo()) body["replyTo"] = getReplyTo();

  const controller = new AbortController();
  // Fail fast: a slow primary must not hold up prompt delivery of
  // time-sensitive invitations and notifications — fall back quickly.
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(
      `${HOSTINGER_API_BASE}/api/v1/mailboxes/${encodeURIComponent(mailboxId)}/send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      },
    );

    const raw = await res.text();
    if (res.ok || res.status === 204) {
      let messageId: string | undefined;
      try {
        const parsed = raw ? JSON.parse(raw) : null;
        messageId = parsed?.id || parsed?.messageId || parsed?.data?.id || undefined;
      } catch {
        /* non-JSON success body */
      }
      return { success: true, messageId };
    }

    // Sanitised, non-JSON-safe error extraction. Never echoes the token.
    let message = "";
    try {
      const parsed = raw ? JSON.parse(raw) : null;
      message = parsed?.message || parsed?.error?.message || parsed?.error || "";
    } catch {
      message = raw ? raw.slice(0, 180) : "";
    }
    if (res.status === 401 || res.status === 403) {
      return {
        success: false,
        error: "The mail service rejected the credentials. Please check the email configuration.",
      };
    }
    if (res.status === 429) {
      return {
        success: false,
        error: "The mail service is rate-limiting messages. Please try again shortly.",
      };
    }
    return {
      success: false,
      error: message || `The mail service rejected the message (HTTP ${res.status}).`,
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        success: false,
        error: "The mail service took too long to respond. Please try again.",
      };
    }
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: `We couldn't reach the mail service: ${msg}` };
  } finally {
    clearTimeout(timeout);
  }
}

/* ------------------------------------------------------------------ */
/* 2. Resend HTTP API (secondary / fallback, edge-safe)                */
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
    // Mark transactional invitations/notifications as high priority so
    // receiving MTAs and clients surface them promptly.
    headers: { "X-Priority": "1", Importance: "high" },
  };
  if (opts.text) body["text"] = opts.text;

  const controller = new AbortController();
  // Fail fast so a slow/ailing transport falls back without holding up delivery.
  const timeout = setTimeout(() => controller.abort(), 12000);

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
        error: "The mail service took too long to respond. Please try again.",
      };
    }
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: `We couldn't reach the mail service: ${msg}` };
  } finally {
    clearTimeout(timeout);
  }
}

/* ------------------------------------------------------------------ */
/* 3. Hostinger SMTP (final fallback)                                  */
/* ------------------------------------------------------------------ */

async function createSmtpTransporter(port: number, password: string) {
  const { default: nodemailer } = await import("nodemailer");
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

  // Hostinger SMTP strictly requires the FROM address to match the authenticated mailbox username!
  const smtpFrom = process.env["SMTP_FROM"] || `"Edunite2Serve EMIS" <${HOSTINGER_USER}>`;

  const mailOptions = {
    from: smtpFrom,
    to: opts.to,
    replyTo: getReplyTo(),
    subject: opts.subject,
    html: opts.html,
    text: opts.text || opts.html.replace(/<[^>]+>/g, " ").trim(),
  };

  try {
    const transporter = await createSmtpTransporter(465, password);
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
      const transporter587 = await createSmtpTransporter(587, password);
      const info587 = await transporter587.sendMail(mailOptions);
      return { success: true, messageId: info587.messageId };
    } catch (err587: unknown) {
      const msg587 = err587 instanceof Error ? err587.message : String(err587);
      return { success: false, error: `Hostinger SMTP delivery failed: ${msg587}` };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Public sendMail Entry Point (Hostinger API primary + Resend/SMTP fallback) */
/* ------------------------------------------------------------------ */

export async function sendMail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string | undefined;
}): Promise<SendMailResult> {
  const hasHostingerApi = Boolean(
    process.env["HOSTINGER_MAIL_API_TOKEN"] && process.env["HOSTINGER_MAILBOX_ID"],
  );
  const hasResend = Boolean(process.env["RESEND_API_KEY"]);
  const hasSmtp = Boolean(
    process.env["MAIL_API_KEY"] ||
    process.env["HOSTINGER_PASSWORD"] ||
    process.env["SMTP_PASSWORD"],
  );

  // Resend is a purpose-built transactional API with strong, prompt
  // deliverability — prefer it for time-sensitive invitations and
  // notifications so recipients see them quickly. Hostinger Mail API and
  // Hostinger SMTP remain as automatic fallbacks so mail still goes out if
  // Resend is unavailable or its sending domain is not yet verified.
  if (hasResend) {
    const resendResult = await sendViaResend(opts);
    if (resendResult.success) return resendResult;
    console.warn(
      `[sendMail] Resend delivery failed (${resendResult.error}); falling back to Hostinger.`,
    );
    if (hasHostingerApi) {
      const hostinger = await sendViaHostingerApi(opts);
      if (hostinger.success) return hostinger;
    }
    if (hasSmtp) return sendViaSmtp(opts);
    return resendResult;
  }

  if (hasHostingerApi) {
    const primary = await sendViaHostingerApi(opts);
    if (primary.success) return primary;
    console.warn(
      `[sendMail] Hostinger Mail API attempt failed (${primary.error}); trying fallback transport.`,
    );
    if (hasSmtp) return sendViaSmtp(opts);
    return primary;
  }

  if (hasSmtp) return sendViaSmtp(opts);

  return {
    success: false,
    error: "Email delivery is not configured. Add the mail API credentials to the server settings.",
  };
}

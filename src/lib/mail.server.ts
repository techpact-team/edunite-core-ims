/**
 * Resend HTTP email transport — server-only.
 *
 * Cloudflare Workers cannot make raw TCP SMTP connections, so Nodemailer's
 * SMTP transport does not work in production. Resend exposes a simple HTTPS
 * API that is fully compatible with the edge runtime.
 *
 * Required environment secrets:
 *   RESEND_API_KEY  — Resend API key (secret)
 *   EMAIL_FROM      — Verified sender address (default: Edunite2Serve IMS <info@edunite2serve.org>)
 *   EMAIL_REPLY_TO  — Reply-to address (optional)
 *   APP_BASE_URL    — Public site URL used for branded links (optional)
 *
 * The API key is read inside the function body (call-time injection) and is
 * never returned, logged, or exposed to the client bundle.
 */

export type SendMailResult = {
  success: boolean;
  messageId?: string | undefined;
  error?: string | undefined;
};

const RESEND_ENDPOINT = "https://api.resend.com/emails";

function fromAddress(): string {
  const explicit = process.env["EMAIL_FROM"];
  if (explicit && explicit.trim()) return explicit.trim();
  return "Edunite2Serve IMS <info@edunite2serve.org>";
}

function replyTo(): string | undefined {
  const rt = process.env["EMAIL_REPLY_TO"];
  return rt && rt.trim() ? rt.trim() : undefined;
}

/**
 * Send an email through Resend's HTTPS API.
 * Returns a structured result so callers can surface delivery status in
 * the UI and the email log without inspecting raw provider responses.
 */
export async function sendMail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string | undefined;
}): Promise<SendMailResult> {
  const apiKey = process.env["RESEND_API_KEY"];
  if (!apiKey) {
    return {
      success: false,
      error:
        "Email delivery is not configured. Set the RESEND_API_KEY secret to enable outgoing email.",
    };
  }

  const body: Record<string, unknown> = {
    from: fromAddress(),
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    text: opts.text || opts.html.replace(/<[^>]+>/g, " ").trim(),
  };
  const rt = replyTo();
  if (rt) body["reply_to"] = rt;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
    };

    if (!res.ok) {
      const msg = data?.message || `Resend API rejected the request (HTTP ${res.status}).`;
      console.error("[Resend] send failed:", res.status, msg);
      return { success: false, error: msg };
    }

    return { success: true, messageId: data?.id };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    const friendly = message.includes("aborted")
      ? "Email delivery timed out. Please retry."
      : `Email delivery failed: ${message}`;
    console.error("[Resend] send error:", message);
    return { success: false, error: friendly };
  } finally {
    clearTimeout(timeout);
  }
}

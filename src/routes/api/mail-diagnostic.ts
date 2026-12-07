import { createFileRoute } from "@tanstack/react-router";

/**
 * TEMPORARY diagnostic endpoint — fires a real test email through both the
 * Hostinger Mail API and Resend transports and returns the raw provider
 * responses so we can see exactly where delivery breaks. Remove after use.
 */

const HOSTINGER_API_BASE = "https://api.mail.hostinger.com";
const SENDER_DISPLAY_NAME = "EDUNITE2SERVE MANAGEMENT INTEGRATED SYSTEM";
const SENDER_ADDRESS = "info@edunite2serve.org";

async function sendViaHostingerApi(to: string) {
  const token = process.env["HOSTINGER_MAIL_API_TOKEN"];
  const mailboxId = (process.env["HOSTINGER_MAILBOX_ID"] || "").trim();
  if (!token || !mailboxId) {
    return { configured: false, token: !!token, mailboxId: !!mailboxId };
  }
  const body = {
    to: [to],
    subject: "EMIS Mail Diagnostic — Hostinger API",
    html: "<p>This is a diagnostic test from the Edunite2Serve EMIS mail transport (Hostinger Mail API path).</p>",
    displayName: SENDER_DISPLAY_NAME,
    text: "Diagnostic test from Edunite2Serve EMIS (Hostinger Mail API path).",
  };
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
      },
    );
    const raw = await res.text();
    let parsed: any = null;
    try {
      parsed = raw ? JSON.parse(raw) : null;
    } catch {
      /* non-JSON */
    }
    return {
      configured: true,
      status: res.status,
      ok: res.ok,
      raw: raw.slice(0, 800),
      parsed,
    };
  } catch (err: any) {
    return { configured: true, error: err?.message ?? String(err) };
  }
}

async function sendViaResend(to: string) {
  const apiKey = process.env["RESEND_API_KEY"];
  if (!apiKey) {
    return { configured: false };
  }
  const from = "invitations@notify.edunite2serve.org";
  const body = {
    from: `"Edunite2Serve EMIS" <${from}>`,
    to,
    subject: "EMIS Mail Diagnostic — Resend",
    html: "<p>This is a diagnostic test from the Edunite2Serve EMIS mail transport (Resend path).</p>",
  };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const raw = await res.text();
    let parsed: any = null;
    try {
      parsed = raw ? JSON.parse(raw) : null;
    } catch {
      /* non-JSON */
    }
    return {
      configured: true,
      from,
      status: res.status,
      ok: res.ok,
      raw: raw.slice(0, 800),
      parsed,
    };
  } catch (err: any) {
    return { configured: true, error: err?.message ?? String(err) };
  }
}

async function generateInviteLink(email: string) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (!supabaseAdmin) return { configured: false };
    const appBaseUrl =
      process.env["APP_BASE_URL"] ||
      process.env["PUBLIC_SITE_URL"] ||
      "https://emis.edunite2serve.org";
    const redirectUrl = `${appBaseUrl.replace(/\/$/, "")}/auth`;
    const { data: linkData, error: linkErr } = await (supabaseAdmin as any).auth.admin.generateLink(
      {
        type: "invite",
        email,
        options: { redirectTo: redirectUrl },
      },
    );
    return {
      configured: true,
      redirectUrl,
      actionLink: linkData?.properties?.action_link ?? null,
      error: linkErr?.message ?? null,
    };
  } catch (err: any) {
    return { configured: true, error: err?.message ?? String(err) };
  }
}

export const Route = createFileRoute("/api/mail-diagnostic")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const to = url.searchParams.get("to") || "luspermhango@gmail.com";
        const [hostinger, resend, inviteLink] = await Promise.all([
          sendViaHostingerApi(to),
          sendViaResend(to),
          generateInviteLink(to),
        ]);
        return new Response(
          JSON.stringify(
            {
              to,
              timestamp: new Date().toISOString(),
              hostinger: {
                senderAddress: SENDER_ADDRESS,
                senderDisplayName: SENDER_DISPLAY_NAME,
                ...hostinger,
              },
              resend,
              inviteLink,
            },
            null,
            2,
          ),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          },
        );
      },
    },
  },
});

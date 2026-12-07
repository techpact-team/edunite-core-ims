import { createFileRoute } from "@tanstack/react-router";

/**
 * TEMPORARY diagnostic endpoint — fires a real test email through the
 * Hostinger Mail API and several Resend sender-domain variants, then returns
 * the raw provider responses so we can see exactly where delivery breaks.
 * Remove after use.
 */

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
      `https://api.mail.hostinger.com/api/v1/mailboxes/${encodeURIComponent(mailboxId)}/send`,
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
    return { configured: true, status: res.status, ok: res.ok, raw: raw.slice(0, 400), parsed };
  } catch (err: any) {
    return { configured: true, error: err?.message ?? String(err) };
  }
}

async function sendViaResendVariant(to: string, from: string) {
  const apiKey = process.env["RESEND_API_KEY"];
  if (!apiKey) return { configured: false, from };
  const body = {
    from: `"Edunite2Serve EMIS" <${from}>`,
    to,
    subject: `EMIS Mail Diagnostic — Resend (${from})`,
    html: `<p>Diagnostic test from Edunite2Serve EMIS (Resend path, from ${from}).</p>`,
  };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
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
      raw: raw.slice(0, 400),
      parsed,
    };
  } catch (err: any) {
    return { configured: true, from, error: err?.message ?? String(err) };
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
    // Try "invite" first; for an existing user it errors, so also try "recovery".
    const invite = await (supabaseAdmin as any).auth.admin.generateLink({
      type: "invite",
      email,
      options: { redirectTo: redirectUrl },
    });
    const recovery = await (supabaseAdmin as any).auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo: redirectUrl },
    });
    return {
      configured: true,
      redirectUrl,
      invite: {
        actionLink: invite?.data?.properties?.action_link ?? null,
        error: invite?.error?.message ?? null,
      },
      recovery: {
        actionLink: recovery?.data?.properties?.action_link ?? null,
        error: recovery?.error?.message ?? null,
      },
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
        const [hostinger, resendNotify, resendApex, resendInfo, inviteLink] = await Promise.all([
          sendViaHostingerApi(to),
          sendViaResendVariant(to, "invitations@notify.edunite2serve.org"),
          sendViaResendVariant(to, "invitations@edunite2serve.org"),
          sendViaResendVariant(to, "info@edunite2serve.org"),
          generateInviteLink(to),
        ]);
        return new Response(
          JSON.stringify(
            {
              to,
              timestamp: new Date().toISOString(),
              hostinger: { senderAddress: SENDER_ADDRESS, ...hostinger },
              resendVariants: { notify: resendNotify, apex: resendApex, info: resendInfo },
              inviteLink,
            },
            null,
            2,
          ),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      },
    },
  },
});

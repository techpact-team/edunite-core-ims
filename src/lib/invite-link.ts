/**
 * Transform a Supabase admin-generated action_link (which points at the
 * Supabase `/auth/v1/verify` endpoint) into a link to OUR `/auth` page that
 * carries the OTP token + type as query parameters.
 *
 * Why this matters: Supabase invite/recovery links are single-use. The
 * verify endpoint consumes the token on the first HTTP hit. Email clients
 * (Gmail, Outlook, anti-phishing scanners) pre-fetch link URLs when a
 * message arrives — that pre-fetch hits the verify endpoint and burns the
 * token before the user ever clicks. The user then sees "expired".
 *
 * By routing the email link to our own page (which does NOT call any
 * Supabase endpoint on load — it only consumes the token via verifyOtp on
 * the user's explicit "Set password" click), pre-fetch loads inert HTML
 * and the single-use token survives until the user actually acts.
 *
 * The token is never logged. It travels in the email link exactly as
 * Supabase's own link would carry it — same exposure, but consumed on a
 * real user gesture instead of on a bot pre-fetch.
 */
export function toAppSetupLink(
  actionLink: string,
  fallbackUrl: string,
  email?: string,
): string {
  try {
    const url = new URL(actionLink);
    const token = url.searchParams.get("token");
    const type = url.searchParams.get("type");
    if (!token || !type) return fallbackUrl;
    const app = new URL(fallbackUrl);
    app.searchParams.set("token", token);
    app.searchParams.set("type", type);
    if (email) app.searchParams.set("email", email.trim().toLowerCase());
    return app.toString();
  } catch {
    return fallbackUrl;
  }
}

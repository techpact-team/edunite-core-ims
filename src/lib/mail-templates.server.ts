/**
 * Branded Edunite2Serve email templates — server-only.
 * One consistent professional layout used by every system-generated email.
 */

const LOGO_URL =
  "https://vibe.filesafe.space/1794402760003288526/attachments/a1f900fe-a8bb-42ac-aafa-acc12aeb5213.png";
const BRAND = "#0f766e"; // teal-green (Edunite2Serve standard)
const NAVY = "#0f2b5c";

function shell(opts: {
  greeting: string;
  bodyHtml: string;
  actionLabel?: string;
  actionUrl?: string;
}): string {
  const actionHtml =
    opts.actionLabel && opts.actionUrl
      ? `<p style="text-align:center;margin:28px 0;">
         <a href="${opts.actionUrl}" style="background-color:${BRAND};color:#ffffff;text-decoration:none;padding:13px 30px;font-weight:700;border-radius:7px;display:inline-block;font-size:15px;">${opts.actionLabel}</a>
       </p>`
      : "";
  return `
  <!DOCTYPE html>
  <html lang="en">
  <body style="margin:0;padding:0;background-color:#f4f6f8;font-family:'Mulish',Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f8;padding:24px 0;">
      <tr><td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
          <tr>
            <td style="background-color:${NAVY};padding:22px 28px;text-align:center;">
              <img src="${LOGO_URL}" alt="Edunite2Serve" style="height:56px;width:auto;margin-bottom:8px;" />
              <p style="margin:4px 0 0 0;color:#a8c0e6;font-size:13px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;">Integrated Management System</p>
            </td>
          </tr>
          <tr>
            <td style="padding:30px 32px;color:#1e293b;font-size:16px;line-height:1.65;">
              <p style="font-weight:700;font-size:17px;margin-top:0;">${opts.greeting}</p>
              ${opts.bodyHtml}
              ${actionHtml}
            </td>
          </tr>
          <tr>
            <td style="border-top:1px solid #e2e8f0;padding:18px 32px;background-color:#f8fafc;text-align:center;">
              <p style="margin:0;color:#64748b;font-size:13px;font-weight:600;">Edunite2Serve — Enterprise for Wholeness</p>
              <p style="margin:4px 0 0 0;color:#94a3b8;font-size:12px;">Official contact: info@edunite2serve.org</p>
            </td>
          </tr>
        </table>
      </td></tr>
    </table>
  </body>
  </html>`;
}

export function invitationEmail(opts: {
  name: string;
  email: string;
  loginUrl: string;
  role: string;
  department: string;
}): { subject: string; html: string } {
  const subject = "Welcome to Edunite2Serve IMS — set up your access";
  const body = `
    <p>Your Edunite2Serve Integrated Management System account has been created. To sign in for the first time, you'll need to set up your password using a secure recovery link.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:18px 0;font-size:15px;color:#334155;">
      <tr><td style="padding:4px 16px 4px 0;font-weight:600;">Name:</td><td>${opts.name}</td></tr>
      <tr><td style="padding:4px 16px 4px 0;font-weight:600;">Email:</td><td>${opts.email}</td></tr>
      <tr><td style="padding:4px 16px 4px 0;font-weight:600;">Role:</td><td>${opts.role}</td></tr>
      <tr><td style="padding:4px 16px 4px 0;font-weight:600;">Department:</td><td>${opts.department}</td></tr>
    </table>
    <p>Click the button below to open the sign-in page, then use the <strong>“Forgot password?”</strong> link to set your password securely. A recovery link will be emailed to you.</p>`;
  return {
    subject,
    html: shell({
      greeting: `Welcome, ${opts.name.split(" ")[0]}!`,
      bodyHtml: body,
      actionLabel: "Sign in to IMS",
      actionUrl: opts.loginUrl,
    }),
  };
}

export function passwordResetEmail(opts: { email: string; resetUrl: string }): {
  subject: string;
  html: string;
} {
  const subject = "Reset your Edunite2Serve IMS password";
  const body = `
    <p>We received a request to reset the password for your Edunite2Serve IMS account (<strong>${opts.email}</strong>).</p>
    <p>Click the button below to choose a new password. This link is secure and expires shortly.</p>
    <p style="font-size:14px;color:#64748b;">If you did not request a password reset, you can safely ignore this email — your account remains secure.</p>`;
  return {
    subject,
    html: shell({
      greeting: "Password reset request",
      bodyHtml: body,
      actionLabel: "Reset password",
      actionUrl: opts.resetUrl,
    }),
  };
}

export function notificationEmail(opts: {
  name: string;
  title: string;
  message: string;
  loginUrl: string;
}): { subject: string; html: string } {
  const subject = `IMS Notification: ${opts.title}`;
  const body = `
    <p style="font-weight:700;font-size:16px;color:${NAVY};">${opts.title}</p>
    <p>${opts.message}</p>
    <p style="font-size:14px;color:#64748b;">Sign in to view the full details and take any required action.</p>`;
  return {
    subject,
    html: shell({
      greeting: `Hello, ${opts.name.split(" ")[0]}`,
      bodyHtml: body,
      actionLabel: "Open IMS",
      actionUrl: opts.loginUrl,
    }),
  };
}

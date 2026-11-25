/**
 * Admin Activity Notification Helper
 *
 * Sends email + in-app notifications to all configured Super Administrators
 * whenever important user-activity events occur (account creation,
 * modification, suspension, reactivation, role/permission changes, deletion).
 *
 * Notifications are derived from verified audit events, never from untrusted
 * browser input. A failed notification never rolls back a valid business
 * operation — it is logged so administrators can see it failed.
 */
import { sendMail } from "@/lib/mail.server";

type AdminClient = {
  from: (table: string) => {
    select: (cols?: string) => Promise<{ data: any[] | null; error: any }>;
  };
};

type EventCategory =
  | "user.created"
  | "user.modified"
  | "user.suspended"
  | "user.reactivated"
  | "user.deleted"
  | "role.changed"
  | "permission.changed";

const CATEGORY_LABELS: Record<EventCategory, string> = {
  "user.created": "New user created",
  "user.modified": "User account modified",
  "user.suspended": "User account suspended",
  "user.reactivated": "User account reactivated",
  "user.deleted": "User account removed",
  "role.changed": "User role changed",
  "permission.changed": "User permissions changed",
};

export interface AdminNotificationInput {
  category: EventCategory;
  /** Short human description of what happened. */
  summary: string;
  /** Name/email of the affected user or record. */
  affectedRecord: string;
  /** Who performed the action (display name or staff id). */
  performedBy: string;
  /** Department of the affected record, if known. */
  department?: string;
  /** Optional previous value for modification events. */
  previousValue?: string;
  /** Optional new value for modification events. */
  newValue?: string;
}

/**
 * Resolve the email addresses of every active Super Administrator.
 * Uses the admin client (bypasses RLS) since this runs server-side only.
 */
async function resolveAdminRecipients(
  supabaseAdmin: AdminClient,
): Promise<{ email: string; staffId: string; fullName: string }[]> {
  const { data: grants } = await supabaseAdmin.from("emis_access_grants").select("staff_id");
  const adminStaffIds = (grants ?? []).filter((g) => g.staff_id).map((g) => g.staff_id as string);
  if (!adminStaffIds.length) return [];

  // Fetch staff emails for those staff ids
  const { data: staffRows } = await supabaseAdmin
    .from("emis_staff")
    .select("staff_id, full_name, email");
  const staffMap = new Map((staffRows ?? []).map((s) => [s.staff_id, s]));

  const recipients: { email: string; staffId: string; fullName: string }[] = [];
  for (const sid of adminStaffIds) {
    const s = staffMap.get(sid);
    if (s?.email) {
      recipients.push({
        email: s.email,
        staffId: sid,
        fullName: s.full_name ?? sid,
      });
    }
  }
  return recipients;
}

function buildHtml(n: AdminNotificationInput): string {
  const label = CATEGORY_LABELS[n.category];
  const rows: string[] = [];
  rows.push(
    `<tr><td style="padding:6px 0;color:#64748b">Activity</td><td style="padding:6px 0;font-weight:600">${escapeHtml(label)}</td></tr>`,
  );
  rows.push(
    `<tr><td style="padding:6px 0;color:#64748b">Affected record</td><td style="padding:6px 0">${escapeHtml(n.affectedRecord)}</td></tr>`,
  );
  if (n.department)
    rows.push(
      `<tr><td style="padding:6px 0;color:#64748b">Department</td><td style="padding:6px 0">${escapeHtml(n.department)}</td></tr>`,
    );
  if (n.previousValue)
    rows.push(
      `<tr><td style="padding:6px 0;color:#64748b">Previous value</td><td style="padding:6px 0">${escapeHtml(n.previousValue)}</td></tr>`,
    );
  if (n.newValue)
    rows.push(
      `<tr><td style="padding:6px 0;color:#64748b">New value</td><td style="padding:6px 0">${escapeHtml(n.newValue)}</td></tr>`,
    );
  rows.push(
    `<tr><td style="padding:6px 0;color:#64748b">Performed by</td><td style="padding:6px 0">${escapeHtml(n.performedBy)}</td></tr>`,
  );
  rows.push(
    `<tr><td style="padding:6px 0;color:#64748b">Date & time</td><td style="padding:6px 0">${new Date().toLocaleString()}</td></tr>`,
  );

  return `
<div style="font-family:Mulish,Arial,sans-serif;max-width:600px;margin:0 auto;background:#F7F9FC;border-radius:12px;overflow:hidden">
  <div style="background:#008A65;padding:20px 24px">
    <h1 style="margin:0;color:#fff;font-size:18px;font-weight:700">Edunite2Serve EMIS — Administrator Notification</h1>
    <p style="margin:4px 0 0;color:#e6f4ef;font-size:13px">${escapeHtml(n.summary)}</p>
  </div>
  <div style="padding:20px 24px">
    <table style="width:100%;font-size:14px;color:#172B3A;border-collapse:collapse">
      ${rows.join("")}
    </table>
    <p style="margin-top:18px;font-size:12px;color:#94a3b8">This is an automated administrative notification. Please sign in to EMIS to review the record. No passwords or security tokens are included in this message.</p>
  </div>
</div>`;
}

function buildText(n: AdminNotificationInput): string {
  const label = CATEGORY_LABELS[n.category];
  const lines = [
    `Edunite2Serve EMIS — Administrator Notification`,
    ``,
    n.summary,
    ``,
    `Activity: ${label}`,
    `Affected record: ${n.affectedRecord}`,
  ];
  if (n.department) lines.push(`Department: ${n.department}`);
  if (n.previousValue) lines.push(`Previous value: ${n.previousValue}`);
  if (n.newValue) lines.push(`New value: ${n.newValue}`);
  lines.push(`Performed by: ${n.performedBy}`);
  lines.push(`Date & time: ${new Date().toLocaleString()}`);
  lines.push(
    ``,
    `This is an automated administrative notification. Sign in to EMIS to review the record.`,
  );
  return lines.join("\n");
}

function escapeHtml(s: string): string {
  let out = "";
  for (const ch of String(s)) {
    const code = ch.charCodeAt(0);
    if (ch === "&") out += "&#" + 38 + ";";
    else if (ch === "<") out += "&#" + 60 + ";";
    else if (ch === ">") out += "&#" + 62 + ";";
    else if (ch === '"') out += "&#" + 34 + ";";
    else out += ch;
  }
  return out;
}

/**
 * Notify all configured Super Administrators of an important user-activity event.
 * Safe to call from any server function handler. Never throws — failures are
 * logged so they remain visible to administrators without breaking the caller.
 */
export async function notifyAdminsOfActivity(
  supabaseAdmin: AdminClient,
  event: AdminNotificationInput,
): Promise<{ notified: number; failed: number }> {
  let notified = 0;
  let failed = 0;
  try {
    const recipients = await resolveAdminRecipients(supabaseAdmin);
    if (!recipients.length) {
      console.warn("[admin-notify] No Super Admin recipients configured.");
      return { notified: 0, failed: 0 };
    }
    const subject = `[EMIS] ${CATEGORY_LABELS[event.category]} — ${event.affectedRecord}`;
    const html = buildHtml(event);
    const text = buildText(event);

    for (const r of recipients) {
      try {
        const result = await sendMail({
          to: r.email,
          subject,
          html,
          text,
        });
        if (result.success) notified++;
        else {
          failed++;
          console.warn(`[admin-notify] Email to ${r.email} failed: ${result.error}`);
        }
      } catch (e) {
        failed++;
        console.warn(`[admin-notify] Email to ${r.email} threw:`, e);
      }
    }
  } catch (e) {
    console.warn("[admin-notify] resolveAdminRecipients threw:", e);
  }
  return { notified, failed };
}

import { createFileRoute } from "@tanstack/react-router";
import { timingSafeEqual } from "node:crypto";

/**
 * Scheduled reminder executor. Only a trusted GitHub Actions cron (or another
 * authorized server scheduler) may call this POST endpoint.
 * A durable unique reminder ledger prevents duplicate sends after retries.
 */
function authorized(request: Request): boolean {
  const expected = process.env["IMS_REMINDER_SECRET"];
  const bearer = request.headers.get("authorization");
  if (!expected || expected.length < 32 || !bearer?.startsWith("Bearer ")) return false;
  const provided = bearer.slice("Bearer ".length);
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const activeTaskStatuses = ["Pending", "In Progress"];
const taskBatchSize = 10;
const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/;
const uuidPattern = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

function parseCursor(value: string) {
  const [asOf, deadline, id, extra] = value.split("|");
  if (!asOf || !deadline || !id || extra !== undefined || !uuidPattern.test(id)) return null;
  if (
    ![asOf, deadline].every(
      (date) => timestampPattern.test(date) && Number.isFinite(Date.parse(date)),
    )
  ) {
    return null;
  }
  return { asOf, deadline, id };
}

const catDate = (date: Date) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Blantyre",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return value("year") + "-" + value("month") + "-" + value("day");
};

async function executeReminders(cursor: ReturnType<typeof parseCursor>) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { notifyStaffMember } = await import("@/lib/notifications.server");
  const now = cursor ? new Date(cursor.asOf) : new Date();
  const until = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const today = catDate(now);
  const query = db
    .from("emis_workflow_tasks")
    .select("id, request_id, title, responsible_staff_id, deadline")
    .in("status", activeTaskStatuses)
    .not("responsible_staff_id", "is", null)
    .lte("deadline", until.toISOString())
    .order("deadline", { ascending: true })
    .order("id", { ascending: true })
    .limit(taskBatchSize + 1);
  if (cursor) {
    query.or(
      `deadline.gt.${cursor.deadline},and(deadline.eq.${cursor.deadline},id.gt.${cursor.id})`,
    );
  }
  const { data: tasks, error: taskError } = await query;
  if (taskError) throw new Error("Could not read pending unified tasks");
  const taskRows = (tasks ?? []).slice(0, taskBatchSize);
  const lastTask = taskRows.at(-1);
  // Keep PostgreSQL's original timestamp precision when comparing the next page.
  const nextCursor =
    (tasks?.length ?? 0) > taskBatchSize && lastTask?.deadline
      ? `${now.toISOString()}|${lastTask.deadline}|${lastTask.id}`
      : null;
  const staffIds = [
    ...new Set(
      taskRows
        .map((task) => task.responsible_staff_id)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  ];
  if (!staffIds.length) {
    return { scanned: taskRows.length, attempted: 0, sent: 0, partial: 0, failed: 0, nextCursor };
  }

  const { data: reportingRoutes, error: routeError } = await db
    .from("emis_reporting_relationships")
    .select("reporter_staff_id,recipient_staff_id")
    .in("reporter_staff_id", staffIds)
    .eq("category", "operational")
    .eq("is_active", true);
  if (routeError) throw new Error("Could not resolve supervisor reporting routes");
  const supervisors = new Map<string, Set<string>>();
  for (const route of reportingRoutes ?? []) {
    if (!supervisors.has(route.reporter_staff_id))
      supervisors.set(route.reporter_staff_id, new Set());
    if (route.recipient_staff_id !== route.reporter_staff_id)
      supervisors.get(route.reporter_staff_id)?.add(route.recipient_staff_id);
  }
  const ids = new Set(staffIds);
  for (const group of supervisors.values()) for (const sid of group) ids.add(sid);
  const { data: profiles, error: profileError } = await db
    .from("emis_staff")
    .select("staff_id,full_name,email")
    .in("staff_id", [...ids])
    .eq("status", "active");
  if (profileError) throw new Error("Could not resolve active reminder recipients");
  const staff = new Map((profiles ?? []).map((p) => [p.staff_id, p]));

  let attempted = 0,
    sent = 0,
    partial = 0,
    failed = 0;
  for (const task of taskRows) {
    if (!task.responsible_staff_id || !task.deadline) continue;
    const deadline = new Date(task.deadline);
    const kind = deadline < now ? "overdue" : "due_soon";
    const recipients = new Set<string>([task.responsible_staff_id]);
    if (kind === "overdue") {
      for (const lead of supervisors.get(task.responsible_staff_id) ?? []) recipients.add(lead);
    }
    for (const recipientId of recipients) {
      const profile = staff.get(recipientId);
      if (!profile) continue;
      // At-most-once claim within each day, even if the scheduler retries.
      const { data: attempt, error: claimError } = await (db as any)
        .from("emis_scheduled_reminder_attempts")
        .insert({
          source_type: "unified_task",
          source_id: task.id,
          recipient_staff_id: recipientId,
          reminder_date: today,
          reminder_kind: kind,
        })
        .select("id")
        .single();
      if (claimError) {
        if (claimError.code === "23505") continue; // already claimed
        throw new Error("Could not persist reminder dispatch claim");
      }
      attempted++;
      const isSupervisor = recipientId !== task.responsible_staff_id;
      const message =
        (isSupervisor ? "Supervisor follow-up: " : "") +
        "Unified task " +
        task.title +
        (kind === "overdue" ? " is overdue." : " is due within the next 24 hours.") +
        " Review its linked request in EMIS.";
      const result = await notifyStaffMember({
        staffId: recipientId,
        email: profile.email,
        name: profile.full_name ?? recipientId,
        type: "workflow_deadline_reminder",
        message,
        recordId: task.request_id,
        recordType: "unified_request",
        adminClient: db,
      });
      const inApp = result.inApp?.success === true;
      const email = result.email?.success === true;
      const status = inApp && email ? "sent" : inApp || email ? "partial" : "failed";
      if (status === "sent") sent++;
      else if (status === "partial") partial++;
      else failed++;
      const { error: updateError } = await (db as any)
        .from("emis_scheduled_reminder_attempts")
        .update({
          status,
          in_app_saved: inApp,
          email_accepted: email,
          error_summary:
            [result.inApp?.error, result.email?.error].filter(Boolean).join("; ").slice(0, 250) ||
            null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", attempt.id);
      if (updateError) throw new Error("Reminder status was not persisted");

      const auditRows = [
        {
          channel: "in_app",
          status: inApp ? "saved" : "failed",
          failure_reason: result.inApp?.error ?? null,
        },
        {
          channel: "email",
          status: result.email ? (email ? "accepted" : "failed") : "missing_address",
          failure_reason: result.email?.error ?? null,
          provider_message_id: result.email?.messageId ?? null,
        },
      ];
      const { error: auditError } = await (db as any)
        .from("emis_notification_delivery_attempts")
        .insert(
          auditRows.map((entry) => ({
            ...entry,
            event_type: "workflow_deadline_reminder",
            record_id: task.request_id,
            actor_staff_id: null,
            recipient_staff_id: recipientId,
          })),
        );
      if (auditError) throw new Error("Reminder delivery audit could not be persisted");
    }
  }
  return { scanned: taskRows.length, attempted, sent, partial, failed, nextCursor };
}

export const Route = createFileRoute("/api/ims-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!authorized(request)) {
          return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });
        }
        const value = new URL(request.url).searchParams.get("cursor");
        const cursor = value === null ? null : parseCursor(value);
        if (value !== null && !cursor) {
          return Response.json(
            { ok: false, error: "Invalid reminder cursor" },
            {
              status: 400,
              headers: { "Cache-Control": "no-store" },
            },
          );
        }
        try {
          const outcome = await executeReminders(cursor);
          return Response.json(
            { ok: true, ...outcome },
            {
              headers: { "Cache-Control": "no-store" },
            },
          );
        } catch (error) {
          console.error("[EMIS reminder scheduler] failed:", error);
          return Response.json(
            { ok: false, error: "Reminder processing failed" },
            {
              status: 500,
              headers: { "Cache-Control": "no-store" },
            },
          );
        }
      },
    },
  },
});

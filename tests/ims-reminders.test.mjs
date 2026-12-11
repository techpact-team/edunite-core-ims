import assert from "node:assert/strict";
import { test } from "bun:test";

test("reminder batches advance past already claimed tasks that share a deadline", async () => {
  const deadline = "2026-01-01T12:00:00.123456+00:00";
  const staffId = "STF-001";
  const tasks = Array.from({ length: 11 }, (_, index) => ({
    id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    request_id: "00000000-0000-4000-8000-000000000099",
    title: `Task ${index + 1}`,
    responsible_staff_id: staffId,
    deadline,
  }));
  const taskQueries = [];
  const claimed = new Set(tasks.slice(0, 10).map((task) => task.id));
  const notifications = [];

  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      switch (url.pathname.split("/").at(-1)) {
        case "emis_workflow_tasks":
          taskQueries.push(url.searchParams);
          return Response.json(url.searchParams.has("or") ? tasks.slice(10) : tasks);
        case "emis_reporting_relationships":
          return Response.json([]);
        case "emis_staff":
          return Response.json([{ staff_id: staffId, full_name: "Test Staff" }]);
        case "emis_scheduled_reminder_attempts": {
          if (request.method === "PATCH") return new Response(null, { status: 204 });
          const claim = await request.json();
          if (claimed.has(claim.source_id)) {
            return Response.json({ code: "23505" }, { status: 409 });
          }
          claimed.add(claim.source_id);
          return Response.json({ id: claim.source_id }, { status: 201 });
        }
        case "emis_notification_delivery_attempts":
          return new Response(null, { status: 204 });
        case "emis_notifications":
          notifications.push(await request.json());
          return new Response(null, { status: 204 });
        default:
          return new Response(null, { status: 404 });
      }
    },
  });
  const localEnv = {
    SUPABASE_URL: server.url.origin,
    SUPABASE_SERVICE_ROLE_KEY: "fake-service-key",
    IMS_REMINDER_SECRET: "test-secret-for-reminder-pagination",
  };
  const previousEnv = Object.fromEntries(
    Object.keys(localEnv).map((key) => [key, process.env[key]]),
  );
  Object.assign(process.env, localEnv);
  try {
    const { Route } = await import("../src/routes/api/ims-reminders.ts");
    const post = Route.options.server.handlers.POST;
    function run(cursor, secret = localEnv.IMS_REMINDER_SECRET) {
      const url = new URL("/api/ims-reminders", server.url);
      if (cursor !== undefined) url.searchParams.set("cursor", cursor);
      return post({
        request: new Request(url, {
          method: "POST",
          headers: { Authorization: `Bearer ${secret}` },
        }),
      });
    }
    assert.equal((await run(undefined, "invalid")).status, 401);
    assert.equal((await run("invalid")).status, 400);
    assert.equal(taskQueries.length, 0);

    const firstBatch = await (await run()).json();
    assert.equal(firstBatch.scanned, 10);
    assert.equal(firstBatch.attempted, 0);
    assert.ok(firstBatch.nextCursor);
    assert.equal(notifications.length, 0);

    const secondBatch = await (await run(firstBatch.nextCursor)).json();
    assert.equal(taskQueries[0].get("order"), "deadline.asc,id.asc");
    assert.equal(taskQueries[1].get("deadline"), taskQueries[0].get("deadline"));
    assert.equal(
      taskQueries[1].get("or"),
      `(deadline.gt.${deadline},and(deadline.eq.${deadline},id.gt.${tasks[9].id}))`,
    );
    assert.equal(secondBatch.scanned, 1);
    assert.equal(secondBatch.partial, 1);
    assert.equal(secondBatch.nextCursor, null);
    assert.equal(notifications.length, 1);
    assert.match(notifications[0].message, /Task 11 is overdue/);

    const replay = await (await run(firstBatch.nextCursor)).json();
    assert.equal(replay.attempted, 0);
    assert.equal(notifications.length, 1);
  } finally {
    server.stop(true);
    for (const [key, value] of Object.entries(previousEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

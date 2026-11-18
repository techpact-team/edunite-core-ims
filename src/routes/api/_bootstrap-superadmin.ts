import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/_bootstrap-superadmin")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const provided = request.headers.get("x-bootstrap-token");
        const expected = process.env["SUPERADMIN_BOOTSTRAP_PASSWORD"];
        if (!expected || provided !== expected) {
          return new Response(JSON.stringify({ ok: false, error: "Not authorized." }), {
            status: 403,
            headers: { "content-type": "application/json" },
          });
        }
        const { bootstrapSuperAdmin } = await import("@/lib/bootstrap-superadmin.server");
        const result = await bootstrapSuperAdmin();
        return new Response(JSON.stringify(result), {
          status: result.ok ? 200 : 500,
          headers: { "content-type": "application/json" },
        });
      },
    },
  },
});

import { createFileRoute } from "@tanstack/react-router";

interface ServiceHealth {
  name: string;
  status: "operational" | "degraded";
  details: string;
}

export const Route = createFileRoute("/api/health-check")({
  server: {
    handlers: {
      GET: async () => {
        const services: ServiceHealth[] = [];
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          if (!supabaseAdmin) {
            return new Response(
              JSON.stringify({
                ok: false,
                services: [
                  {
                    name: "Cloud PostgreSQL Database",
                    status: "degraded",
                    details: "Not configured",
                  },
                  {
                    name: "Cloud Authentication & Sessions",
                    status: "degraded",
                    details: "Not configured",
                  },
                  {
                    name: "Hostinger SMTP Email Gateway",
                    status: "degraded",
                    details: "Not configured",
                  },
                  {
                    name: "Private Evidence File Storage",
                    status: "degraded",
                    details: "Not configured",
                  },
                ],
              }),
              { status: 200, headers: { "content-type": "application/json" } },
            );
          }

          const [dbRes, authRes, storageRes] = await Promise.all([
            supabaseAdmin.from("emis_staff").select("staff_id").limit(1),
            supabaseAdmin.auth.admin
              .listUsers({ page: 1, perPage: 1 })
              .catch((e) => ({ error: e })),
            supabaseAdmin.storage.getBucket("emis-evidence").catch((e) => ({ error: e })),
          ]);

          services.push({
            name: "Cloud PostgreSQL Database",
            status: dbRes?.error ? "degraded" : "operational",
            details: dbRes?.error ? dbRes.error.message : "Connected",
          });

          services.push({
            name: "Cloud Authentication & Sessions",
            status: authRes?.error ? "degraded" : "operational",
            details: authRes?.error ? "Auth check failed" : "Active",
          });

          const mailConfigured = Boolean(
            process.env["MAIL_API_KEY"] ||
            process.env["SMTP_HOST"] ||
            process.env["RESEND_API_KEY"],
          );
          services.push({
            name: "Hostinger SMTP Email Gateway",
            status: mailConfigured ? "operational" : "degraded",
            details: mailConfigured ? "Configured" : "Email transport key not set",
          });

          services.push({
            name: "Private Evidence File Storage",
            status: storageRes?.error ? "degraded" : "operational",
            details: storageRes?.error ? "Bucket unavailable" : "Bucket ready",
          });

          return new Response(
            JSON.stringify({
              ok: services.every((s) => s.status === "operational"),
              checkedAt: new Date().toISOString(),
              services,
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        } catch (err) {
          return new Response(
            JSON.stringify({
              ok: false,
              error: err instanceof Error ? err.message : "Health check error",
              services,
            }),
            { status: 500, headers: { "content-type": "application/json" } },
          );
        }
      },
    },
  },
});

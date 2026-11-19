import { createFileRoute } from "@tanstack/react-router";
import { InitialSuperAdminSetup } from "@/lib/components/superadmin/InitialSuperAdminSetup";

export const Route = createFileRoute("/setup")({
  head: () => ({
    meta: [
      { title: "EMIS — Super Admin Setup | Edunite2Serve" },
      {
        name: "description",
        content:
          "Official Super Admin Setup and privilege activation for Edunite2Serve EMIS.",
      },
      { property: "og:title", content: "EMIS — Super Admin Setup" },
      {
        property: "og:description",
        content:
          "Set up the administrator who will manage Edunite2Serve's staff accounts, departments, and system access.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <InitialSuperAdminSetup />,
});

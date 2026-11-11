import { createFileRoute } from "@tanstack/react-router";
import { IMSAppShell } from "@/lib/components/AppShell";

export const Route = createFileRoute("/_authenticated/app")({
  head: () => ({
    meta: [
      { title: "Edunite2Serve IMS | Integrated Management System" },
      {
        name: "description",
        content:
          "Enterprise Management Platform for Edunite2Serve — HR, Finance, Procurement, Grants, Assets, and Compliance.",
      },
      { property: "og:title", content: "Edunite2Serve IMS" },
      {
        property: "og:description",
        content: "Integrated Management System - Enterprise for Wholeness",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <IMSAppShell />,
});

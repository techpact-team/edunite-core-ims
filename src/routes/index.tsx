import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    // Hand off to the authenticated app shell; its client-side gate
    // redirects unauthenticated users to /auth.
    throw redirect({ to: "/app" });
  },
  component: () => null,
});

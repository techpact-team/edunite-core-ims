/**
 * Executive Assistant — Application 6: Messages.
 * Reuses the existing EMIS private messaging infrastructure. Messages are
 * visible only to the two participants (enforced by RLS) and are not formal
 * approvals or reports.
 */
import { MessageSquare } from "lucide-react";
import { PageHeader } from "../ui-primitives";
import { PrivateMessaging } from "../staff/PrivateMessaging";

export function EaMessages() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Messages"
        description="Private conversations with authorized staff and Leads."
        icon={MessageSquare}
      />
      <PrivateMessaging />
    </div>
  );
}

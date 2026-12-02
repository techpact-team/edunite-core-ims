/**
 * HR Messages — reuses the shared EMIS PrivateMessaging component so HR
 * communicates through the same internal messaging service (emis_messages).
 * Messages are visible only to conversation participants + authorized users.
 */
import { PrivateMessaging } from "../staff/PrivateMessaging";
import { HRHeader } from "./hrShared";

export function HRMessages() {
  return (
    <div className="space-y-4">
      <HRHeader
        title="Messages"
        description="Private conversations with staff and Leads. Not a formal approval."
      />
      <PrivateMessaging />
    </div>
  );
}

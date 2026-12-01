import type { UserAccount } from "./ims-types";

/**
 * Neutral guest placeholder used when no local IMS persona is linked to the
 * signed-in Cloud session (e.g. a brand-new staff account, or the roster is
 * empty). This prevents a leftover demo person's name from leaking onto
 * dashboards for real, unmatched users.
 *
 * It carries no permissions (role "employee", empty acknowledgements) and is
 * never persisted — it only stands in until AuthSync links a real persona.
 */
export const GUEST_USER: UserAccount = {
  id: "guest",
  employeeId: "",
  name: "",
  email: "",
  role: "employee",
  departmentId: "",
  jobTitle: "",
  employmentStatus: "Full-Time Active",
  contractStartDate: "",
  contractEndDate: "",
  leaveBalance: { annual: 0, sick: 0, compassionate: 0, maternityPaternity: 0 },
  acknowledgedPolicyIds: [],
};

/**
 * Resolve the active persona for the IMS shell. Falls back to the first
 * available user, then to the neutral guest placeholder — never to a demo
 * person.
 */
export function resolveCurrentUser(
  users: UserAccount[],
  currentUserId: string,
): UserAccount {
  return (
    users.find((u) => u.id === currentUserId) ??
    users[0] ??
    GUEST_USER
  );
}

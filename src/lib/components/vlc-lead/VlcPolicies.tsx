/**
 * VlcPolicies — VLC Lead access to permitted organizational policies.
 *
 * Reuses the shared EMIS policy repository (GovernanceAndReports with
 * view="policies"). No duplicate policy repository is created; official
 * policies remain read-only for VLC roles, and confidential policies stay
 * hidden without authorization.
 */
import { GovernanceAndReports } from "../GovernanceAndReports";

export function VlcPolicies() {
  return <GovernanceAndReports view="policies" />;
}

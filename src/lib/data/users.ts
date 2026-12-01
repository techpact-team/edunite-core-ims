import { UserAccount } from "../ims-types";

/**
 * Edunite2Serve personnel roster.
 *
 * No demo personas are seeded. The authenticated Cloud session is the
 * authoritative source of identity; the IMS persona roster is populated
 * only with real staff accounts created through the Superadmin User
 * Management panel. This prevents a demo person's name (e.g. a leftover
 * sample superadmin) from leaking onto dashboards for real signed-in
 * users who have not yet been linked to a local persona.
 */
export const INITIAL_USERS: UserAccount[] = [];

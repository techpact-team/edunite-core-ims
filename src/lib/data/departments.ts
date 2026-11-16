import { Department } from "../ims-types";

/**
 * Edunite2Serve starts with no pre-seeded departments.
 *
 * The Superadmin creates every department from scratch through the
 * Settings & Administration → Departments panel, assigns a department
 * head and activates it. Budget figures start at zero and are set by
 * Finance. Heads are left vacant until a person is assigned.
 */
export const INITIAL_DEPARTMENTS: Department[] = [];
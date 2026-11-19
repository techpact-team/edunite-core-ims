import { createServerFn } from "@tanstack/react-start";
import { bootstrapSuperAdmin } from "@/lib/bootstrap-superadmin.server";

export {
  checkInitialSetupStatusFn,
  activateInitialSuperAdminFn,
} from "@/lib/superadmin-setup.functions";

/**
 * Emergency Super Admin bootstrap server function.
 * Idempotent: safe to call multiple times. Creates the auth account
 * (using the SUPERADMIN_BOOTSTRAP_PASSWORD secret), binds it to staff D01,
 * assigns the super_admin role, and grants system access.
 */
export const runBootstrapSuperAdminFn = createServerFn({ method: "POST" }).handler(async () => {
  return await bootstrapSuperAdmin();
});

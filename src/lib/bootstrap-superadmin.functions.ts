import { createServerFn } from "@tanstack/react-start";
import { requireSuperAdminMiddleware } from "./server-guards";

export {
  checkInitialSetupStatusFn,
  activateInitialSuperAdminFn,
} from "@/lib/superadmin-setup.functions";

/**
 * Emergency Super Admin bootstrap server function (Super Admin authenticated).
 */
export const runBootstrapSuperAdminFn = createServerFn({ method: "POST" })
  .middleware([requireSuperAdminMiddleware])
  .handler(async () => {
    const { bootstrapSuperAdmin } = await import("@/lib/bootstrap-superadmin.server");
    return await bootstrapSuperAdmin();
  });

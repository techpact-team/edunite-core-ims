import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Regional Field Trainer — server-side context resolution.
 *
 * The trainer's own field records are read/written directly from the browser
 * client (RLS scopes every row to `auth.uid() = created_by`). This server
 * function resolves only the things the browser cannot safely determine
 * itself: the trainer's verified staff identity and the configured National
 * Coordinator (resolved from the real EMIS Staff Directory, never fabricated).
 */

export type FieldTrainerCoordinator = {
  staffId: string;
  name: string;
  email: string | null;
} | null;

export type FieldTrainerContext = {
  staffId: string | null;
  staffName: string | null;
  coordinator: FieldTrainerCoordinator;
};

export const getFieldTrainerContext = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const { getSafeAdmin } = await import("@/lib/safe-admin.server");
    const admin = await getSafeAdmin();
    if (!admin) {
      return { staffId: null, staffName: null, coordinator: null } satisfies FieldTrainerContext;
    }

    // 1. Resolve the trainer's own staff binding + display name.
    const { data: binding } = await admin
      .from("emis_staff_auth_bindings")
      .select("staff_id")
      .eq("auth_user_id", userId)
      .eq("is_active", true)
      .maybeSingle();
    const staffId = binding?.staff_id ?? null;
    let staffName: string | null = null;
    if (staffId) {
      const { data: staff } = await admin
        .from("emis_staff")
        .select("full_name")
        .eq("staff_id", staffId)
        .maybeSingle();
      staffName = staff?.full_name ?? null;
    }

    // 2. Resolve the National Coordinator from the actual Staff Directory.
    //    A coordinator is only "available" when an active staff record carries
    //    the national_coordinator dashboard_key AND has a live auth binding —
    //    i.e. a real person who can sign in and receive the report/message.
    let coordinator: FieldTrainerCoordinator = null;
    const { data: ncStaff } = await admin
      .from("emis_staff")
      .select("staff_id, full_name")
      .eq("dashboard_key", "national_coordinator")
      .eq("status", "active")
      .limit(1)
      .maybeSingle();
    if (ncStaff) {
      const { data: ncBinding } = await admin
        .from("emis_staff_auth_bindings")
        .select("auth_user_id")
        .eq("staff_id", ncStaff.staff_id)
        .eq("is_active", true)
        .maybeSingle();
      if (ncBinding?.auth_user_id) {
        let email: string | null = null;
        try {
          const { data: ncUser } = await admin.auth.admin.getUserById(ncBinding.auth_user_id);
          email = ncUser.user?.email ?? null;
        } catch {
          email = null;
        }
        coordinator = {
          staffId: ncStaff.staff_id,
          name: ncStaff.full_name ?? "National Coordinator",
          email,
        };
      }
    }

    return { staffId, staffName, coordinator } satisfies FieldTrainerContext;
  });

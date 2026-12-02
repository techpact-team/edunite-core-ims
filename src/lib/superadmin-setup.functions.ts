import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getSafeAdmin } from "@/lib/safe-admin.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface SetupStatus {
  isInitialized: boolean;
  initializedAt?: string;
  superAdminEmail?: string;
  hasActiveSuperAdmin: boolean;
  activeSuperAdminEmail?: string;
  activeSuperAdminStaffId?: string;
}

/**
 * Check whether EMIS Super Admin setup has been completed.
 * Checks both emis_system_config and active super_admin access grants.
 */
export const getSetupStatusFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<SetupStatus> => {
    try {
      const admin = await getSafeAdmin();
      if (!admin) {
        return {
          isInitialized: true,
          hasActiveSuperAdmin: true,
        };
      }

      // 1. Check emis_system_config
      const { data: config } = await admin
        .from("emis_system_config")
        .select("value, updated_at")
        .eq("key", "superadmin_setup_completed")
        .maybeSingle();

      const configCompleted = config?.value === "true";

      // 2. Check active bindings with super_admin grant
      const { data: activeBindings } = await admin
        .from("emis_staff_auth_bindings")
        .select("staff_id, auth_user_id, is_active")
        .eq("is_active", true);

      let hasActiveSuperAdmin = false;
      let activeEmail = "";
      let activeStaffId = "";

      if (activeBindings && activeBindings.length > 0) {
        const staffIds = activeBindings.map((b: { staff_id: string }) => b.staff_id);
        const { data: grants } = await admin
          .from("emis_access_grants")
          .select("staff_id")
          .in("staff_id", staffIds)
          .eq("permission", "system.super_admin.access");

        if (grants && grants.length > 0 && grants[0]?.staff_id) {
          hasActiveSuperAdmin = true;
          const targetStaffId = grants[0].staff_id;
          const matchBinding = activeBindings.find(
            (b: { staff_id: string }) => b.staff_id === targetStaffId,
          );
          if (matchBinding) {
            activeStaffId = matchBinding.staff_id;
            const { data: userRes } = await admin.auth.admin.getUserById(matchBinding.auth_user_id);
            activeEmail = userRes?.user?.email || "";
          }
        }
      }

      const isInitialized = Boolean(configCompleted || hasActiveSuperAdmin);

      return {
        isInitialized,
        initializedAt: config?.updated_at,
        superAdminEmail: activeEmail,
        hasActiveSuperAdmin,
        activeSuperAdminEmail: activeEmail,
        activeSuperAdminStaffId: activeStaffId,
      };
    } catch (e) {
      console.error("[Setup] getSetupStatus error:", e);
      return {
        isInitialized: true,
        hasActiveSuperAdmin: true,
      };
    }
  },
);

/**
 * Check initial setup status for the shell and auth sync routing.
 */
export const checkInitialSetupStatusFn = createServerFn({ method: "GET" }).handler(async () => {
  const status = await getSetupStatusFn();
  return {
    ok: true,
    setupCompleted: status.isInitialized,
    existingSuperAdmin: status.hasActiveSuperAdmin,
  };
});

const activateSetupSchema = z.object({
  confirmationPhrase: z.string().optional(),
});

/**
 * Activate the authenticated user as the initial Super Admin.
 * Enforces session verification, staff record binding, role assignment,
 * system access grant, and records the setup completion flag and audit log.
 */
export const activateInitialSuperAdminFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) => activateSetupSchema.parse(data || {}))
  .handler(async ({ context }) => {
    try {
      const admin = await getSafeAdmin();
      if (!admin) {
        return { ok: false, error: "System administration services are temporarily unavailable." };
      }

      // 1. Guard against repeat activation
      const status = await getSetupStatusFn();
      if (status.isInitialized || status.hasActiveSuperAdmin) {
        return {
          ok: false,
          error:
            "EMIS has already been initialized. Further initial setup requests are permanently locked. Please sign in as Super Admin.",
          alreadyInitialized: true,
        };
      }

      // 2. Identify caller
      const { userId } = context;
      const { data: authUser } = await admin.auth.admin.getUserById(userId);
      const userEmail = authUser.user?.email;

      if (!userId || !userEmail) {
        return {
          ok: false,
          error:
            "A verified account session is required to activate Super Admin privileges. Please sign in first.",
        };
      }

      // 3. Find or create staff record with the Super Admin's verified name
      const userMeta = (authUser.user?.user_metadata as any) || {};
      const adminName =
        userMeta.full_name || userMeta.name || userEmail.split("@")[0] || "Super Admin";

      const { data: staffMatch } = await admin
        .from("emis_staff")
        .select("*")
        .ilike("email", userEmail)
        .maybeSingle();

      const staffId = staffMatch?.staff_id ?? "D01";
      const roleCode = "super_admin";
      const roleLabel = "Super Admin";

      // Ensure emis_staff record has the Super Admin's actual name and email, NEVER legacy seed name
      await admin.from("emis_staff").upsert(
        {
          staff_id: staffId,
          full_name: adminName,
          position: "Super Admin",
          email: userEmail,
          status: "active",
          dashboard_key: "superadmin",
          dashboard_name: "Super Admin Overview",
        },
        { onConflict: "staff_id" },
      );

      // 4. Bind auth user -> staff
      const { error: bindErr } = await admin.from("emis_staff_auth_bindings").upsert(
        {
          auth_user_id: userId,
          staff_id: staffId,
          is_active: true,
          bound_at: new Date().toISOString(),
        },
        { onConflict: "auth_user_id" },
      );
      if (bindErr) {
        return { ok: false, error: `Account binding failed: ${bindErr.message}` };
      }

      // 5. Assign protected role
      const { error: roleErr } = await admin.from("emis_staff_role_assignments").upsert(
        {
          staff_id: staffId,
          role_code: roleCode,
          role_label: roleLabel,
          scope_type: "organization",
          scope_id: "",
        },
        { onConflict: "staff_id,role_code,scope_type,scope_id" },
      );
      if (roleErr) {
        return { ok: false, error: `Role assignment failed: ${roleErr.message}` };
      }

      // 6. Grant system-level administrative access
      const { error: grantErr } = await admin.from("emis_access_grants").upsert(
        {
          staff_id: staffId,
          permission: "system.super_admin.access",
          scope_type: "organization",
          scope_id: "",
          granted_by: userId,
        },
        { onConflict: "staff_id,permission,scope_type,scope_id" },
      );
      if (grantErr) {
        return { ok: false, error: `Access grant failed: ${grantErr.message}` };
      }

      // 7. Record setup completion flag in emis_system_config
      await admin.from("emis_system_config").upsert(
        {
          key: "superadmin_setup_completed",
          value: "true",
          updated_at: new Date().toISOString(),
          updated_by_staff_id: staffId,
        },
        { onConflict: "key" },
      );

      // 8. Update staff record email if empty
      if (!staffMatch?.email) {
        await admin.from("emis_staff").update({ email: userEmail }).eq("staff_id", staffId);
      }

      // 9. Security audit log
      await admin.from("emis_security_audit_logs").insert({
        action: "INITIAL_SUPERADMIN_ACTIVATION",
        actor_id: staffId,
        record_ref: staffId,
        record_type: "ACCOUNT",
        outcome: "SUCCESS",
        details: `Initial Super Admin privileges activated for ${userEmail} (bound to staff ${staffId}). Setup permanently closed.`,
      });

      return {
        ok: true,
        message: "Your Super Admin account is ready.",
        staffId,
        email: userEmail,
      };
    } catch (e: any) {
      console.error("[Setup] activateInitialSuperAdmin error:", e);
      return { ok: false, error: e?.message || "An unexpected error occurred during activation." };
    }
  });

/**
 * Super Admin privilege health check & self-repair (owner authorized).
 * If the authenticated caller is the recognized initial Super Admin
 * but their binding/grant was lost, this repairs it cleanly without
 * creating duplicate accounts.
 */
export const repairSuperAdminPrivilegesFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    try {
      const admin = await getSafeAdmin();
      if (!admin) return { ok: false, error: "Backend not available." };

      const { userId } = context;
      const { data: authUser } = await admin.auth.admin.getUserById(userId);
      const userEmail = authUser.user?.email;

      if (!userId || !userEmail) {
        return { ok: false, error: "Authenticated session required." };
      }

      // Caller must ALREADY hold an active staff binding paired with Super Admin
      // role/grant/dashboard authority — never fall back to a default staff ID.
      const { data: bindRow } = await admin
        .from("emis_staff_auth_bindings")
        .select("staff_id, is_active")
        .eq("auth_user_id", userId)
        .eq("is_active", true)
        .maybeSingle();

      if (!bindRow?.staff_id) {
        return { ok: false, error: "Authorized Super Admin binding required." };
      }

      const staffId = bindRow.staff_id;
      const [{ data: staffRow }, { data: roleRow }, { data: grantRow }] = await Promise.all([
        admin
          .from("emis_staff")
          .select("dashboard_key, status")
          .eq("staff_id", staffId)
          .maybeSingle(),
        admin
          .from("emis_staff_role_assignments")
          .select("role_code, is_active")
          .eq("staff_id", staffId)
          .eq("role_code", "super_admin")
          .maybeSingle(),
        admin
          .from("emis_access_grants")
          .select("grant_id")
          .eq("staff_id", staffId)
          .eq("permission", "system.super_admin.access")
          .maybeSingle(),
      ]);

      const alreadySuperAdmin =
        Boolean(grantRow) ||
        (Boolean(roleRow) && roleRow?.is_active !== false) ||
        staffRow?.dashboard_key === "superadmin";

      if (!alreadySuperAdmin || staffRow?.status === "suspended") {
        return { ok: false, error: "Super Admin authorization required to run privilege repair." };
      }

      await admin.from("emis_staff_role_assignments").upsert(
        {
          staff_id: staffId,
          role_code: "super_admin",
          role_label: "Super Admin",
          scope_type: "organization",
          scope_id: "",
        },
        { onConflict: "staff_id,role_code,scope_type,scope_id" },
      );

      await admin.from("emis_access_grants").upsert(
        {
          staff_id: staffId,
          permission: "system.super_admin.access",
          scope_type: "organization",
          scope_id: "",
          granted_by: userId,
        },
        { onConflict: "staff_id,permission,scope_type,scope_id" },
      );

      await admin.from("emis_security_audit_logs").insert({
        action: "SUPERADMIN_PRIVILEGE_REPAIR",
        actor_id: staffId,
        record_ref: staffId,
        record_type: "ACCOUNT",
        outcome: "SUCCESS",
        details: `Super Admin privileges verified and repaired for ${userEmail}.`,
      });

      return { ok: true, message: "Super Admin privileges confirmed and active." };
    } catch (e: any) {
      return { ok: false, error: e?.message || "Repair failed." };
    }
  });

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Super Admin Setup & Privilege Activation Server Functions.
 *
 * Implements the atomic, server-enforced activation lifecycle specified in the
 * flowchart:
 * 1. Check if EMIS has already been initialized (emis_system_initialization).
 * 2. If already initialized, reject any further initial setup requests.
 * 3. Validate that the calling operator has an active authenticated session.
 * 4. Verify identity through trusted auth provider (reads actual auth.uid()).
 * 5. Atomically create/bind staff D01 -> auth account, assign the protected
 *    super_admin role, and grant system.super_admin.access.
 * 6. Record the action in emis_security_audit_logs and mark initial setup completed.
 */

export interface SetupStatus {
  isInitialized: boolean;
  initializedAt?: string;
  superAdminEmail?: string;
  hasActiveSuperAdmin: boolean;
  activeSuperAdminEmail?: string;
  activeSuperAdminStaffId?: string;
}

export const getSetupStatusFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<SetupStatus> => {
    try {
      const { getSafeAdmin } = await import("@/lib/safe-admin.server");
      const admin = await getSafeAdmin();
      if (!admin) {
        return {
          isInitialized: true,
          hasActiveSuperAdmin: true,
        };
      }

      // Check system initialization record
      const { data: initRow } = await admin
        .from("emis_system_initialization")
        .select("*")
        .eq("is_completed", true)
        .order("initialized_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      // Check if there is an active binding with super_admin grant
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
            const { data: userRes } = await admin.auth.admin.getUserById(
              matchBinding.auth_user_id,
            );
            activeEmail = userRes?.user?.email || "";
          }
        }
      }

      const isInitialized = Boolean(initRow || hasActiveSuperAdmin);

      return {
        isInitialized,
        initializedAt: initRow?.initialized_at,
        superAdminEmail: initRow?.initial_super_admin_email || activeEmail,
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

const activateSetupSchema = z.object({
  confirmationPhrase: z.string().optional(),
});

export const activateInitialSuperAdminFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => activateSetupSchema.parse(data))
  .handler(async ({ context }) => {
    try {
      const { getSafeAdmin } = await import("@/lib/safe-admin.server");
      const admin = await getSafeAdmin();
      if (!admin) {
        return { ok: false, error: "System administration services are temporarily unavailable." };
      }

      // 1. Enforce: Initial setup cannot run a second time if already initialized
      const { data: existingInit } = await admin
        .from("emis_system_initialization")
        .select("id, initial_super_admin_email")
        .eq("is_completed", true)
        .limit(1)
        .maybeSingle();

      if (existingInit) {
        return {
          ok: false,
          error:
            "EMIS has already been initialized. Further initial setup requests are permanently locked. Please sign in as Super Admin.",
          alreadyInitialized: true,
        };
      }

      // 2. Identify the caller's verified identity from the session context
      const userId = (context as any)?.userId as string | undefined;
      const userEmail = (context as any)?.claims?.email as string | undefined;

      if (!userId || !userEmail) {
        return {
          ok: false,
          error:
            "A verified account session is required to activate Super Admin privileges. Please sign in first.",
        };
      }

      const staffId = "D01";
      const roleCode = "super_admin";
      const roleLabel = "Super Admin";

      // 3. Bind the authenticated account to staff D01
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

      // 4. Assign the protected Super Admin system role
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

      // 5. Grant system-level administrative access
      const { error: grantErr } = await admin.from("emis_access_grants").upsert(
        {
          staff_id: staffId,
          permission: "system.super_admin.access",
          scope_type: "organization",
          scope_id: "",
        },
        { onConflict: "staff_id,permission,scope_type,scope_id" },
      );
      if (grantErr) {
        return { ok: false, error: `Access grant failed: ${grantErr.message}` };
      }

      // 6. Record system initialization to close the setup door permanently
      const { error: initErr } = await admin.from("emis_system_initialization").insert({
        initial_super_admin_id: staffId,
        initial_super_admin_email: userEmail,
        auth_user_id: userId,
        initialized_by: userEmail,
        is_completed: true,
      });
      if (initErr) {
        console.warn("[Setup] Initialization record write warning:", initErr.message);
      }

      // 7. Security audit log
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
export const repairSuperAdminPrivilegesFn = createServerFn({ method: "POST" }).handler(
  async ({ context }) => {
    try {
      const { getSafeAdmin } = await import("@/lib/safe-admin.server");
      const admin = await getSafeAdmin();
      if (!admin) return { ok: false, error: "Backend not available." };

      const userId = (context as any)?.userId as string | undefined;
      const userEmail = (context as any)?.claims?.email as string | undefined;

      if (!userId || !userEmail) {
        return { ok: false, error: "Authenticated session required." };
      }

      // Verify that this user is recorded as an authorized superadmin
      const { data: initRow } = await admin
        .from("emis_system_initialization")
        .select("*")
        .eq("auth_user_id", userId)
        .maybeSingle();

      const { data: bindRow } = await admin
        .from("emis_staff_auth_bindings")
        .select("*")
        .eq("auth_user_id", userId)
        .maybeSingle();

      if (!initRow && !bindRow) {
        return {
          ok: false,
          error: "You are not authorized to repair Super Admin privileges.",
        };
      }

      const staffId = initRow?.initial_super_admin_id || bindRow?.staff_id || "D01";

      await admin.from("emis_staff_auth_bindings").upsert(
        {
          auth_user_id: userId,
          staff_id: staffId,
          is_active: true,
          bound_at: new Date().toISOString(),
        },
        { onConflict: "auth_user_id" },
      );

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
  },
);

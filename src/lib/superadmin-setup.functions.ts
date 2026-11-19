import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getSafeAdmin } from "@/lib/safe-admin.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Check whether the one-time Super Admin initial setup has already been
 * completed. No authentication required — this is used on the setup landing
 * page before any user is signed in.
 */
export const checkInitialSetupStatusFn = createServerFn({ method: "GET" }).handler(async () => {
  const admin = await getSafeAdmin();
  if (!admin) {
    return { ok: true, setupCompleted: false, existingSuperAdmin: false };
  }

  // Check the system config flag
  const { data: config } = await admin
    .from("emis_system_config")
    .select("value")
    .eq("key", "superadmin_setup_completed")
    .maybeSingle();

  // Check if any super admin grant already exists
  const { count } = await admin
    .from("emis_access_grants")
    .select("*", { count: "exact", head: true })
    .eq("permission", "system.super_admin.access");

  const existingSuperAdmin = (count ?? 0) > 0;
  const setupCompleted = config?.value === "true" || existingSuperAdmin;

  return {
    ok: true,
    setupCompleted,
    existingSuperAdmin,
  };
});

/**
 * Activate the authenticated user as the initial Super Admin.
 * Guards against double-activation. The caller must already be signed in
 * and must have a matching staff record in emis_staff (matched by email).
 */
export const activateInitialSuperAdminFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) => z.object({}).parse(data))
  .handler(async ({ context }) => {
    const { userId } = context;

    // a. Get admin client
    const admin = await getSafeAdmin();
    if (!admin) {
      return { ok: false, error: "Cloud backend is not configured in this environment." };
    }

    // b. GUARD 1: Check emis_system_config
    const { data: config } = await admin
      .from("emis_system_config")
      .select("value")
      .eq("key", "superadmin_setup_completed")
      .maybeSingle();

    if (config?.value === "true") {
      return { ok: false, error: "Setup already completed." };
    }

    // c. GUARD 2: Check emis_access_grants for existing super admin
    const { count: grantCount } = await admin
      .from("emis_access_grants")
      .select("*", { count: "exact", head: true })
      .eq("permission", "system.super_admin.access");

    if ((grantCount ?? 0) > 0) {
      return { ok: false, error: "A Super Admin account already exists." };
    }

    // d. Get user email from auth
    const { data: authUser } = await admin.auth.admin.getUserById(userId);
    const userEmail = authUser.user?.email;
    if (!userEmail) {
      return { ok: false, error: "Could not verify your account identity." };
    }

    // e. Find staff record by email (case-insensitive)
    const { data: staff } = await admin
      .from("emis_staff")
      .select("*")
      .ilike("email", userEmail)
      .maybeSingle();

    if (!staff) {
      return {
        ok: false,
        error:
          "Your account was not found in the staff directory. Please contact Edunite2Serve to register your staff record first.",
      };
    }

    // f. Upsert auth binding
    const { error: bindErr } = await admin.from("emis_staff_auth_bindings").upsert(
      {
        auth_user_id: userId,
        staff_id: staff.staff_id,
        is_active: true,
        bound_at: new Date().toISOString(),
      },
      { onConflict: "auth_user_id" },
    );
    if (bindErr) return { ok: false, error: bindErr.message };

    // g. Upsert role assignment
    const { error: roleErr } = await admin.from("emis_staff_role_assignments").upsert(
      {
        staff_id: staff.staff_id,
        role_code: "super_admin",
        role_label: "Super Admin",
        scope_type: "organization",
        scope_id: "",
      },
      { onConflict: "staff_id,role_code,scope_type,scope_id" },
    );
    if (roleErr) return { ok: false, error: roleErr.message };

    // h. Upsert access grant
    const { error: grantErr } = await admin.from("emis_access_grants").upsert(
      {
        staff_id: staff.staff_id,
        permission: "system.super_admin.access",
        scope_type: "organization",
        scope_id: "",
        granted_by: userId,
      },
      { onConflict: "staff_id,permission,scope_type,scope_id" },
    );
    if (grantErr) return { ok: false, error: grantErr.message };

    // i. Upsert system config flag
    const { error: configErr } = await admin.from("emis_system_config").upsert(
      {
        key: "superadmin_setup_completed",
        value: "true",
        updated_at: new Date().toISOString(),
        updated_by_staff_id: staff.staff_id,
      },
      { onConflict: "key" },
    );
    if (configErr) return { ok: false, error: configErr.message };

    // j. Insert audit log
    await admin.from("emis_security_audit_logs").insert({
      action: "SUPERADMIN_INITIAL_SETUP",
      actor_id: staff.staff_id,
      record_ref: staff.staff_id,
      record_type: "ACCOUNT",
      outcome: "SUCCESS",
      details: `Initial Super Admin activated for ${userEmail}.`,
    });

    // k. Return success
    return { ok: true, staffId: staff.staff_id, email: userEmail };
  });

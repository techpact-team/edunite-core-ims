import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { sendStaffInvitationFn } from "./superadmin.functions";

/**
 * Grant Super Admin access to an existing staff member, or create and invite a new Fellow Super Admin.
 * Strictly checks that the caller holds system.super_admin.access.
 */
export const grantSuperAdminAccessFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        targetStaffId: z.string().optional(),
        fullName: z.string().optional(),
        email: z.string().email().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { getSafeAdmin } = await import("@/lib/safe-admin.server");
    const supabaseAdmin = await getSafeAdmin();
    if (!supabaseAdmin) {
      return { ok: false, error: "System administration services are temporarily unavailable." };
    }

    // 1. Authorize: caller must hold system.super_admin.access
    const { data: callerBinding } = await (supabaseAdmin as any)
      .from("emis_staff_auth_bindings")
      .select("staff_id")
      .eq("auth_user_id", userId)
      .eq("is_active", true)
      .maybeSingle();

    if (!callerBinding) {
      return { ok: false, error: "Unauthorized: Active staff binding required." };
    }

    const { data: callerGrant } = await (supabaseAdmin as any)
      .from("emis_access_grants")
      .select("grant_id")
      .eq("staff_id", callerBinding.staff_id)
      .eq("permission", "system.super_admin.access")
      .maybeSingle();

    if (!callerGrant) {
      return {
        ok: false,
        error: "Unauthorized: Only an existing Super Admin may grant Super Admin privileges.",
      };
    }

    let staffIdToPromote = data.targetStaffId;

    // 2. If creating/inviting a new Fellow Super Admin directly
    if (!staffIdToPromote && data.fullName && data.email) {
      const emailClean = data.email.trim().toLowerCase();
      const { data: existingStaff } = await (supabaseAdmin as any)
        .from("emis_staff")
        .select("staff_id")
        .ilike("email", emailClean)
        .maybeSingle();

      if (existingStaff) {
        staffIdToPromote = existingStaff.staff_id;
      } else {
        const nextId = `SA-${Math.floor(100 + Math.random() * 900)}`;
        staffIdToPromote = nextId;
        const { error: insErr } = await (supabaseAdmin as any).from("emis_staff").insert({
          staff_id: nextId,
          full_name: data.fullName.trim(),
          position: "Super Admin",
          email: emailClean,
          status: "active",
          dashboard_key: "superadmin",
          dashboard_name: "Super Admin Overview",
        });

        if (insErr) {
          return { ok: false, error: `Failed to create staff record: ${insErr.message}` };
        }
      }
    }

    if (!staffIdToPromote) {
      return { ok: false, error: "Please specify target staff ID or name and email." };
    }

    // 3. Upsert system.super_admin.access grant
    const { error: grantErr } = await (supabaseAdmin as any).from("emis_access_grants").upsert(
      {
        staff_id: staffIdToPromote,
        permission: "system.super_admin.access",
        scope_type: "organization",
        scope_id: "",
        granted_by: userId,
      },
      { onConflict: "staff_id,permission,scope_type,scope_id" },
    );

    if (grantErr) {
      return { ok: false, error: `Failed to grant Super Admin access: ${grantErr.message}` };
    }

    // 4. Upsert super_admin role assignment
    await (supabaseAdmin as any).from("emis_staff_role_assignments").upsert(
      {
        staff_id: staffIdToPromote,
        role_code: "super_admin",
        role_label: "Super Admin",
        scope_type: "organization",
        scope_id: "",
      },
      { onConflict: "staff_id,role_code,scope_type,scope_id" },
    );

    // 5. Audit log
    await (supabaseAdmin as any).from("emis_security_audit_logs").insert({
      actor_id: callerBinding.staff_id,
      action: "GRANT_SUPER_ADMIN_ACCESS",
      record_type: "emis_access_grants",
      record_ref: staffIdToPromote,
      outcome: "SUCCESS",
      details: { granted_by_auth: userId, target_staff: staffIdToPromote },
    });

    // 6. If email provided, dispatch invitation link
    let invitationSent = false;
    const emailTarget = data.email?.trim().toLowerCase();
    if (emailTarget) {
      try {
        await sendStaffInvitationFn({
          data: {
            staffId: staffIdToPromote,
            email: emailTarget,
          },
        });
        invitationSent = true;
      } catch (e) {
        console.warn("[SuperAdmin] Invite dispatch error after granting admin:", e);
      }
    }

    return {
      ok: true,
      staffId: staffIdToPromote,
      invitationSent,
      message: "Super Admin privileges successfully granted.",
    };
  });

/**
 * Revoke Super Admin access from a fellow administrator.
 * Self-revocation is strictly prohibited to prevent accidental system lockout.
 */
export const revokeSuperAdminAccessFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        targetStaffId: z.string(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { getSafeAdmin } = await import("@/lib/safe-admin.server");
    const supabaseAdmin = await getSafeAdmin();
    if (!supabaseAdmin) {
      return { ok: false, error: "System administration services are temporarily unavailable." };
    }

    // 1. Authorize caller
    const { data: callerBinding } = await (supabaseAdmin as any)
      .from("emis_staff_auth_bindings")
      .select("staff_id")
      .eq("auth_user_id", userId)
      .eq("is_active", true)
      .maybeSingle();

    if (!callerBinding) {
      return { ok: false, error: "Unauthorized: Active staff binding required." };
    }

    const { data: callerGrant } = await (supabaseAdmin as any)
      .from("emis_access_grants")
      .select("grant_id")
      .eq("staff_id", callerBinding.staff_id)
      .eq("permission", "system.super_admin.access")
      .maybeSingle();

    if (!callerGrant) {
      return {
        ok: false,
        error: "Unauthorized: Only an existing Super Admin may revoke Super Admin privileges.",
      };
    }

    // 2. Self-revocation prevention
    if (callerBinding.staff_id === data.targetStaffId) {
      return {
        ok: false,
        error:
          "Self-revocation is prevented to protect administrative system access. Another Super Admin must perform this action.",
      };
    }

    // 3. Ensure at least one Super Admin remains
    const { data: allAdminGrants } = await (supabaseAdmin as any)
      .from("emis_access_grants")
      .select("staff_id")
      .eq("permission", "system.super_admin.access");

    if ((allAdminGrants ?? []).length <= 1) {
      return {
        ok: false,
        error: "Cannot revoke the sole remaining Super Admin in the system.",
      };
    }

    // 4. Delete access grant & role assignment
    await (supabaseAdmin as any)
      .from("emis_access_grants")
      .delete()
      .eq("staff_id", data.targetStaffId)
      .eq("permission", "system.super_admin.access");

    await (supabaseAdmin as any)
      .from("emis_staff_role_assignments")
      .delete()
      .eq("staff_id", data.targetStaffId)
      .eq("role_code", "super_admin");

    // 5. Audit log
    await (supabaseAdmin as any).from("emis_security_audit_logs").insert({
      actor_id: callerBinding.staff_id,
      action: "REVOKE_SUPER_ADMIN_ACCESS",
      record_type: "emis_access_grants",
      record_ref: data.targetStaffId,
      outcome: "SUCCESS",
      details: { revoked_by_auth: userId, target_staff: data.targetStaffId },
    });

    return { ok: true, message: "Super Admin privileges successfully revoked." };
  });

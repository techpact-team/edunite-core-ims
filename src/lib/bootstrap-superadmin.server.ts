/**
 * Emergency / CLI recovery helper for Super Admin bootstrapping.
 * Note: Normal initial setup is performed via the verified one-time Super Admin Setup
 * interface (activateInitialSuperAdminFn in superadmin-setup.functions.ts).
 */
export async function bootstrapSuperAdmin(customEmail?: string, customStaffId?: string) {
  const { getSafeAdmin } = await import("@/lib/safe-admin.server");
  const admin = await getSafeAdmin();
  if (!admin) return { ok: false, error: "Cloud backend not configured." };

  const email = customEmail ?? process.env["SUPERADMIN_BOOTSTRAP_EMAIL"];
  if (!email) return { ok: false, error: "Bootstrap email not configured." };
  const password = process.env["SUPERADMIN_BOOTSTRAP_PASSWORD"];
  if (!password) return { ok: false, error: "Bootstrap password not configured." };
  let staffId = customStaffId ?? process.env["SUPERADMIN_BOOTSTRAP_STAFF_ID"] ?? "D01";
  const roleCode = "super_admin";
  const roleLabel = "Super Admin";

  // 1. Create or find the auth user
  const { data: existing } = await admin.auth.admin.listUsers();
  const found = (existing?.users ?? []).find((u: any) => u.email === email);

  let userId: string;
  if (found) {
    userId = found.id;
    await admin.auth.admin.updateUserById(userId, { password, email_confirm: true });
  } else {
    const { data: created, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error) return { ok: false, error: error.message };
    userId = created.user!.id;
  }

  // 2. Ensure a dedicated staff record exists for this Super Admin.
  //    If the default staffId (D01) is already bound to a *different* auth user,
  //    create a new unique staff record so both Super Admins coexist.
  const { data: existingBinding } = await admin
    .from("emis_staff_auth_bindings")
    .select("auth_user_id")
    .eq("staff_id", staffId)
    .maybeSingle();

  if (existingBinding && existingBinding.auth_user_id !== userId) {
    // D01 is taken by another Super Admin — mint a new staff record for this one.
    const { data: counter } = await admin
      .from("emis_staff")
      .select("staff_id")
      .like("staff_id", "SA-%")
      .order("staff_id", { ascending: false })
      .limit(1);
    const next =
      counter && counter.length > 0 && counter[0]?.staff_id
        ? parseInt(String(counter[0].staff_id).replace(/\D/g, ""), 10) + 1
        : 1;
    staffId = `SA-${String(next).padStart(3, "0")}`;
  }

  await admin.from("emis_staff").upsert(
    {
      staff_id: staffId,
      full_name: email.split("@")[0],
      position: "Super Admin",
      email,
      status: "active",
      dashboard_key: "super_admin",
      dashboard_name: "Super Admin Overview",
    },
    { onConflict: "staff_id" },
  );

  const { error: bindErr } = await admin.from("emis_staff_auth_bindings").upsert(
    {
      auth_user_id: userId,
      staff_id: staffId,
      is_active: true,
      bound_at: new Date().toISOString(),
    },
    { onConflict: "auth_user_id" },
  );
  if (bindErr) return { ok: false, error: bindErr.message };

  // 3. Assign super_admin role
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
  if (roleErr) return { ok: false, error: roleErr.message };

  // 4. Grant system access permission
  const { error: grantErr } = await admin.from("emis_access_grants").upsert(
    {
      staff_id: staffId,
      permission: "system.super_admin.access",
      scope_type: "organization",
      scope_id: "",
    },
    { onConflict: "staff_id,permission,scope_type,scope_id" },
  );
  if (grantErr) return { ok: false, error: grantErr.message };

  // 5. Mark setup as completed in emis_system_config
  try {
    await admin.from("emis_system_config").upsert(
      {
        key: "superadmin_setup_completed",
        value: "true",
        updated_at: new Date().toISOString(),
        updated_by_staff_id: staffId,
      },
      { onConflict: "key" },
    );
  } catch (err) {
    console.warn("[bootstrapSuperAdmin] Could not record setup completion flag:", err);
  }

  // 6. Audit log
  await admin.from("emis_security_audit_logs").insert({
    action: "SUPERADMIN_BOOTSTRAP",
    actor_id: staffId,
    record_ref: staffId,
    record_type: "ACCOUNT",
    outcome: "SUCCESS",
    details: `Super Admin account provisioned and bound to staff ${staffId}.`,
  });

  return { ok: true, userId, email, staffId, role: roleCode };
}

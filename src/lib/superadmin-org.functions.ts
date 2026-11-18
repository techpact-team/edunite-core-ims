import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Super Admin Organization Management server functions.
 * Handles departments, positions, and staff record create/edit —
 * everything the Super Admin needs to maintain a growing org structure.
 */

export interface EmisDepartmentItem {
  code: string;
  name: string;
  description: string;
  status: string;
  leadStaffId: string | null;
  effectiveDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EmisPositionItem {
  positionId: string;
  title: string;
  departmentCode: string | null;
  dashboardKey: string | null;
  status: string;
}

async function getAdmin() {
  const { getSafeAdmin } = await import("@/lib/safe-admin.server");
  return getSafeAdmin();
}

async function audit(
  supabaseAdmin: any,
  action: string,
  actorId: string,
  recordRef: string,
  recordType: string,
  details: string,
  metadata?: any,
) {
  await supabaseAdmin.from("emis_security_audit_logs").insert({
    action,
    actor_id: actorId,
    record_ref: recordRef,
    record_type: recordType,
    outcome: "SUCCESS",
    details,
    metadata,
  });
}

/* ------------------------------------------------------------------ */
/* Departments                                                         */
/* ------------------------------------------------------------------ */

export const getEmisDepartmentsFn = createServerFn({ method: "GET" }).handler(async () => {
  const supabaseAdmin = await getAdmin();
  if (!supabaseAdmin) return { ok: false, error: "Cloud backend not configured.", departments: [] };

  const { data, error } = await supabaseAdmin
    .from("emis_departments")
    .select("*")
    .order("name", { ascending: true });
  if (error) return { ok: false, error: error.message, departments: [] };

  const departments: EmisDepartmentItem[] = (data ?? []).map((d: any) => ({
    code: d.code,
    name: d.name,
    description: d.description ?? "",
    status: d.status,
    leadStaffId: d.lead_staff_id ?? null,
    effectiveDate: d.effective_date ?? null,
    createdAt: d.created_at,
    updatedAt: d.updated_at,
  }));
  return { ok: true, departments };
});

export const saveDepartmentFn = createServerFn({ method: "POST" })
  .validator((d) =>
    z
      .object({
        code: z
          .string()
          .min(2)
          .max(40)
          .regex(/^[A-Z0-9_]+$/),
        name: z.string().min(2).max(120),
        description: z.string().max(2000).default(""),
        status: z.enum(["active", "archived"]).default("active"),
        leadStaffId: z.string().nullable().optional(),
        effectiveDate: z.string().nullable().optional(),
        actorId: z.string().default("D01"),
        isNew: z.boolean().default(false),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const supabaseAdmin = await getAdmin();
    if (!supabaseAdmin) return { ok: false, error: "Cloud backend not configured." };

    let result: any;
    if (data.isNew) {
      const { data: ins, error } = await supabaseAdmin
        .from("emis_departments")
        .insert({
          code: data.code,
          name: data.name,
          description: data.description,
          status: data.status,
          lead_staff_id: data.leadStaffId ?? null,
          effective_date: data.effectiveDate ?? null,
        })
        .select()
        .single();
      if (error) return { ok: false, error: error.message };
      result = ins;
    } else {
      const { data: upd, error } = await supabaseAdmin
        .from("emis_departments")
        .update({
          name: data.name,
          description: data.description,
          status: data.status,
          lead_staff_id: data.leadStaffId ?? null,
          effective_date: data.effectiveDate ?? null,
        })
        .eq("code", data.code)
        .select()
        .single();
      if (error) return { ok: false, error: error.message };
      result = upd;
    }

    await audit(
      supabaseAdmin,
      data.isNew ? "DEPARTMENT_CREATED" : "DEPARTMENT_UPDATED",
      data.actorId,
      data.code,
      "DEPARTMENT",
      `${data.isNew ? "Created" : "Updated"} department ${data.name} (${data.code}). Status: ${data.status}.`,
    );

    return { ok: true, department: result };
  });

export const archiveDepartmentFn = createServerFn({ method: "POST" })
  .validator((d) => z.object({ code: z.string(), actorId: z.string().default("D01") }).parse(d))
  .handler(async ({ data }) => {
    const supabaseAdmin = await getAdmin();
    if (!supabaseAdmin) return { ok: false, error: "Cloud backend not configured." };

    const { count } = await supabaseAdmin
      .from("emis_staff")
      .select("*", { count: "exact", head: true })
      .eq("department_code", data.code);
    if ((count ?? 0) > 0) {
      return {
        ok: false,
        error: "Cannot archive a department that still has staff assigned. Transfer staff first.",
      };
    }

    const { error } = await supabaseAdmin
      .from("emis_departments")
      .update({ status: "archived" })
      .eq("code", data.code);
    if (error) return { ok: false, error: error.message };

    await audit(
      supabaseAdmin,
      "DEPARTMENT_ARCHIVED",
      data.actorId,
      data.code,
      "DEPARTMENT",
      `Archived department ${data.code}.`,
    );
    return { ok: true };
  });

/* ------------------------------------------------------------------ */
/* Positions                                                           */
/* ------------------------------------------------------------------ */

export const getEmisPositionsFn = createServerFn({ method: "GET" }).handler(async () => {
  const supabaseAdmin = await getAdmin();
  if (!supabaseAdmin) return { ok: false, error: "Cloud backend not configured.", positions: [] };

  const { data, error } = await supabaseAdmin
    .from("emis_positions")
    .select("*")
    .order("title", { ascending: true });
  if (error) return { ok: false, error: error.message, positions: [] };

  const positions: EmisPositionItem[] = (data ?? []).map((p: any) => ({
    positionId: p.position_id,
    title: p.title,
    departmentCode: p.department_code ?? null,
    dashboardKey: p.dashboard_key ?? null,
    status: p.status,
  }));
  return { ok: true, positions };
});

export const savePositionFn = createServerFn({ method: "POST" })
  .validator((d) =>
    z
      .object({
        positionId: z.string().optional(),
        title: z.string().min(2).max(120),
        departmentCode: z.string().nullable().optional(),
        dashboardKey: z.string().nullable().optional(),
        status: z.enum(["active", "retired"]).default("active"),
        actorId: z.string().default("D01"),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const supabaseAdmin = await getAdmin();
    if (!supabaseAdmin) return { ok: false, error: "Cloud backend not configured." };

    const payload: any = {
      title: data.title,
      department_code: data.departmentCode ?? null,
      dashboard_key: data.dashboardKey ?? null,
      status: data.status,
    };

    let result: any;
    if (data.positionId) {
      const { data: upd, error } = await supabaseAdmin
        .from("emis_positions")
        .update(payload)
        .eq("position_id", data.positionId)
        .select()
        .single();
      if (error) return { ok: false, error: error.message };
      result = upd;
    } else {
      const { data: ins, error } = await supabaseAdmin
        .from("emis_positions")
        .insert(payload)
        .select()
        .single();
      if (error) return { ok: false, error: error.message };
      result = ins;
    }

    await audit(
      supabaseAdmin,
      data.positionId ? "POSITION_UPDATED" : "POSITION_CREATED",
      data.actorId,
      data.positionId ?? data.title,
      "POSITION",
      `${data.positionId ? "Updated" : "Created"} position ${data.title}.`,
    );

    return { ok: true, position: result };
  });

/* ------------------------------------------------------------------ */
/* Staff record create / edit                                          */
/* ------------------------------------------------------------------ */

export const addStaffFn = createServerFn({ method: "POST" })
  .validator((d) =>
    z
      .object({
        fullName: z.string().min(2).max(120),
        position: z.string().min(2).max(120),
        departmentCode: z.string().min(2),
        departmentName: z.string().min(2),
        dashboardKey: z.string().min(2),
        dashboardName: z.string().min(2),
        region: z.string().nullable().optional(),
        email: z.string().email().nullable().optional(),
        phone: z.string().nullable().optional(),
        actorId: z.string().default("D01"),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const supabaseAdmin = await getAdmin();
    if (!supabaseAdmin) return { ok: false, error: "Cloud backend not configured." };

    // Generate the next staff id: max existing D### + 1
    const { data: existing } = await supabaseAdmin
      .from("emis_staff")
      .select("staff_id")
      .order("staff_id", { ascending: false })
      .limit(1);

    let nextId = "D34";
    const firstRow = existing?.[0];
    if (firstRow) {
      const maxId = (firstRow as any).staff_id as string;
      const num = parseInt(maxId.replace(/^D/, ""), 10);
      if (!isNaN(num)) nextId = `D${String(num + 1).padStart(2, "0")}`;
    }

    // Prevent duplicate by email if provided
    if (data.email) {
      const { data: dup } = await supabaseAdmin
        .from("emis_staff")
        .select("staff_id")
        .eq("email", data.email)
        .maybeSingle();
      if (dup)
        return {
          ok: false,
          error: `A staff record with email ${data.email} already exists (${dup.staff_id}).`,
        };
    }

    const { data: inserted, error } = await supabaseAdmin
      .from("emis_staff")
      .insert({
        staff_id: nextId,
        full_name: data.fullName,
        position: data.position,
        department_code: data.departmentCode,
        department_name: data.departmentName,
        dashboard_key: data.dashboardKey,
        dashboard_name: data.dashboardName,
        region: data.region ?? null,
        email: data.email ?? null,
        phone: data.phone ?? null,
      })
      .select()
      .single();
    if (error) return { ok: false, error: error.message };

    await audit(
      supabaseAdmin,
      "STAFF_RECORD_CREATED",
      data.actorId,
      nextId,
      "STAFF",
      `Created staff record ${nextId} (${data.fullName}) in ${data.departmentName}.`,
    );

    return { ok: true, staffId: nextId, staff: inserted };
  });

export const updateStaffFn = createServerFn({ method: "POST" })
  .validator((d) =>
    z
      .object({
        staffId: z.string(),
        fullName: z.string().min(2).max(120).optional(),
        position: z.string().min(2).max(120).optional(),
        departmentCode: z.string().optional(),
        departmentName: z.string().optional(),
        dashboardKey: z.string().optional(),
        dashboardName: z.string().optional(),
        region: z.string().nullable().optional(),
        email: z.string().email().nullable().optional(),
        phone: z.string().nullable().optional(),
        actorId: z.string().default("D01"),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const supabaseAdmin = await getAdmin();
    if (!supabaseAdmin) return { ok: false, error: "Cloud backend not configured." };

    const { staffId, actorId, ...updates } = data;
    const payload: any = {};
    if (updates.fullName !== undefined) payload.full_name = updates.fullName;
    if (updates.position !== undefined) payload.position = updates.position;
    if (updates.departmentCode !== undefined) payload.department_code = updates.departmentCode;
    if (updates.departmentName !== undefined) payload.department_name = updates.departmentName;
    if (updates.dashboardKey !== undefined) payload.dashboard_key = updates.dashboardKey;
    if (updates.dashboardName !== undefined) payload.dashboard_name = updates.dashboardName;
    if (updates.region !== undefined) payload.region = updates.region;
    if (updates.email !== undefined) payload.email = updates.email;
    if (updates.phone !== undefined) payload.phone = updates.phone;

    if (Object.keys(payload).length === 0) return { ok: false, error: "No changes provided." };

    const { data: before } = await supabaseAdmin
      .from("emis_staff")
      .select("*")
      .eq("staff_id", staffId)
      .single();

    const { error } = await supabaseAdmin
      .from("emis_staff")
      .update(payload)
      .eq("staff_id", staffId);
    if (error) return { ok: false, error: error.message };

    const changedFields = Object.keys(payload).join(", ");
    await audit(
      supabaseAdmin,
      "STAFF_RECORD_UPDATED",
      actorId,
      staffId,
      "STAFF",
      `Updated staff ${staffId}. Changed: ${changedFields}.`,
      { before, after: payload },
    );

    return { ok: true };
  });

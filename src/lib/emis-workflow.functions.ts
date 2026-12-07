import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  getAdminDbClient,
  isCallerSuperAdmin,
  requireActiveStaffMiddleware,
  type StaffAuthContext,
} from "./server-guards";

export type EMISRecordType = "W01" | "W02" | "W03" | "W04" | "W05" | "W06" | "W07";

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

const jsonSchema: z.ZodType<Json> = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(jsonSchema),
    z.record(z.string(), jsonSchema),
  ]),
);

export interface EMISWorkflowRecord {
  id: string;
  reference: string;
  record_type: EMISRecordType;
  status: string;
  payload: { [key: string]: Json };
  created_by_staff_id: string | null;
  created_by_name: string | null;
  current_assignee_staff_id: string | null;
  current_assignee_name: string | null;
  created_at: string;
  updated_at: string;
}

function hasFinanceAccess(staff: StaffAuthContext): boolean {
  if (isCallerSuperAdmin(staff)) return true;
  const financeSet = new Set([
    "staff_finance",
    "management_finance",
    "finance_admin",
    "admin_finance",
    "finance_support",
    "executive_director",
    "independent_reviewer",
    "coo",
    "finance-lead",
    "finance_lead",
    "finance_overview_review",
    "finance_processing",
    "finance-module",
    "executive-dashboard",
  ]);
  return (
    staff.roles.some((r) => financeSet.has(r)) ||
    Boolean(staff.dashboardKey && financeSet.has(staff.dashboardKey))
  );
}

function hasMealAccess(staff: StaffAuthContext): boolean {
  if (isCallerSuperAdmin(staff)) return true;
  const mealSet = new Set([
    "meal_lead",
    "coo",
    "lead_admin",
    "executive_director",
    "executive-dashboard",
    "meal-module",
    "meal-lead",
  ]);
  return (
    staff.roles.some((r) => mealSet.has(r)) ||
    Boolean(staff.dashboardKey && mealSet.has(staff.dashboardKey)) ||
    staff.departmentCode === "MEAL"
  );
}

const listSchema = z.object({
  recordType: z.enum(["W01", "W02", "W03", "W04", "W05", "W06", "W07"]).optional(),
});

export const listEmisRecords = createServerFn({ method: "GET" })
  .middleware([requireActiveStaffMiddleware])
  .validator((raw: unknown) => listSchema.parse(raw))
  .handler(async ({ data, context }) => {
    const admin = await getAdminDbClient();
    let query = admin
      .from("emis_workflow_records")
      .select("*")
      .eq("is_voided", false)
      .order("created_at", { ascending: false });

    if (data.recordType) {
      query = query.eq("record_type", data.recordType);
    }

    const { data: rows, error } = await query;
    if (error) {
      throw new Error(`Failed to load EMIS records: ${error.message}`);
    }

    const staff = context.staff;
    const allRows = (rows ?? []) as unknown as EMISWorkflowRecord[];

    // Enforce record-level visibility: Finance / MEAL department records are
    // scoped to authorized roles or the creator/assignee.
    return allRows.filter((row) => {
      if (
        row.created_by_staff_id === staff.staffId ||
        row.current_assignee_staff_id === staff.staffId
      ) {
        return true;
      }
      if (row.record_type === "W05") return hasFinanceAccess(staff);
      if (row.record_type === "W06") return hasMealAccess(staff);
      return true;
    });
  });

const saveSchema = z.object({
  id: z.string().optional(),
  recordType: z.enum(["W01", "W02", "W03", "W04", "W05", "W06", "W07"]),
  reference: z.string().min(1),
  status: z.string().min(1),
  payload: z.record(z.string(), jsonSchema),
  createdByStaffId: z.string().optional(),
  createdByName: z.string().optional(),
  currentAssigneeStaffId: z.string().optional(),
  currentAssigneeName: z.string().optional(),
});

const FINANCE_ADVANCE_STATUSES = new Set([
  "Admin Finance Review",
  "Management Finance Review",
  "Awaiting Executive Director Approval",
  "Approved by Executive Director",
  "Payment Processing by Staff Finance",
  "Paid & Reconciled",
  "Approved",
  "Executed",
  "Rejected",
  "Declined",
  "Returned",
  "Returned for Correction",
]);

export const saveEmisRecord = createServerFn({ method: "POST" })
  .middleware([requireActiveStaffMiddleware])
  .validator((raw: unknown) => saveSchema.parse(raw))
  .handler(async ({ data, context }) => {
    const admin = await getAdminDbClient();
    const staff = context.staff;

    if (data.id) {
      const { data: existing, error: fetchErr } = await admin
        .from("emis_workflow_records")
        .select("id, record_type, status, created_by_staff_id")
        .eq("id", data.id)
        .maybeSingle();

      if (fetchErr || !existing) {
        throw new Error("EMIS record not found.");
      }

      // Enforce Finance reviewer separation and authorization when advancing W05 records.
      if (existing["record_type"] === "W05" && data.status !== existing["status"]) {
        if (FINANCE_ADVANCE_STATUSES.has(data.status)) {
          if (!hasFinanceAccess(staff)) {
            throw new Error("Finance approval authority required.");
          }
          if (
            existing["created_by_staff_id"] &&
            existing["created_by_staff_id"] === staff.staffId
          ) {
            throw new Error("Creators cannot review or approve their own financial requests.");
          }
        }
      }

      if (
        existing["record_type"] === "W06" &&
        !hasMealAccess(staff) &&
        existing["created_by_staff_id"] !== staff.staffId
      ) {
        throw new Error("MEAL workspace permission required.");
      }

      const { data: updated, error } = await admin
        .from("emis_workflow_records")
        .update({
          status: data.status,
          payload: data.payload,
          current_assignee_staff_id: data.currentAssigneeStaffId ?? null,
          current_assignee_name: data.currentAssigneeName ?? null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", data.id)
        .select("*")
        .single();

      if (error) {
        throw new Error(`Failed to update EMIS record: ${error.message}`);
      }
      return updated as unknown as EMISWorkflowRecord;
    }

    const { data: created, error } = await admin
      .from("emis_workflow_records")
      .insert({
        record_type: data.recordType,
        reference: data.reference,
        status: data.status,
        payload: data.payload,
        created_by_staff_id: staff.staffId,
        created_by_name: data.createdByName ?? null,
        current_assignee_staff_id: data.currentAssigneeStaffId ?? null,
        current_assignee_name: data.currentAssigneeName ?? null,
      })
      .select("*")
      .single();

    if (error) {
      throw new Error(`Failed to create EMIS record: ${error.message}`);
    }
    return created as unknown as EMISWorkflowRecord;
  });

const voidSchema = z.object({
  id: z.string().min(1),
  reason: z.string().min(1),
});

export const voidEmisRecord = createServerFn({ method: "POST" })
  .middleware([requireActiveStaffMiddleware])
  .validator((raw: unknown) => voidSchema.parse(raw))
  .handler(async ({ data, context }) => {
    const admin = await getAdminDbClient();
    const staff = context.staff;

    const { data: existing } = await admin
      .from("emis_workflow_records")
      .select("id, record_type, created_by_staff_id")
      .eq("id", data.id)
      .maybeSingle();

    if (!existing) {
      throw new Error("EMIS record not found.");
    }

    const canVoid =
      isCallerSuperAdmin(staff) ||
      existing["created_by_staff_id"] === staff.staffId ||
      (existing["record_type"] === "W05" && hasFinanceAccess(staff));
    if (!canVoid) {
      throw new Error("Permission required to void this record.");
    }

    const { data: voided, error } = await admin
      .from("emis_workflow_records")
      .update({
        is_voided: true,
        void_reason: data.reason,
        voided_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.id)
      .select("*")
      .single();

    if (error) {
      throw new Error(`Failed to void EMIS record: ${error.message}`);
    }
    return voided as unknown as EMISWorkflowRecord;
  });

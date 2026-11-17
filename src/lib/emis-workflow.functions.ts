import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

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

const listSchema = z.object({
  recordType: z.enum(["W01", "W02", "W03", "W04", "W05", "W06", "W07"]).optional(),
});

export const listEmisRecords = createServerFn({ method: "GET" })
  .validator((raw: unknown) => listSchema.parse(raw))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient<any>;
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
    return (rows ?? []) as unknown as EMISWorkflowRecord[];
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

export const saveEmisRecord = createServerFn({ method: "POST" })
  .validator((raw: unknown) => saveSchema.parse(raw))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient<any>;

    if (data.id) {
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
        created_by_staff_id: data.createdByStaffId ?? null,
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
  .validator((raw: unknown) => voidSchema.parse(raw))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient<any>;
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

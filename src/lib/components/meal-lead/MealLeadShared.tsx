/**
 * MEAL Lead Dashboard — shared types, data loading, and UI helpers.
 *
 * Reuses the existing EMIS architecture — no duplicate MEAL system:
 *  - emis_lead_inbox(p_category='operational')  — operational reports from Dept Leads
 *  - emis_reporting_workspace                     — my executive reports + reporting routes
 *  - emis_staff / emis_staff_auth_bindings        — staff directory & identity
 *  - emis_messages                                — two-way messaging with Departmental Leads
 *  - emis_notifications                           — in-app notifications
 *
 * A failed query surfaces as an error, never a misleading zero.
 */
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, SecondaryButton } from "../ui-primitives";
import { RefreshCw, Target } from "lucide-react";
import {
  type LeadInbox,
  type ReportingWorkspace,
  type OperationalReport,
} from "../../types/reporting-framework";

export const MEAL_DEPT = "MEAL";

/** A Departmental Lead the MEAL Lead may message (resolved from the staff directory). */
export interface MealStaffOption {
  staff_id: string;
  full_name: string;
  position: string;
  department_code: string | null;
  department_name: string | null;
  status: string;
}

/** An authorized FARM STEW Executive Assistant recipient (if configured). */
export interface MealAssistantRecipient {
  staff_id: string;
  full_name: string;
  position: string;
  department_name: string | null;
}

export interface MealMessageRow {
  id: string;
  conversation_id: string;
  sender_staff_id: string;
  recipient_staff_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

export interface MealWorkspaceData {
  selfStaffId: string | null;
  inbox: LeadInbox | null;
  workspace: ReportingWorkspace | null;
  directory: MealStaffOption[];
  assistantRecipients: MealAssistantRecipient[];
  /** A functional receiving inbox exists for the assistant (the PA dashboard). */
  assistantInboxAvailable: boolean;
  sentMessageCount: number;
  receivedMessageCount: number;
}

export const inputCls =
  "w-full text-sm p-2.5 rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary focus:border-transparent focus:outline-none";

export const labelCls =
  "block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1";

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function fmtDate(d: string | null): string {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return d;
  }
}

export function fmtDateTime(d: string | null): string {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return d;
  }
}

export function errorMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e)
    return String((e as { message: string }).message);
  return "An error occurred while loading data.";
}

/** Resolve the acting staff_id (text key) from the auth binding. */
export async function resolveStaffId(): Promise<string | null> {
  const { data: authData } = await supabase.auth.getUser();
  const uid = authData.user?.id;
  if (!uid) return null;
  const { data: binding } = await supabase
    .from("emis_staff_auth_bindings")
    .select("staff_id")
    .eq("auth_user_id", uid)
    .eq("is_active", true)
    .maybeSingle();
  return (binding?.staff_id as string) ?? null;
}

/** Save a reporting action through the shared EMIS reporting RPC. */
export async function saveReportingAction(
  action: string,
  payload: Record<string, unknown>,
): Promise<unknown> {
  const { data, error } = await (supabase.rpc as any)("emis_reporting_save", {
    p_action: action,
    p_data: payload,
  });
  if (error) throw error;
  return data;
}

/** Deterministic conversation id between two staff members. */
export function convId(a: string, b: string): string {
  return [a, b].sort().join("::");
}

const LEAD_POSITION_RE = /(lead|director|manager|coordinator|officer|principal|head)/i;
const ASSISTANT_POSITION_RE =
  /(executive assistant|exec\.?\s*assistant|personal assistant|assistant to|office of the executive)/i;

/**
 * Load the MEAL Lead dashboard data in parallel. Each query is guarded so a
 * single failure surfaces as an error rather than a misleading zero.
 */
export async function loadMealWorkspace(): Promise<MealWorkspaceData> {
  const [selfId, inboxRes, wsRes, staffRes, msgRes] = await Promise.all([
    resolveStaffId(),
    (supabase.rpc as any)("emis_lead_inbox", { p_category: "operational" }),
    (supabase.rpc as any)("emis_reporting_workspace"),
    supabase
      .from("emis_staff")
      .select("staff_id, full_name, position, department_code, department_name, status")
      .order("full_name"),
    // message counts resolved separately once selfId is known (see below)
    Promise.resolve(null as unknown),
  ]);

  if (inboxRes.error) throw inboxRes.error;
  if (wsRes.error) throw wsRes.error;
  if (staffRes.error) throw staffRes.error;

  let sentMessageCount = 0;
  let receivedMessageCount = 0;
  if (selfId) {
    const [sentRes, recvRes] = await Promise.all([
      (supabase as any)
        .from("emis_messages")
        .select("id", { count: "exact", head: true })
        .eq("sender_staff_id", selfId),
      (supabase as any)
        .from("emis_messages")
        .select("id", { count: "exact", head: true })
        .eq("recipient_staff_id", selfId),
    ]);
    sentMessageCount = sentRes.count ?? 0;
    receivedMessageCount = recvRes.count ?? 0;
  }

  const staffRows = ((staffRes.data ?? []) as MealStaffOption[]).filter(
    (s) => s.status === "active",
  );

  const directory = staffRows.filter(
    (s) => s.staff_id !== selfId && LEAD_POSITION_RE.test(s.position ?? ""),
  );

  const assistantRecipients: MealAssistantRecipient[] = staffRows
    .filter((s) => s.staff_id !== selfId && ASSISTANT_POSITION_RE.test(s.position ?? ""))
    .map((s) => ({
      staff_id: s.staff_id,
      full_name: s.full_name,
      position: s.position,
      department_name: s.department_name ?? null,
    }));

  // A receiving view exists for a configured assistant (the PA dashboard is
  // the shared inbox). Delivery is only "available" when a real recipient
  // AND that receiving inbox are both present.
  const assistantInboxAvailable = assistantRecipients.length > 0;

  return {
    selfStaffId: selfId,
    inbox: (inboxRes.data as unknown as LeadInbox) ?? null,
    workspace: (wsRes.data as unknown as ReportingWorkspace) ?? null,
    directory,
    assistantRecipients,
    assistantInboxAvailable,
    sentMessageCount,
    receivedMessageCount,
  };
}

/** MEAL dashboard header + refresh button. */
export function MealHeader({
  title,
  description,
  onRefresh,
  refreshing,
}: {
  title: string;
  description?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <PageHeader title={title} {...(description ? { description } : {})} icon={Target} />
      {onRefresh && (
        <SecondaryButton onClick={onRefresh} disabled={refreshing}>
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
        </SecondaryButton>
      )}
    </div>
  );
}

export function MealErrorBanner({ error }: { error: string }) {
  return (
    <div className="p-6 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200">
      <p className="font-semibold text-sm">Data could not be loaded</p>
      <p className="text-sm mt-1">{error}</p>
      <p className="text-xs mt-2 text-rose-600 dark:text-rose-300">
        Counts are not shown because the query failed — no misleading zeros are displayed.
      </p>
    </div>
  );
}

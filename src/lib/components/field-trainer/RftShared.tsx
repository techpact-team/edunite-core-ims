/**
 * Regional Field Trainer — shared types, data hooks and UI primitives.
 *
 * All field records are persisted in Cloud (Postgres) and scoped per-trainer
 * by RLS (`auth.uid() = created_by`). The browser client reads/writes them
 * directly; the server only resolves the trainer's verified identity, the
 * configured National Coordinator, whether the caller IS the National
 * Coordinator, and the list of assignable regional trainers. Failed loads
 * surface an error — never a fabricated zero.
 */
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getFieldTrainerContext } from "@/lib/field-trainer.functions";
import type { FileAttachment } from "@/lib/ims-types";
import { PageHeader } from "../ui-primitives";
import { FileUploader } from "../FileUploader";
import { RefreshCw, Loader2, Inbox, Paperclip, Download, X, Send } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";

/* ----------------------------- Table names ----------------------------- */
export const TABLES = {
  training: "emis_field_training_sessions",
  stories: "emis_field_success_stories",
  issues: "emis_field_corrected_issues",
  reports: "emis_field_coordinator_reports",
  messages: "emis_field_messages",
  assignments: "emis_field_regional_assignments",
  reviews: "emis_field_report_reviews",
  mealLinks: "emis_field_meal_links",
} as const;

/* ------------------------------- Types --------------------------------- */
export type TrainingSession = {
  record_id: string;
  reference: string;
  title: string;
  training_date: string | null;
  region: string;
  district: string;
  community: string;
  training_location: string;
  topic: string;
  category: string;
  facilitator: string;
  description: string;
  participants: number | null;
  attendance: number | null;
  trainer_name: string;
  outcomes: string;
  attachments: FileAttachment[];
  status: "draft" | "submitted";
  submitted_at: string | null;
  created_at: string;
};

export type SuccessStory = {
  record_id: string;
  reference: string;
  title: string;
  collection_date: string | null;
  region: string;
  community: string;
  programme: string;
  background: string;
  intervention: string;
  results: string;
  description: string;
  outcomes: string;
  recorded_by: string;
  consent_status: "not_set" | "granted" | "denied" | "anonymous";
  consent_notes: string;
  attachments: FileAttachment[];
  status: "draft" | "submitted";
  submitted_at: string | null;
  created_at: string;
};

export type CorrectedIssue = {
  record_id: string;
  reference: string;
  title: string;
  region: string;
  district: string;
  community: string;
  date_identified: string | null;
  issue_description: string;
  corrective_action: string;
  responsible_person: string;
  action_deadline: string | null;
  progress: string;
  date_corrected: string | null;
  corrected_by: string;
  verified_by: string;
  verified_at: string | null;
  outcome: string;
  attachments: FileAttachment[];
  status: "reported" | "in_progress" | "corrected" | "verified";
  created_at: string;
};

export type CoordinatorReport = {
  record_id: string;
  reference: string;
  title: string;
  report_type: "training" | "stories" | "issues" | "consolidated";
  reporting_period: string;
  region: string;
  region_scope: string;
  district: string;
  community: string;
  activities_conducted: string;
  participants_reached: number | null;
  achievements: string;
  challenges: string;
  recommendations: string;
  summary: string;
  meal_indicator_ref: string;
  programme_ref: string;
  related_training: string[];
  related_stories: string[];
  related_issues: string[];
  attachments: FileAttachment[];
  intended_recipient_staff_id: string | null;
  status: "draft" | "submitted" | "delivered" | "reviewed" | "refinements_requested";
  submitted_at: string | null;
  reviewed_at: string | null;
  review_feedback: string;
  reviewer_staff_id: string | null;
  created_at: string;
};

export type FieldMessage = {
  message_id: string;
  sender_staff_id: string | null;
  recipient_staff_id: string | null;
  subject: string;
  body: string;
  attachments: FileAttachment[];
  status: "draft" | "sent";
  parent_message_id: string | null;
  sent_at: string | null;
  read_at: string | null;
  created_at: string;
};

export type RegionalAssignment = {
  assignment_id: string;
  reference: string;
  region: string;
  district: string;
  community: string;
  training_location: string;
  field_assignment: string;
  responsible_trainer_staff_id: string | null;
  responsible_trainer_name: string;
  assignment_deadline: string | null;
  status: "active" | "completed" | "cancelled";
  notes: string;
  created_at: string;
};

export type ReportReview = {
  review_id: string;
  report_id: string;
  reviewer_staff_id: string | null;
  action: "reviewed" | "returned" | "consolidated";
  feedback: string;
  created_at: string;
};

export type MealLink = {
  link_id: string;
  record_type: "training" | "stories" | "issues" | "reports";
  record_id: string;
  meal_indicator_ref: string;
  programme_ref: string;
  notes: string;
  created_at: string;
};

export type AssignableTrainer = {
  staffId: string;
  name: string;
};

export type FieldTrainerContextValue = {
  staffId: string | null;
  staffName: string | null;
  coordinator: { staffId: string; name: string; email: string | null } | null;
  isNationalCoordinator: boolean;
  trainers: AssignableTrainer[];
};

/* --------------------------- Context hook ------------------------------ */
export function useFieldTrainerContext() {
  const getContext = useServerFn(getFieldTrainerContext);
  const [data, setData] = useState<FieldTrainerContextValue | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      const res = await getContext();
      setData(res);
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : "Could not load your field trainer context.");
    } finally {
      setLoading(false);
    }
  }, [getContext]);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, loading, error, reload: load };
}

/* --------------------------- Auth uid helper --------------------------- */
let cachedUid: string | null = null;
async function authUid(): Promise<string> {
  if (cachedUid) return cachedUid;
  const { data } = await supabase.auth.getUser();
  const uid = data.user?.id ?? null;
  if (!uid) throw new Error("Not authenticated.");
  cachedUid = uid;
  return uid;
}

// The generated Cloud types do not yet include the regional field trainer
// tables, so the generic helpers below operate on a permissively-typed client
// (matching the existing permissive-client pattern used elsewhere in the app).
type AnyClient = import("@supabase/supabase-js").SupabaseClient<any>;
export const db = supabase as unknown as AnyClient;

/* --------------------------- Record helpers ---------------------------- */
export function makeRef(prefix: string, staffId: string | null): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(Math.random() * 1e6)
    .toString(36)
    .toUpperCase()
    .padStart(4, "0");
  return `${prefix}-${staffId ? staffId.replace(/\s+/g, "").slice(0, 6) : "RFT"}-${stamp}-${rand}`;
}

export function formatDate(value: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Insert a new field record, stamping the owner + reference server-side. */
export async function insertRecord<T extends Record<string, unknown>>(
  table: string,
  row: T,
): Promise<T> {
  const uid = await authUid();
  const { data, error } = await db
    .from(table)
    .insert({ ...row, created_by: uid })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as T;
}

/** Update an existing field record (RLS restricts to the owner). */
export async function updateRecord<T extends Record<string, unknown>>(
  table: string,
  id: string,
  patch: T,
): Promise<T> {
  const { data, error } = await db
    .from(table)
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("record_id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as T;
}

/** Update a record keyed by a non-default id column (e.g. assignment_id). */
export async function updateRecordByKey<T extends Record<string, unknown>>(
  table: string,
  idCol: string,
  id: string,
  patch: T,
): Promise<T> {
  const { data, error } = await db
    .from(table)
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq(idCol, id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as T;
}

/** Delete a field record (RLS restricts to the owner / NC). */
export async function deleteRecord(table: string, id: string, idCol = "record_id"): Promise<void> {
  const { error } = await db.from(table).delete().eq(idCol, id);
  if (error) throw new Error(error.message);
}

/** Submits a saved draft record (status → submitted) with a timestamp. */
export function SubmitDraftButton({
  table,
  recordId,
  onDone,
}: {
  table: string;
  recordId: string;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await updateRecord(table, recordId, {
            status: "submitted",
            submitted_at: new Date().toISOString(),
          });
          toast.success("Record submitted.");
          onDone();
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not submit the record.");
        } finally {
          setBusy(false);
        }
      }}
      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline disabled:opacity-50"
    >
      <Send className="w-3.5 h-3.5" /> Submit
    </button>
  );
}

/** Generic per-trainer list loader. */
export function useRecords<T>(table: string, orderCol = "created_at") {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      const { data, error } = await db
        .from(table)
        .select("*")
        .order(orderCol, { ascending: false });
      if (error) throw new Error(error.message);
      setRows((data ?? []) as T[]);
    } catch (err) {
      setRows([]);
      setError(err instanceof Error ? err.message : "Could not load records.");
    } finally {
      setLoading(false);
    }
  }, [table, orderCol]);

  useEffect(() => {
    void load();
  }, [load]);

  return { rows, loading, error, reload: load, setRows };
}

/* ----------------------------- UI bits --------------------------------- */
export function StatCard({
  label,
  value,
  icon: Icon,
  onClick,
  accent = "bg-primary/10 text-primary",
}: {
  label: string;
  value: number | string;
  icon: LucideIcon;
  onClick?: () => void;
  accent?: string;
}) {
  const interactive = Boolean(onClick);
  return (
    <button
      type="button"
      disabled={!interactive}
      onClick={onClick}
      className={`w-full text-left rounded-xl border border-border bg-card p-4 flex items-center gap-3 transition ${
        interactive ? "hover:border-primary/50 hover:shadow-sm cursor-pointer" : "cursor-default"
      }`}
    >
      <span className={`shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${accent}`}>
        <Icon className="w-5 h-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-2xl font-bold text-foreground leading-none">{value}</span>
        <span className="block text-[11px] text-muted-foreground mt-1">{label}</span>
      </span>
    </button>
  );
}

export function Field({
  label,
  children,
  hint,
  required,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
  required?: boolean;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-[11px] font-semibold text-foreground">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </span>
      {children}
      {hint && <span className="block text-[10px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40";

export function StatusBadge({ status, map }: { status: string; map: Record<string, string> }) {
  const cls = map[status] ?? "bg-muted text-muted-foreground";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${cls}`}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center space-y-2">
      <Inbox className="w-8 h-8 mx-auto text-muted-foreground/60" />
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {hint && <p className="text-xs text-muted-foreground max-w-sm mx-auto">{hint}</p>}
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-5 space-y-3">
      <p className="text-sm font-semibold text-destructive">Records could not be loaded.</p>
      <p className="text-sm text-muted-foreground break-words">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <RefreshCw className="w-4 h-4" /> Try again
        </button>
      )}
    </div>
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center py-16 text-sm text-muted-foreground gap-2">
      <Loader2 className="w-4 h-4 animate-spin" /> {label}
    </div>
  );
}

export function AttachmentsList({ attachments }: { attachments: FileAttachment[] }) {
  if (!attachments?.length) return <span className="text-xs text-muted-foreground">None</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {attachments.map((att) => (
        <a
          key={att.id}
          href={att.dataUrl}
          download={att.name}
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-border bg-card text-[11px] text-foreground hover:border-primary/50"
          title={att.name}
        >
          <Paperclip className="w-3 h-3 text-muted-foreground" />
          <span className="max-w-[160px] truncate">{att.name}</span>
          <Download className="w-3 h-3 text-muted-foreground" />
        </a>
      ))}
    </div>
  );
}

/** Reusable modal shell. */
export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div
        className={`relative z-10 w-full ${wide ? "max-w-3xl" : "max-w-xl"} bg-card border border-border rounded-2xl shadow-xl my-6`}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h3 className="text-sm font-bold text-foreground">{title}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-4">{children}</div>
      </div>
    </div>
  );
}

export { PageHeader, FileUploader };

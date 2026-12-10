/**
 * VLC Programme Management — shared types, workspace loader, and evidence helpers.
 *
 * Records live in the vlc_* tables, protected by row-level security: VLC members
 * read, leads manage programmes and verify work, and owners update their own
 * activities and deliverables. Finance and MEAL links read existing records and
 * degrade to a visible warning when the viewer cannot access them.
 */
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { validateFile } from "../../../file-utils";

// Untyped access keeps this layer independent of type-generation timing.
export const db = supabase as any;

export const VLC_BUCKET = "emis-attachments";

export type ProgrammeStatus = "planned" | "active" | "on_hold" | "completed" | "cancelled";
export type ActivityStatus =
  "planned" | "in_progress" | "submitted" | "completed" | "delayed" | "cancelled";
export type DeliverableStatus = "pending" | "submitted" | "verified" | "rejected";
export type ReportStatus = "submitted" | "reviewed" | "returned";
export type ReportType =
  | "community_activity"
  | "training_session"
  | "programme_implementation"
  | "participant_engagement"
  | "challenge"
  | "achievement";

export interface Option<T extends string> {
  value: T;
  label: string;
}

export const PROGRAMME_STATUSES: Option<ProgrammeStatus>[] = [
  { value: "planned", label: "Planned" },
  { value: "active", label: "Active" },
  { value: "on_hold", label: "On hold" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export const ACTIVITY_STATUSES: Option<ActivityStatus>[] = [
  { value: "planned", label: "Planned" },
  { value: "in_progress", label: "In progress" },
  { value: "submitted", label: "Submitted for review" },
  { value: "completed", label: "Completed" },
  { value: "delayed", label: "Delayed" },
  { value: "cancelled", label: "Cancelled" },
];

/** Statuses an employee may set on their own activity. Completion is lead-verified. */
export const MEMBER_ACTIVITY_STATUSES: Option<ActivityStatus>[] = ACTIVITY_STATUSES.filter(
  (o) =>
    o.value === "planned" ||
    o.value === "in_progress" ||
    o.value === "submitted" ||
    o.value === "delayed",
);

export const DELIVERABLE_STATUSES: Option<DeliverableStatus>[] = [
  { value: "pending", label: "Pending" },
  { value: "submitted", label: "Submitted" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
];

export const REPORT_TYPES: Option<ReportType>[] = [
  { value: "community_activity", label: "Community activity" },
  { value: "training_session", label: "Training session" },
  { value: "programme_implementation", label: "Programme implementation" },
  { value: "participant_engagement", label: "Participant engagement" },
  { value: "challenge", label: "Challenge" },
  { value: "achievement", label: "Achievement" },
];

export const REPORT_STATUSES: Option<ReportStatus>[] = [
  { value: "submitted", label: "Submitted" },
  { value: "reviewed", label: "Reviewed" },
  { value: "returned", label: "Returned for correction" },
];

export const TRAINING_CATEGORIES = [
  "Community training",
  "Staff training",
  "Learner workshop",
  "Digital literacy",
  "Facilitator training",
  "Other",
];

export interface EvidenceFile {
  name: string;
  storagePath: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
}

export interface VlcStaffLite {
  staff_id: string;
  full_name: string;
  position: string;
  department_code: string | null;
}

export interface VlcProgramme {
  id: string;
  reference: string;
  kind: "programme" | "project";
  title: string;
  description: string | null;
  objectives: string | null;
  expected_outputs: string | null;
  responsible_staff_id: string | null;
  responsible_name: string | null;
  start_date: string | null;
  end_date: string | null;
  status: ProgrammeStatus;
  finance_reference: string | null;
  meal_reference: string | null;
  created_at: string;
}

export interface VlcActivity {
  id: string;
  reference: string;
  programme_id: string | null;
  title: string;
  description: string | null;
  expected_outcome: string | null;
  responsible_staff_id: string | null;
  responsible_name: string | null;
  supporting_team: string | null;
  start_date: string | null;
  due_date: string | null;
  completion_date: string | null;
  required_resources: string | null;
  expected_deliverables: string | null;
  status: ActivityStatus;
  progress: number;
  challenges: string | null;
  review_comment: string | null;
  progress_update_requested: boolean;
  progress_requested_at: string | null;
  finance_reference: string | null;
  meal_reference: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_by: string | null;
  created_at: string;
}

export interface VlcDeliverable {
  id: string;
  reference: string;
  activity_id: string | null;
  programme_id: string | null;
  title: string;
  description: string | null;
  due_date: string | null;
  status: DeliverableStatus;
  evidence: EvidenceFile[];
  evidence_note: string | null;
  owner_staff_id: string | null;
  owner_name: string | null;
  submitted_by_staff_id: string | null;
  submitted_at: string | null;
  review_comment: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_by: string | null;
  created_at: string;
}

export interface VlcFieldReport {
  id: string;
  reference: string;
  report_type: ReportType;
  title: string;
  reporting_date: string;
  location: string | null;
  activity_id: string | null;
  programme_id: string | null;
  summary: string | null;
  participants_count: number | null;
  achievements: string | null;
  challenges: string | null;
  evidence: EvidenceFile[];
  status: ReportStatus;
  review_comment: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  submitted_by_staff_id: string | null;
  submitted_by_name: string | null;
  created_by: string | null;
  created_at: string;
}

export interface VlcAttendee {
  name: string;
  attended: boolean;
}

export interface VlcTraining {
  id: string;
  reference: string;
  title: string;
  category: string;
  location: string | null;
  facilitator_name: string | null;
  training_date: string;
  activity_id: string | null;
  programme_id: string | null;
  attendees: VlcAttendee[];
  materials: EvidenceFile[];
  outcomes: string | null;
  evaluation_score: number | null;
  evaluation_notes: string | null;
  created_by: string | null;
  created_at: string;
}

export interface VlcFinanceLink {
  reference: string;
  title: string | null;
  amount: number | null;
  currency: string | null;
  status: string | null;
}

export interface VlcMealLink {
  code: string;
  name: string;
  unit: string | null;
  target: number | null;
  actual: number | null;
  project_code: string | null;
}

export interface VlcProgrammeWorkspace {
  me: { userId: string; staffId: string | null; name: string; isLead: boolean };
  staff: VlcStaffLite[];
  programmes: VlcProgramme[];
  activities: VlcActivity[];
  deliverables: VlcDeliverable[];
  fieldReports: VlcFieldReport[];
  trainings: VlcTraining[];
  finance: VlcFinanceLink[] | null;
  meal: VlcMealLink[] | null;
  warnings: string[];
}

/** Mirrors vlc_is_lead(): a VLC position containing "lead", excluding "Assistant ..." roles. */
export function isVlcLeadPosition(position: string | null | undefined): boolean {
  const p = (position ?? "").trim().toLowerCase();
  return p.includes("lead") && !p.startsWith("assistant");
}

export function errText(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) {
    const m = String((e as { message: unknown }).message ?? "");
    if (m) return m;
  }
  return "Something went wrong. Please try again.";
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isActivityDelayed(a: { status: ActivityStatus; due_date: string | null }): boolean {
  if (a.status === "delayed") return true;
  if (a.status === "completed" || a.status === "cancelled") return false;
  return Boolean(a.due_date && a.due_date < todayIso());
}

export function clampProgress(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, Math.round(n)));
}

export function pct(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((part / whole) * 100) : null;
}

export function labelOf<T extends string>(
  list: Option<T>[],
  value: string | null | undefined,
): string {
  if (!value) return "—";
  return list.find((o) => o.value === value)?.label ?? value;
}

export function asArray<T>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

export async function loadVlcProgrammeWorkspace(): Promise<VlcProgrammeWorkspace> {
  const { data: authData, error: authErr } = await supabase.auth.getUser();
  if (authErr) throw authErr;
  const userId = authData.user?.id ?? null;
  if (!userId) throw new Error("You are not signed in.");

  const { data: binding, error: bindErr } = await db
    .from("emis_staff_auth_bindings")
    .select("staff_id")
    .eq("auth_user_id", userId)
    .eq("is_active", true)
    .maybeSingle();
  if (bindErr) throw bindErr;

  const [staffRes, progRes, actRes, delRes, frRes, trRes] = await Promise.all([
    db
      .from("emis_staff")
      .select("staff_id, full_name, position, department_code")
      .ilike("department_code", "VLC%")
      .eq("status", "active")
      .order("full_name"),
    db.from("vlc_programmes").select("*").order("created_at", { ascending: false }),
    db.from("vlc_activities").select("*").order("created_at", { ascending: false }),
    db.from("vlc_deliverables").select("*").order("created_at", { ascending: false }),
    db.from("vlc_field_reports").select("*").order("created_at", { ascending: false }),
    db.from("vlc_trainings").select("*").order("training_date", { ascending: false }),
  ]);
  for (const r of [staffRes, progRes, actRes, delRes, frRes, trRes]) {
    if (r.error) throw r.error;
  }

  const staff = (staffRes.data ?? []) as VlcStaffLite[];
  const bindingStaffId = (binding?.staff_id as string | undefined) ?? null;
  const mine = bindingStaffId ? staff.find((s) => s.staff_id === bindingStaffId) : undefined;

  const warnings: string[] = [];

  let finance: VlcFinanceLink[] | null = null;
  const finRes = await db
    .from("emis_cross_dept_requests")
    .select("reference, title, amount, currency, status")
    .order("created_at", { ascending: false })
    .limit(500);
  if (finRes.error)
    warnings.push(`Finance requisitions could not be loaded: ${errText(finRes.error)}`);
  else finance = (finRes.data ?? []) as VlcFinanceLink[];

  let meal: VlcMealLink[] | null = null;
  const mealRes = await db
    .from("meal_indicators")
    .select("code, name, unit, target, actual, project_code")
    .order("code")
    .limit(500);
  if (mealRes.error)
    warnings.push(`MEAL indicators could not be loaded: ${errText(mealRes.error)}`);
  else meal = (mealRes.data ?? []) as VlcMealLink[];

  return {
    me: {
      userId,
      staffId: mine?.staff_id ?? null,
      name: mine?.full_name ?? "",
      isLead: mine ? isVlcLeadPosition(mine.position) : false,
    },
    staff,
    programmes: (progRes.data ?? []) as VlcProgramme[],
    activities: (actRes.data ?? []) as VlcActivity[],
    deliverables: ((delRes.data ?? []) as any[]).map((d) => ({
      ...d,
      evidence: asArray<EvidenceFile>(d.evidence),
    })) as VlcDeliverable[],
    fieldReports: ((frRes.data ?? []) as any[]).map((r) => ({
      ...r,
      evidence: asArray<EvidenceFile>(r.evidence),
    })) as VlcFieldReport[],
    trainings: ((trRes.data ?? []) as any[]).map((t) => ({
      ...t,
      attendees: asArray<VlcAttendee>(t.attendees),
      materials: asArray<EvidenceFile>(t.materials),
    })) as VlcTraining[],
    finance,
    meal,
    warnings,
  };
}

/** Loads the programme workspace once, when a programme view is first opened. */
export function useVlcProgrammeWorkspace(enabled: boolean) {
  const [ws, setWs] = useState<VlcProgrammeWorkspace | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError(null);
      setWs(await loadVlcProgrammeWorkspace());
    } catch (e) {
      setError(errText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled && !ws && !loading && !error) void load();
  }, [enabled, ws, loading, error, load]);

  return { ws, error, loading, reload: load };
}

/** Uploads one file to the restricted attachments bucket under the signed-in user's folder. */
export async function uploadVlcEvidence(file: File, folder: string): Promise<EvidenceFile> {
  const check = validateFile(file);
  if (!check.ok) throw new Error(check.error ?? "This file cannot be uploaded.");
  const { data: authData, error: authErr } = await supabase.auth.getUser();
  if (authErr) throw authErr;
  const uid = authData.user?.id;
  if (!uid) throw new Error("You are not signed in.");

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  const path = `${uid}/vlc/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
  const { error } = await supabase.storage.from(VLC_BUCKET).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type || "application/octet-stream",
  });
  if (error) throw error;

  return {
    name: file.name,
    storagePath: path,
    size: file.size,
    mimeType: file.type || "application/octet-stream",
    uploadedAt: new Date().toISOString(),
  };
}

export async function openVlcEvidence(ev: EvidenceFile): Promise<void> {
  const { data, error } = await supabase.storage
    .from(VLC_BUCKET)
    .createSignedUrl(ev.storagePath, 300);
  if (error || !data?.signedUrl) throw new Error(error?.message ?? "Could not open this file.");
  window.open(data.signedUrl, "_blank", "noopener");
}

/**
 * Shared helpers for the expanded HR People (employee lifecycle) components.
 * All data is read from / written to the live Cloud database via the browser
 * client — no localStorage. Reuses the existing emis_staff table and the
 * new public.emis_* lifecycle tables added by the HR workspace expansion
 * migration.
 */
import { supabase } from "@/integrations/supabase/client";
import { fmtDate, inputCls, labelCls, errorMsg, type HRStaffRow } from "./hrShared";

export { fmtDate, inputCls, labelCls, errorMsg };
export type { HRStaffRow };

export interface ContractRow {
  id: string;
  staff_id: string;
  contract_number: string;
  contract_type: string;
  start_date: string;
  end_date: string | null;
  status: string;
  document_url: string | null;
  document_name: string | null;
  renewed_from_id: string | null;
  notes: string;
  created_at: string;
}

export interface EntitlementRow {
  id: string;
  staff_id: string;
  category: string;
  annual_entitlement_days: number;
  accrual_start: string | null;
  notes: string;
}

export interface AppraisalRow {
  id: string;
  staff_id: string;
  period_label: string;
  period_start: string;
  period_end: string;
  status: string;
  supervisor_id: string | null;
  objectives: any[];
  achievements: string;
  evaluation: string;
  supervisor_feedback: string;
  improvement_areas: string;
  development_objectives: any[];
  rating: string | null;
  created_at: string;
}

export interface OnboardingRow {
  id: string;
  staff_id: string;
  stage: string;
  recruitment_date: string | null;
  appointment_date: string | null;
  documentation_date: string | null;
  orientation_date: string | null;
  department_assignment_date: string | null;
  supervisor_assignment_date: string | null;
  completion_date: string | null;
  notes: string;
  status: string;
  created_at: string;
}

export interface ExitRow {
  id: string;
  staff_id: string;
  exit_type: string;
  submission_date: string;
  last_working_date: string | null;
  reason: string;
  exit_interview: any;
  asset_clearance_status: string;
  outstanding_responsibilities: string;
  final_clearance_status: string;
  final_clearance_date: string | null;
}

export interface TrainingProgrammeRow {
  id: string;
  title: string;
  description: string;
  start_date: string | null;
  end_date: string | null;
  status: string;
}

export interface TrainingRecordRow {
  id: string;
  staff_id: string;
  programme_id: string;
  attendance_status: string;
  certificate_url: string | null;
  certificate_name: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface DevelopmentPlanRow {
  id: string;
  staff_id: string;
  objectives: any[];
}

export interface VacancyRow {
  id: string;
  title: string;
  department_code: string | null;
  description: string;
  status: string;
  opening_date: string;
  closing_date: string | null;
}

export interface JobApplicationRow {
  id: string;
  vacancy_id: string;
  applicant_name: string;
  email: string | null;
  phone: string | null;
  profile: any;
  status: string;
  applied_at: string;
}

export interface JobInterviewRow {
  id: string;
  application_id: string;
  scheduled_at: string | null;
  assessment: string;
  outcome: string;
}

export const ONBOARDING_STAGES = [
  "recruitment",
  "appointment",
  "documentation",
  "orientation",
  "department_assignment",
  "supervisor_assignment",
  "completed",
] as const;

export const LEAVE_CATEGORIES = [
  "Annual Leave",
  "Sick Leave",
  "Compassionate",
  "Maternity/Paternity",
  "Study Leave",
  "Other",
];

export const CONTRACT_TYPES = [
  "Permanent",
  "Fixed-term",
  "Consultancy",
  "Internship",
  "Probation",
  "Casual",
];

export const APPRAISAL_STATUS = ["draft", "objectives_set", "in_review", "completed", "returned"];

export const RATING_OPTIONS = [
  "Outstanding",
  "Exceeds Expectations",
  "Meets Expectations",
  "Needs Improvement",
  "Unsatisfactory",
];

/** Count approved leave days for a staff member + category in a given year. */
export async function approvedLeaveDays(
  staffId: string,
  category: string | null,
  year: number,
): Promise<number> {
  let q = supabase
    .from("emis_leave_requests")
    .select("start_date,end_date")
    .eq("staff_id", staffId)
    .eq("status", "approved");
  if (category) q = q.eq("category", category);
  const { data, error } = await q;
  if (error || !data) return 0;
  let total = 0;
  for (const r of data as { start_date: string; end_date: string }[]) {
    const s = new Date(r.start_date);
    const e = new Date(r.end_date);
    for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
      if (d.getFullYear() === year) total += 1;
    }
  }
  return total;
}

/** Days between two dates inclusive (handles null end). */
export function daysInclusive(start: string, end: string | null): number {
  if (!start || !end) return 0;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (e < s) return 0;
  return Math.round((e - s) / 86400000) + 1;
}

/** Days until a date (negative if past). */
export function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - today.getTime()) / 86400000);
}

/** Pretty label for a snake_case stage/status. */
export function prettyLabel(s: string): string {
  return s
    .split(/[_\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
export type Staff = {
  id: string;
  name: string;
  position: string;
  department: string;
  departmentName: string;
  managed: boolean;
  customize: boolean;
  export: boolean;
};
export type HRDocument = {
  id: string;
  staff_id: string;
  title: string;
  version: number;
  filename: string;
  created_at: string;
};
export type Activity = {
  id: string;
  staff_id: string;
  kind: string;
  note: string;
  document_id: string | null;
  due: string | null;
  completed_at: string | null;
  created_at: string;
};
export type Leave = {
  leave_id: string;
  staff_id: string;
  name: string;
  department: string;
  category: string;
  start_date: string;
  end_date: string;
  status: string;
  employee_note: string;
  feedback: string;
  history: {
    event_id: number;
    actor: string;
    action: string;
    created_at: string;
    feedback: string;
  }[];
  approver: string | null;
  canDecide: boolean | null;
};
export type Question = { type: "text" | "date" | "number"; label: string; required: boolean };
export type HRForm = {
  id: string;
  title: string;
  department: string;
  questions: Question[];
  review: boolean;
};
export interface Workspace {
  actor: string;
  department: string;
  submitLeave: boolean;
  staff: Staff[];
  approvers: { department_code: string; staff_id: string; full_name: string }[];
  documents: HRDocument[];
  activities: Activity[];
  leaves: Leave[];
  balances: { staff_id: string; category: string; remaining: number }[];
  attendance: { staff_id: string; attendance_date: string; record_type: string }[];
  forms: HRForm[];
  responses: {
    id: string;
    form_id: string;
    staff_id: string;
    answers: string[];
    created_at: string;
    reviewed_at: string | null;
  }[];
  hrRequests: {
    id: string;
    staff_id: string;
    request_type: string;
    subject: string;
    status: string;
    feedback: string;
    created_at: string;
  }[];
}
export async function loadWorkspace() {
  const { data, error } = await (supabase.rpc as any)("emis_hr_workspace");
  if (error) throw error;
  return data as unknown as Workspace;
}
export type Save = (action: string, data: Record<string, Json>) => Promise<boolean>;
export interface PanelProps {
  data: Workspace;
  save: Save;
}
export const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
export const attendanceLabels: Record<string, string> = {
  present: "Present",
  remote: "Remote",
  field: "Field work",
  absence_recorded: "Absent",
};
export function attendanceStatus(data: Workspace, id: string, date: string) {
  if (
    data.leaves.some(
      (l) =>
        l.staff_id === id && l.status === "approved" && l.start_date <= date && l.end_date >= date,
    )
  )
    return "Approved leave";
  const record = data.attendance.find((a) => a.staff_id === id && a.attendance_date === date);
  return record ? (attendanceLabels[record.record_type] ?? record.record_type) : "Missing";
}
export const field = "block w-full rounded-md border border-input bg-background p-2 text-sm";
export const row = "space-y-2 rounded-lg border border-border p-3";
export const departments = (staff: Staff[]) =>
  Array.from(
    new Map(staff.filter((s) => s.department).map((s) => [s.department, s.departmentName])),
  );
export const errorMessage = (err: unknown) =>
  typeof err === "object" && err && "message" in err
    ? String(err.message)
    : "The request failed. Try again.";
export async function downloadDocument(id: string) {
  const { data, error } = await (supabase.rpc as any)("emis_hr_document", { p_id: id });
  if (error) throw error;
  if (!data) throw new Error("Document unavailable.");
  const file = data as { filename: string; content: string };
  const bytes = Uint8Array.from(atob(file.content), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/octet-stream" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = file.filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

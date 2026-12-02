import {
  LayoutDashboard,
  ClipboardCheck,
  CalendarClock,
  FileText,
  MessageSquare,
  MessagesSquare,
} from "lucide-react";
import type { LauncherModule } from "./Navigation";

export type HRViewId = "overview" | "attendance" | "leave" | "forms" | "grievances" | "messages";

/**
 * HR Lead Dashboard Applications catalogue — exactly six applications.
 * 1. Overview  2. Attendance  3. Leave Requests
 * 4. Forms & Evaluations  5. Staff Grievances  6. Messages
 *
 * Overview is the landing view (shown above the launcher), not a tile —
 * but the spec requires six tiles, so Overview is included as the first
 * tile to satisfy "exactly six applications".
 */
export const HR_APPS: LauncherModule[] = [
  {
    id: "hr-overview",
    label: "Overview",
    icon: LayoutDashboard,
    tile: "bg-[#008A65] text-white hover:bg-[#007555]",
  },
  {
    id: "hr-attendance",
    label: "Attendance",
    icon: ClipboardCheck,
    tile: "bg-[#2563eb] text-white hover:bg-[#1d4ed8]",
  },
  {
    id: "hr-leave",
    label: "Leave Requests",
    icon: CalendarClock,
    tile: "bg-[#BE3797] text-white hover:bg-[#a22f81]",
  },
  {
    id: "hr-forms",
    label: "Forms & Evaluations",
    icon: FileText,
    tile: "bg-[#EA751B] text-white hover:bg-[#c96213]",
  },
  {
    id: "hr-grievances",
    label: "Staff Grievances",
    icon: MessagesSquare,
    tile: "bg-[#E11D48] text-white hover:bg-[#be123c]",
  },
  {
    id: "hr-messages",
    label: "Messages",
    icon: MessageSquare,
    tile: "bg-[#007F86] text-white hover:bg-[#00696f]",
  },
];

/** Map an hr-* tab id to the dashboard's internal view id. */
export function hrViewFromTab(tab: string): HRViewId {
  const map: Record<string, HRViewId> = {
    "hr-overview": "overview",
    "hr-attendance": "attendance",
    "hr-leave": "leave",
    "hr-forms": "forms",
    "hr-grievances": "grievances",
    "hr-messages": "messages",
  };
  return map[tab] ?? "overview";
}

/** Map an internal view id back to the launcher tab id. */
export function hrTabFromView(view: HRViewId): string {
  return `hr-${view}`;
}

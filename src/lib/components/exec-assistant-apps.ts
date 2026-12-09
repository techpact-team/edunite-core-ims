import {
  LayoutDashboard,
  Inbox,
  CalendarDays,
  Send,
  ListTodo,
  MessageSquare,
} from "lucide-react";
import type { LauncherModule } from "./Navigation";

/**
 * FARM STEW Executive Assistant Dashboard — exactly six applications per the
 * Executive Assistant spec:
 *   1. Overview            — summary of pending work and communications
 *   2. Incoming Reports    — departmental reports addressed to the Assistant
 *   3. Meeting Minutes     — receive, organize and forward meeting minutes
 *   4. Executive Briefings — prepare and submit consolidated info to the ED
 *   5. Tasks & Follow-ups  — assigned coordination tasks and follow-ups
 *   6. Messages            — private two-way messaging with authorized staff
 *
 * The Overview is the landing view (shown above the launcher), not a tile.
 */
export type EaViewId = "overview" | "reports" | "minutes" | "briefings" | "tasks" | "messages";

export const EA_APPS: LauncherModule[] = [
  {
    id: "pa-overview",
    label: "Overview",
    icon: LayoutDashboard,
    tile: "bg-[#008A65] text-white hover:bg-[#007555]",
  },
  {
    id: "pa-reports",
    label: "Incoming Reports",
    icon: Inbox,
    tile: "bg-[#2696C2] text-white hover:bg-[#1f7ca1]",
  },
  {
    id: "pa-minutes",
    label: "Meeting Minutes",
    icon: CalendarDays,
    tile: "bg-[#BE3797] text-white hover:bg-[#a22f81]",
  },
  {
    id: "pa-briefings",
    label: "Executive Briefings",
    icon: Send,
    tile: "bg-[#EA751B] text-white hover:bg-[#c96213]",
  },
  {
    id: "pa-tasks",
    label: "Tasks & Follow-ups",
    icon: ListTodo,
    tile: "bg-[#007F86] text-white hover:bg-[#00696f]",
  },
  {
    id: "pa-messages",
    label: "Messages",
    icon: MessageSquare,
    tile: "bg-[#7c3aed] text-white hover:bg-[#6d28d9]",
  },
];

/** Overview tile shown as the first launcher entry (landing view). */
export const EA_OVERVIEW_APP: LauncherModule = {
  id: "pa-overview",
  label: "Overview",
  icon: LayoutDashboard,
  tile: "bg-[#008A65] text-white hover:bg-[#007555]",
};

/** Map a pa-* tab id (or the legacy pa-dashboard alias) to the internal view. */
export function eaViewFromTab(tab: string): EaViewId {
  const map: Record<string, EaViewId> = {
    "pa-dashboard": "overview",
    "pa-overview": "overview",
    "pa-reports": "reports",
    "pa-minutes": "minutes",
    "pa-briefings": "briefings",
    "pa-tasks": "tasks",
    "pa-messages": "messages",
  };
  return map[tab] ?? "overview";
}

/** Map an internal view id back to the launcher tab id. */
export function eaTabFromView(view: EaViewId): string {
  const map: Record<EaViewId, string> = {
    overview: "pa-overview",
    reports: "pa-reports",
    minutes: "pa-minutes",
    briefings: "pa-briefings",
    tasks: "pa-tasks",
    messages: "pa-messages",
  };
  return map[view];
}

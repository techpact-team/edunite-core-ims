import { LayoutDashboard, Inbox, MessageSquare, Send, Briefcase, Target } from "lucide-react";
import type { LauncherModule } from "./Navigation";

/**
 * MEAL Lead Dashboard Applications catalogue — four reporting applications
 * plus a landing Overview and the expanded Programme Management workspace.
 *   1. Data Collection    — receive & organize information from Departmental Leads
 *   2. Lead Messages      — request information & communicate with Departmental Leads
 *   3. Executive Reports  — submit consolidated MEAL reports to the Executive Lead
 *   4. FARM STEW Executive Assistant — submit reports to the authorized assistant
 *   5. Programme Mgmt      — results framework, indicators, beneficiaries, etc.
 */
export type MealViewId =
  | "overview"
  | "data"
  | "messages"
  | "exec"
  | "assistant"
  | "programme";

export const MEAL_APPS: LauncherModule[] = [
  {
    id: "meal-data",
    label: "Data Collection",
    icon: Inbox,
    tile: "bg-[#2696C2] text-white hover:bg-[#1f7aa0]",
  },
  {
    id: "meal-messages",
    label: "Lead Messages",
    icon: MessageSquare,
    tile: "bg-[#BE3797] text-white hover:bg-[#a22f81]",
  },
  {
    id: "meal-exec",
    label: "Executive Reports",
    icon: Send,
    tile: "bg-[#EA751B] text-white hover:bg-[#c96213]",
  },
  {
    id: "meal-assistant",
    label: "FARM STEW Assistant",
    icon: Briefcase,
    tile: "bg-[#008A65] text-white hover:bg-[#007555]",
  },
  {
    id: "meal-programme",
    label: "Programme Mgmt",
    icon: Target,
    tile: "bg-[#7c3aed] text-white hover:bg-[#6d28d9]",
  },
];

/** Overview tile shown as the first launcher entry (landing view). */
export const MEAL_OVERVIEW_APP: LauncherModule = {
  id: "meal-overview",
  label: "Overview",
  icon: LayoutDashboard,
  tile: "bg-[#008A65] text-white hover:bg-[#007555]",
};

export const MEAL_ALL_APPS: LauncherModule[] = [MEAL_OVERVIEW_APP, ...MEAL_APPS];

/** Map a meal-* tab id to the dashboard's internal view id. */
export function mealViewFromTab(tab: string): MealViewId {
  const map: Record<string, MealViewId> = {
    "meal-overview": "overview",
    "meal-data": "data",
    "meal-messages": "messages",
    "meal-exec": "exec",
    "meal-assistant": "assistant",
    "meal-programme": "programme",
  };
  return map[tab] ?? "overview";
}

/** Map an internal view id back to the launcher tab id. */
export function mealTabFromView(view: MealViewId): string {
  const map: Record<MealViewId, string> = {
    overview: "meal-overview",
    data: "meal-data",
    messages: "meal-messages",
    exec: "meal-exec",
    assistant: "meal-assistant",
    programme: "meal-programme",
  };
  return map[view];
}

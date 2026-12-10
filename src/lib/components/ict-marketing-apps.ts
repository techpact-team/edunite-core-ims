import { LayoutDashboard, Users, ListTodo } from "lucide-react";
import type { LauncherModule } from "./Navigation";

/**
 * ICT & Marketing Lead Dashboard applications.
 * 1. Overview  2. Team  3. Team Tasks
 */
export type IctViewId = "overview" | "team" | "tasks";

export const ICT_APPS: LauncherModule[] = [
  {
    id: "ict-overview",
    label: "Overview",
    icon: LayoutDashboard,
    tile: "bg-[#008A65] text-white hover:bg-[#007555]",
  },
  {
    id: "ict-team",
    label: "Team",
    icon: Users,
    tile: "bg-[#2696C2] text-white hover:bg-[#1f7aa0]",
  },
  {
    id: "ict-tasks",
    label: "Team Tasks",
    icon: ListTodo,
    tile: "bg-[#7c3aed] text-white hover:bg-[#6d28d9]",
  },
];

/** Map an ict-* tab id to the dashboard's internal view id. */
export function ictViewFromTab(tab: string): IctViewId {
  const map: Record<string, IctViewId> = {
    "ict-overview": "overview",
    "ict-team": "team",
    "ict-tasks": "tasks",
  };
  return map[tab] ?? "overview";
}

/** Map an internal view id back to the launcher tab id. */
export function ictTabFromView(view: IctViewId): string {
  return `ict-${view}`;
}

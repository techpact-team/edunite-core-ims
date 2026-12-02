import {
  LayoutDashboard,
  ListTodo,
  QrCode,
  Wallet,
  CalendarClock,
  FileText,
  BookOpen,
} from "lucide-react";
import type { LauncherModule } from "./Navigation";

/**
 * VLC Lead Dashboard Applications catalogue — exactly seven applications.
 * 1. Overview  2. Team Tasks  3. My Attendance  4. Finance Requests
 * 5. Leave Requests  6. Task Reports  7. Policies
 */
export type VlcViewId =
  | "overview"
  | "tasks"
  | "attendance"
  | "finance"
  | "leave"
  | "reports"
  | "policies";

export const VLC_APPS: LauncherModule[] = [
  {
    id: "vlc-overview",
    label: "Overview",
    icon: LayoutDashboard,
    tile: "bg-[#008A65] text-white hover:bg-[#007555]",
  },
  {
    id: "vlc-tasks",
    label: "Team Tasks",
    icon: ListTodo,
    tile: "bg-[#2696C2] text-white hover:bg-[#1f7aa0]",
  },
  {
    id: "vlc-attendance",
    label: "My Attendance",
    icon: QrCode,
    tile: "bg-[#6366f1] text-white hover:bg-[#4f5bd5]",
  },
  {
    id: "vlc-finance",
    label: "Finance Requests",
    icon: Wallet,
    tile: "bg-[#BE3797] text-white hover:bg-[#a22f81]",
  },
  {
    id: "vlc-leave",
    label: "Leave Requests",
    icon: CalendarClock,
    tile: "bg-[#EA751B] text-white hover:bg-[#c96213]",
  },
  {
    id: "vlc-reports",
    label: "Task Reports",
    icon: FileText,
    tile: "bg-[#7c3aed] text-white hover:bg-[#6d28d9]",
  },
  {
    id: "vlc-policies",
    label: "Policies",
    icon: BookOpen,
    tile: "bg-[#475569] text-white hover:bg-[#3b4750]",
  },
];

/** Map a vlc-* tab id to the dashboard's internal view id. */
export function vlcViewFromTab(tab: string): VlcViewId {
  const map: Record<string, VlcViewId> = {
    "vlc-overview": "overview",
    "vlc-tasks": "tasks",
    "vlc-attendance": "attendance",
    "vlc-finance": "finance",
    "vlc-leave": "leave",
    "vlc-reports": "reports",
    "vlc-policies": "policies",
  };
  return map[tab] ?? "overview";
}

/** Map an internal view id back to the launcher tab id. */
export function vlcTabFromView(view: VlcViewId): string {
  return `vlc-${view}`;
}
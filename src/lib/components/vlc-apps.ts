import {
  LayoutDashboard,
  ListTodo,
  QrCode,
  Wallet,
  CalendarClock,
  FileText,
  BookOpen,
  ClipboardList,
} from "lucide-react";
import type { LauncherModule } from "./Navigation";

/**
 * VLC Lead Dashboard Applications catalogue.
 * 1. Overview  2. Team Tasks  3. Programmes & Plans  4. My Attendance
 * 5. Finance Requests  6. Leave Requests  7. Task Reports  8. Policies
 */
export type VlcViewId =
  | "overview"
  | "tasks"
  | "programmes"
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
    id: "vlc-programmes",
    label: "Programmes & Plans",
    icon: ClipboardList,
    tile: "bg-[#0E7C86] text-white hover:bg-[#0b666e]",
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

const TAB_TO_VIEW: Record<string, VlcViewId> = {
  "vlc-overview": "overview",
  "vlc-tasks": "tasks",
  "vlc-programmes": "programmes",
  "vlc-attendance": "attendance",
  "vlc-finance": "finance",
  "vlc-leave": "leave",
  "vlc-reports": "reports",
  "vlc-policies": "policies",
};

/** Map a vlc-* tab id to the dashboard's internal view id. */
export function vlcViewFromTab(tab: string): VlcViewId {
  return TAB_TO_VIEW[tab] ?? "overview";
}

/** Map the dashboard's internal view id back to its vlc-* tab id. */
export function vlcTabFromView(view: VlcViewId): string {
  const entry = Object.entries(TAB_TO_VIEW).find(([, v]) => v === view);
  return entry ? entry[0] : "vlc-overview";
}

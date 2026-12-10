import {
  LayoutDashboard,
  ClipboardCheck,
  CalendarClock,
  FileText,
  MessageSquare,
  MessagesSquare,
  Users,
  GraduationCap,
  UserPlus,
  LogOut,
  Target,
  Briefcase,
} from "lucide-react";
import type { LauncherModule } from "./Navigation";

export type HRViewId =
  | "overview"
  | "attendance"
  | "leave"
  | "forms"
  | "grievances"
  | "messages"
  | "employees"
  | "leave-balances"
  | "performance"
  | "onboarding"
  | "exit"
  | "training"
  | "recruitment";

/**
 * HR Lead Dashboard Applications catalogue. The original six applications
 * (Overview, Attendance, Leave Requests, Forms & Evaluations, Staff
 * Grievances, Messages) are preserved; the expanded employee-lifecycle
 * applications follow.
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
  // --- Expanded employee-lifecycle applications ---
  {
    id: "hr-employees",
    label: "Employee Records",
    icon: Users,
    tile: "bg-[#4f46e5] text-white hover:bg-[#4338ca]",
  },
  {
    id: "hr-leave-balances",
    label: "Leave Balances",
    icon: CalendarClock,
    tile: "bg-[#0d9488] text-white hover:bg-[#0f766e]",
  },
  {
    id: "hr-performance",
    label: "Performance",
    icon: Target,
    tile: "bg-[#7c3aed] text-white hover:bg-[#6d28d9]",
  },
  {
    id: "hr-onboarding",
    label: "Onboarding",
    icon: UserPlus,
    tile: "bg-[#0891b2] text-white hover:bg-[#0e7490]",
  },
  {
    id: "hr-exit",
    label: "Exit Management",
    icon: LogOut,
    tile: "bg-[#b45309] text-white hover:bg-[#92400e]",
  },
  {
    id: "hr-training",
    label: "Training",
    icon: GraduationCap,
    tile: "bg-[#db2777] text-white hover:bg-[#be185d]",
  },
  {
    id: "hr-recruitment",
    label: "Recruitment",
    icon: Briefcase,
    tile: "bg-[#2563eb] text-white hover:bg-[#1d4ed8]",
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
    "hr-employees": "employees",
    "hr-leave-balances": "leave-balances",
    "hr-performance": "performance",
    "hr-onboarding": "onboarding",
    "hr-exit": "exit",
    "hr-training": "training",
    "hr-recruitment": "recruitment",
  };
  return map[tab] ?? "overview";
}

/** Map an internal view id back to the launcher tab id. */
export function hrTabFromView(view: HRViewId): string {
  return `hr-${view}`;
}

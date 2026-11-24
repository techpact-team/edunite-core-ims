import {
  LayoutDashboard,
  Users,
  FileText,
  ListTodo,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import type { LauncherModule } from "./Navigation";

export type ExecutiveViewId =
  | "overview"
  | "leads"
  | "reports"
  | "tasks"
  | "escalations"
  | "org_reports";

/**
 * Executive Lead Applications catalogue for the Cube Launcher.
 * Exactly six functional application tiles matching the executive management sections:
 * 1. Overview                 — LayoutDashboard (Green)
 * 2. Department Leads         — Users           (Blue)
 * 3. Reports & Submissions    — FileText        (Purple / Magenta)
 * 4. Executive Tasks          — ListTodo        (Orange)
 * 5. Escalations & Decisions  — ShieldAlert     (Red / Rose)
 * 6. Organizational Reports   — TrendingUp      (Teal / Deep Green)
 */
export const EXEC_APPS: LauncherModule[] = [
  {
    id: "exec-overview",
    label: "Overview",
    icon: LayoutDashboard,
    tile: "bg-[#008A65] text-white hover:bg-[#007555]",
  },
  {
    id: "exec-leads",
    label: "Department Leads",
    icon: Users,
    tile: "bg-[#2696C2] text-white hover:bg-[#1f7ca1]",
  },
  {
    id: "exec-reports",
    label: "Reports & Submissions",
    icon: FileText,
    tile: "bg-[#BE3797] text-white hover:bg-[#a22f81]",
  },
  {
    id: "exec-tasks",
    label: "Executive Tasks",
    icon: ListTodo,
    tile: "bg-[#EA751B] text-white hover:bg-[#c96213]",
  },
  {
    id: "exec-escalations",
    label: "Escalations & Decisions",
    icon: ShieldAlert,
    tile: "bg-[#E11D48] text-white hover:bg-[#be123c]",
  },
  {
    id: "exec-org-reports",
    label: "Organizational Reports",
    icon: TrendingUp,
    tile: "bg-[#007F86] text-white hover:bg-[#00696f]",
  },
];

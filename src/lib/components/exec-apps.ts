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
 * Executive Lead Applications catalogue for the Application Launcher.
 * Strictly aligned with the six Executive Lead views:
 * 1. Overview
 * 2. Department Leads
 * 3. Reports & Submissions
 * 4. Executive Tasks
 * 5. Escalations & Decisions
 * 6. Organizational Reports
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

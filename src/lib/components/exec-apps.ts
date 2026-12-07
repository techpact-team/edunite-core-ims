import {
  LayoutDashboard,
  Users,
  FileText,
  ClipboardCheck,
  CheckCircle2,
  ListTodo,
  AlertTriangle,
} from "lucide-react";
import type { LauncherModule } from "./Navigation";

export type ExecutiveViewId =
  | "overview"
  | "leads"
  | "lead-reports"
  | "pending-reviews"
  | "reviewed-reports"
  | "tasks"
  | "overdue-tasks";

/**
 * Executive Director Applications catalogue for the Application Launcher.
 * Strictly six applications per the Executive Director Dashboard spec:
 * 1. Department Leads
 * 2. Department Lead Reports
 * 3. Pending Review Reports
 * 4. Reviewed Reports
 * 5. Task Assignment
 * 6. Overdue Tasks Assigned to Leads (No Report)
 *
 * The Overview is the landing page (shown above the launcher), not a tile.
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
    id: "exec-lead-reports",
    label: "Department Lead Reports",
    icon: FileText,
    tile: "bg-[#BE3797] text-white hover:bg-[#a22f81]",
  },
  {
    id: "exec-pending-reviews",
    label: "Pending Review Reports",
    icon: ClipboardCheck,
    tile: "bg-[#EA751B] text-white hover:bg-[#c96213]",
  },
  {
    id: "exec-reviewed-reports",
    label: "Reviewed Reports",
    icon: CheckCircle2,
    tile: "bg-[#008A65] text-white hover:bg-[#007555]",
  },
  {
    id: "exec-tasks",
    label: "Task Assignment",
    icon: ListTodo,
    tile: "bg-[#007F86] text-white hover:bg-[#00696f]",
  },
  {
    id: "exec-overdue-tasks",
    label: "Overdue Tasks",
    icon: AlertTriangle,
    tile: "bg-[#E11D48] text-white hover:bg-[#be123c]",
  },
];

/** Overview tile shown as the first launcher entry (landing view). */
export const EXEC_OVERVIEW_APP: LauncherModule = {
  id: "exec-overview",
  label: "Overview",
  icon: LayoutDashboard,
  tile: "bg-[#008A65] text-white hover:bg-[#007555]",
};

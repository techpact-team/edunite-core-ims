import {
  LayoutDashboard,
  Users,
  FileText,
  ListTodo,
  ShieldAlert,
  TrendingUp,
  Wallet,
  ShoppingCart,
  UsersRound,
} from "lucide-react";
import type { LauncherModule } from "./Navigation";

export type ExecutiveViewId =
  | "overview"
  | "leads"
  | "reports"
  | "tasks"
  | "escalations"
  | "org_reports"
  | "finance"
  | "procurement"
  | "personnel";

/**
 * Executive Lead Applications catalogue for the Cube Launcher.
 * Nine functional application tiles — the six executive management sections
 * plus three cross-organisational decision panels (Finance, Procurement,
 * Personnel) that the Executive Lead, who oversees the whole organisation,
 * uses to authorise and direct operational activity:
 * 1. Overview                 — LayoutDashboard (Green)
 * 2. Department Leads         — Users           (Blue)
 * 3. Reports & Submissions    — FileText        (Purple / Magenta)
 * 4. Executive Tasks          — ListTodo        (Orange)
 * 5. Escalations & Decisions  — ShieldAlert     (Red / Rose)
 * 6. Organizational Reports   — TrendingUp      (Teal / Deep Green)
 * 7. Finance & Approvals      — Wallet         (Emerald)
 * 8. Procurement & Quotes     — ShoppingCart    (Cyan)
 * 9. Personnel & HR           — UsersRound      (Deep Green)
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
  {
    id: "exec-finance",
    label: "Finance & Approvals",
    icon: Wallet,
    tile: "bg-[#047857] text-white hover:bg-[#036549]",
  },
  {
    id: "exec-procurement",
    label: "Procurement & Quotes",
    icon: ShoppingCart,
    tile: "bg-[#0e7490] text-white hover:bg-[#0b5a6f]",
  },
  {
    id: "exec-personnel",
    label: "Personnel & HR",
    icon: UsersRound,
    tile: "bg-[#15803d] text-white hover:bg-[#116530]",
  },
];

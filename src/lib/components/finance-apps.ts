import {
  LayoutDashboard,
  Inbox,
  ListTodo,
  Send,
  Receipt,
  Landmark,
} from "lucide-react";
import type { LauncherModule } from "./Navigation";

/**
 * Finance Lead (CFO) Dashboard Applications catalogue — exactly four
 * applications per the Finance Lead spec, plus a landing Overview.
 *   1. Requisitions        — receive financial requisitions from Dept Leads
 *   2. Finance Manager Tasks — assign tasks to the Finance Manager
 *   3. Executive Submissions — forward reviewed requisitions to the ED
 *   4. Invoices            — receive ED invoice requests, submit invoices
 *
 * The Overview is the landing view shown above the launcher, not a tile.
 */
export type FinanceViewId =
  | "overview"
  | "requisitions"
  | "manager-tasks"
  | "exec-submissions"
  | "invoices";

export const FINANCE_APPS: LauncherModule[] = [
  {
    id: "finance-requisitions",
    label: "Requisitions",
    icon: Inbox,
    tile: "bg-[#2696C2] text-white hover:bg-[#1f7aa0]",
  },
  {
    id: "finance-manager-tasks",
    label: "Finance Manager Tasks",
    icon: ListTodo,
    tile: "bg-[#BE3797] text-white hover:bg-[#a22f81]",
  },
  {
    id: "finance-exec-submissions",
    label: "Executive Submissions",
    icon: Send,
    tile: "bg-[#EA751B] text-white hover:bg-[#c96213]",
  },
  {
    id: "finance-invoices",
    label: "Invoices",
    icon: Receipt,
    tile: "bg-[#008A65] text-white hover:bg-[#007555]",
  },
];

/** Overview tile shown as the first launcher entry (landing view). */
export const FINANCE_OVERVIEW_APP: LauncherModule = {
  id: "finance-overview",
  label: "Overview",
  icon: LayoutDashboard,
  tile: "bg-[#008A65] text-white hover:bg-[#007555]",
};

/** Map a finance-* tab id to the dashboard's internal view id. */
export function financeViewFromTab(tab: string): FinanceViewId {
  const map: Record<string, FinanceViewId> = {
    "finance-overview": "overview",
    "finance-requisitions": "requisitions",
    "finance-manager-tasks": "manager-tasks",
    "finance-exec-submissions": "exec-submissions",
    "finance-invoices": "invoices",
  };
  return map[tab] ?? "overview";
}

/** Map an internal view id back to the launcher tab id. */
export function financeTabFromView(view: FinanceViewId): string {
  return `finance-${view}`;
}
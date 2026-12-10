import {
  LayoutDashboard,
  Inbox,
  ListTodo,
  Send,
  Receipt,
  Landmark,
  PiggyBank,
  Wallet,
  CreditCard,
  TrendingUp,
  Scale,
  FileBarChart,
  CalendarRange,
} from "lucide-react";
import type { LauncherModule } from "./Navigation";

/**
 * Finance Lead (CFO) Dashboard Applications catalogue. The original four
 * applications (Requisitions, Finance Manager Tasks, Executive Submissions,
 * Invoices) are preserved; the expanded financial-management applications
 * follow. The Overview is the landing view shown above the launcher, not a tile.
 */
export type FinanceViewId =
  | "overview"
  | "requisitions"
  | "manager-tasks"
  | "exec-submissions"
  | "invoices"
  | "budgets"
  | "expenditure"
  | "payments"
  | "income"
  | "reconciliation"
  | "reporting"
  | "periods";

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
  // --- Expanded financial-management applications ---
  {
    id: "finance-budgets",
    label: "Budgets",
    icon: PiggyBank,
    tile: "bg-[#4f46e5] text-white hover:bg-[#4338ca]",
  },
  {
    id: "finance-expenditure",
    label: "Expenditure",
    icon: Wallet,
    tile: "bg-[#b45309] text-white hover:bg-[#92400e]",
  },
  {
    id: "finance-payments",
    label: "Payments",
    icon: CreditCard,
    tile: "bg-[#0891b2] text-white hover:bg-[#0e7490]",
  },
  {
    id: "finance-income",
    label: "Income",
    icon: TrendingUp,
    tile: "bg-[#16a34a] text-white hover:bg-[#15803d]",
  },
  {
    id: "finance-reconciliation",
    label: "Reconciliation",
    icon: Scale,
    tile: "bg-[#7c3aed] text-white hover:bg-[#6d28d9]",
  },
  {
    id: "finance-reporting",
    label: "Financial Reporting",
    icon: FileBarChart,
    tile: "bg-[#db2777] text-white hover:bg-[#be185d]",
  },
  {
    id: "finance-periods",
    label: "Financial Periods",
    icon: CalendarRange,
    tile: "bg-[#0d9488] text-white hover:bg-[#0f766e]",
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
    "finance-budgets": "budgets",
    "finance-expenditure": "expenditure",
    "finance-payments": "payments",
    "finance-income": "income",
    "finance-reconciliation": "reconciliation",
    "finance-reporting": "reporting",
    "finance-periods": "periods",
  };
  return map[tab] ?? "overview";
}

/** Map an internal view id back to the launcher tab id. */
export function financeTabFromView(view: FinanceViewId): string {
  return `finance-${view}`;
}

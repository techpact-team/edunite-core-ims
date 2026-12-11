/**
 * Finance Workspace expansion — shared types, data loading and budget
 * calculations for budgets, expenditure, payments, income, reconciliation,
 * reporting and financial periods.
 *
 * Reuses the existing EMIS architecture (emis_staff / emis_departments) and
 * links to existing requisitions (emis_cross_dept_requests). No duplicate
 * accounting system — expenditure/payment records can reference an existing
 * requisition via linked_requisition_id / requisition_id.
 */
import { supabase } from "@/integrations/supabase/client";
import { fmtDate, fmtDateTime, inputCls, FINANCE_DEPT } from "./FinanceShared";

export { fmtDate, fmtDateTime, inputCls, FINANCE_DEPT };

/* ----------------------------- Types ----------------------------- */

export interface BudgetRow {
  id: string;
  fiscal_year: string;
  title: string;
  department_code: string | null;
  project_code: string | null;
  category: string;
  approved_limit: number;
  currency: string;
  status: string;
  approved_by_staff_id: string | null;
  approved_at: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface BudgetRevisionRow {
  id: string;
  budget_id: string;
  previous_limit: number;
  new_limit: number;
  reason: string;
  revised_by_staff_id: string | null;
  revised_at: string;
}

export interface ExpenditureRow {
  id: string;
  transaction_ref: string;
  transaction_date: string;
  department_code: string | null;
  project_code: string | null;
  expense_category: string;
  description: string;
  amount: number;
  currency: string;
  payment_method: string;
  payment_reference: string;
  responsible_staff_id: string | null;
  supporting_documents: any[] | null;
  linked_requisition_id: string | null;
  status: string;
  created_at: string;
}

export interface FinancePaymentRow {
  id: string;
  payment_ref: string;
  requisition_id: string | null;
  procurement_request_id?: string | null;
  voucher_ref: string;
  payee: string;
  amount: number;
  currency: string;
  payment_method: string;
  payment_reference: string;
  payment_date: string | null;
  confirmed_at: string | null;
  confirmed_by_staff_id: string | null;
  receipt_storage_path: string | null;
  receipt_name: string | null;
  status: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface IncomeRow {
  id: string;
  income_ref: string;
  income_source: string;
  funding_organisation: string;
  amount_received: number;
  currency: string;
  date_received: string;
  project_code: string | null;
  funding_period: string;
  supporting_documents: any[] | null;
  notes: string;
  created_at: string;
}

export interface ReconciliationRow {
  id: string;
  reconciliation_ref: string;
  period_label: string;
  account_label: string;
  statement_balance: number;
  recorded_balance: number;
  deposits_in_transit: number;
  outstanding_payments: number;
  adjustments: number;
  difference: number;
  currency: string;
  statement_storage_path: string | null;
  statement_name: string | null;
  status: string;
  prepared_by_staff_id: string | null;
  reviewed_by_staff_id: string | null;
  notes: string;
  created_at: string;
}

export interface FinancialPeriodRow {
  id: string;
  period_label: string;
  period_type: string;
  period_year: number;
  period_index: number;
  start_date: string;
  end_date: string;
  status: string;
  locked_by_staff_id: string | null;
  locked_at: string | null;
  notes: string;
  created_at: string;
}

export interface FinanceExpansionData {
  budgets: BudgetRow[];
  budgetRevisions: BudgetRevisionRow[];
  expenditures: ExpenditureRow[];
  payments: FinancePaymentRow[];
  income: IncomeRow[];
  reconciliations: ReconciliationRow[];
  periods: FinancialPeriodRow[];
  departments: { code: string; name: string }[];
  staff: { staff_id: string; full_name: string }[];
}

/* ----------------------------- Helpers ----------------------------- */

export function fmtMoney(amount: number | null | undefined, currency = "MWK"): string {
  const v = Number(amount ?? 0);
  return `${currency} ${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

export function pct(numerator: number, denominator: number): number {
  if (!denominator || denominator === 0) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

/** Approved budget utilisation summary for a single budget line. */
export interface BudgetUtilisation {
  approved: number;
  expenditure: number;
  pending: number;
  remaining: number;
  utilisationPct: number;
  variance: number;
}

/**
 * Calculate budget utilisation from actual expenditure records and pending
 * requisitions (forwarded to / awaiting the Executive Director). Pending
 * commitments are requisitions not yet fully paid.
 */
export function calcBudgetUtilisation(
  budget: BudgetRow,
  expenditures: ExpenditureRow[],
  pendingRequisitionAmount = 0,
): BudgetUtilisation {
  const approved = Number(budget.approved_limit) || 0;
  const matches = expenditures.filter(
    (e) =>
      e.status !== "reversed" &&
      e.currency === budget.currency &&
      e.transaction_date.startsWith(String(budget.fiscal_year)) &&
      (budget.department_code ? e.department_code === budget.department_code : true) &&
      (budget.project_code ? e.project_code === budget.project_code : true) &&
      (budget.category ? e.expense_category === budget.category : true),
  );
  const expenditure = matches
    .filter((e) => e.status === "recorded")
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const pending =
    matches
      .filter((e) => e.status === "pending")
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0) + pendingRequisitionAmount;
  const remaining = approved - expenditure - pending;
  return {
    approved,
    expenditure,
    pending,
    remaining,
    utilisationPct: pct(expenditure + pending, approved),
    variance: approved - expenditure,
  };
}

/* ----------------------------- Loaders ----------------------------- */

const num = (v: unknown): number => (v != null ? Number(v) : 0);

function mapBudget(r: any): BudgetRow {
  return {
    id: r.id,
    fiscal_year: r.fiscal_year,
    title: r.title ?? "",
    department_code: r.department_code ?? null,
    project_code: r.project_code ?? null,
    category: r.category ?? "",
    approved_limit: num(r.approved_limit),
    currency: r.currency ?? "MWK",
    status: r.status,
    approved_by_staff_id: r.approved_by_staff_id ?? null,
    approved_at: r.approved_at ?? null,
    notes: r.notes ?? "",
    created_at: r.created_at,
    updated_at: r.updated_at,
  };
}

function mapExpenditure(r: any): ExpenditureRow {
  return {
    id: r.id,
    transaction_ref: r.transaction_ref,
    transaction_date: r.transaction_date,
    department_code: r.department_code ?? null,
    project_code: r.project_code ?? null,
    expense_category: r.expense_category ?? "",
    description: r.description ?? "",
    amount: num(r.amount),
    currency: r.currency ?? "MWK",
    payment_method: r.payment_method ?? "",
    payment_reference: r.payment_reference ?? "",
    responsible_staff_id: r.responsible_staff_id ?? null,
    supporting_documents: r.supporting_documents ?? null,
    linked_requisition_id: r.linked_requisition_id ?? null,
    status: r.status,
    created_at: r.created_at,
  };
}

function mapPayment(r: any): FinancePaymentRow {
  return {
    id: r.id,
    payment_ref: r.payment_ref,
    requisition_id: r.requisition_id ?? null,
    procurement_request_id: r.procurement_request_id ?? null,
    voucher_ref: r.voucher_ref ?? "",
    payee: r.payee ?? "",
    amount: num(r.amount),
    currency: r.currency ?? "MWK",
    payment_method: r.payment_method ?? "",
    payment_reference: r.payment_reference ?? "",
    payment_date: r.payment_date ?? null,
    confirmed_at: r.confirmed_at ?? null,
    confirmed_by_staff_id: r.confirmed_by_staff_id ?? null,
    receipt_storage_path: r.receipt_storage_path ?? null,
    receipt_name: r.receipt_name ?? null,
    status: r.status,
    notes: r.notes ?? "",
    created_at: r.created_at,
    updated_at: r.updated_at,
  };
}

function mapIncome(r: any): IncomeRow {
  return {
    id: r.id,
    income_ref: r.income_ref,
    income_source: r.income_source ?? "",
    funding_organisation: r.funding_organisation ?? "",
    amount_received: num(r.amount_received),
    currency: r.currency ?? "MWK",
    date_received: r.date_received,
    project_code: r.project_code ?? null,
    funding_period: r.funding_period ?? "",
    supporting_documents: r.supporting_documents ?? null,
    notes: r.notes ?? "",
    created_at: r.created_at,
  };
}

function mapReconciliation(r: any): ReconciliationRow {
  return {
    id: r.id,
    reconciliation_ref: r.reconciliation_ref,
    period_label: r.period_label ?? "",
    account_label: r.account_label ?? "",
    statement_balance: num(r.statement_balance),
    recorded_balance: num(r.recorded_balance),
    deposits_in_transit: num(r.deposits_in_transit),
    outstanding_payments: num(r.outstanding_payments),
    adjustments: num(r.adjustments),
    difference: num(r.difference),
    currency: r.currency ?? "MWK",
    statement_storage_path: r.statement_storage_path ?? null,
    statement_name: r.statement_name ?? null,
    status: r.status,
    prepared_by_staff_id: r.prepared_by_staff_id ?? null,
    reviewed_by_staff_id: r.reviewed_by_staff_id ?? null,
    notes: r.notes ?? "",
    created_at: r.created_at,
  };
}

function mapPeriod(r: any): FinancialPeriodRow {
  return {
    id: r.id,
    period_label: r.period_label,
    period_type: r.period_type,
    period_year: r.period_year,
    period_index: r.period_index,
    start_date: r.start_date,
    end_date: r.end_date,
    status: r.status,
    locked_by_staff_id: r.locked_by_staff_id ?? null,
    locked_at: r.locked_at ?? null,
    notes: r.notes ?? "",
    created_at: r.created_at,
  };
}

/** Load all finance-expansion data in parallel. Each query is guarded. */
export async function loadFinanceExpansion(): Promise<FinanceExpansionData> {
  const [
    budgetsRes,
    revisionsRes,
    expendituresRes,
    paymentsRes,
    incomeRes,
    reconRes,
    periodsRes,
    deptsRes,
    staffRes,
  ] = await Promise.all([
    (supabase as any).from("emis_budgets").select("*").order("created_at", { ascending: false }),
    (supabase as any)
      .from("emis_budget_revisions")
      .select("*")
      .order("revised_at", { ascending: false }),
    (supabase as any)
      .from("emis_expenditures")
      .select("*")
      .order("transaction_date", { ascending: false })
      .limit(500),
    (supabase as any)
      .from("emis_finance_payments")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500),
    (supabase as any)
      .from("emis_income_records")
      .select("*")
      .order("date_received", { ascending: false })
      .limit(500),
    (supabase as any)
      .from("emis_reconciliations")
      .select("*")
      .order("created_at", { ascending: false }),
    (supabase as any)
      .from("emis_financial_periods")
      .select("*")
      .order("start_date", { ascending: false }),
    supabase.from("emis_departments").select("code, name").order("name"),
    supabase.from("emis_staff").select("staff_id, full_name").order("full_name"),
  ]);

  // Surface the first error rather than masking it with zeros.
  const firstErr =
    budgetsRes.error ||
    revisionsRes.error ||
    expendituresRes.error ||
    paymentsRes.error ||
    incomeRes.error ||
    reconRes.error ||
    periodsRes.error ||
    deptsRes.error ||
    staffRes.error;
  if (firstErr) throw firstErr;

  return {
    budgets: ((budgetsRes.data ?? []) as any[]).map(mapBudget),
    budgetRevisions: ((revisionsRes.data ?? []) as any[]).map((r) => ({
      id: r.id,
      budget_id: r.budget_id,
      previous_limit: num(r.previous_limit),
      new_limit: num(r.new_limit),
      reason: r.reason ?? "",
      revised_by_staff_id: r.revised_by_staff_id ?? null,
      revised_at: r.revised_at,
    })),
    expenditures: ((expendituresRes.data ?? []) as any[]).map(mapExpenditure),
    payments: ((paymentsRes.data ?? []) as any[]).map(mapPayment),
    income: ((incomeRes.data ?? []) as any[]).map(mapIncome),
    reconciliations: ((reconRes.data ?? []) as any[]).map(mapReconciliation),
    periods: ((periodsRes.data ?? []) as any[]).map(mapPeriod),
    departments: (deptsRes.data ?? []) as { code: string; name: string }[],
    staff: (staffRes.data ?? []) as { staff_id: string; full_name: string }[],
  };
}

/* ----------------------------- Reporting ----------------------------- */

export interface ExpenditureReportLine {
  label: string;
  amount: number;
  count: number;
}

/** Group expenditures by a key for departmental / project / category reports. */
export function groupExpenditure(
  expenditures: ExpenditureRow[],
  key: "department_code" | "project_code" | "expense_category",
  deptNames: Map<string, string>,
): ExpenditureReportLine[] {
  const map = new Map<string, { amount: number; count: number }>();
  for (const e of expenditures) {
    if (e.status === "reversed") continue;
    const raw = (e[key] ?? "") || "Unassigned";
    const label = key === "department_code" ? (deptNames.get(raw) ?? raw) : raw;
    const cur = map.get(label) ?? { amount: 0, count: 0 };
    cur.amount += Number(e.amount) || 0;
    cur.count += 1;
    map.set(label, cur);
  }
  return Array.from(map.entries())
    .map(([label, v]) => ({ label, amount: v.amount, count: v.count }))
    .sort((a, b) => b.amount - a.amount);
}

/** Monthly expenditure aggregation for a given year. */
export function monthlyExpenditure(expenditures: ExpenditureRow[], year: number): number[] {
  const months = new Array(12).fill(0);
  for (const e of expenditures) {
    if (e.status === "reversed") continue;
    const d = new Date(e.transaction_date);
    if (d.getFullYear() === year) {
      const m = d.getMonth();
      if (m >= 0 && m < 12) months[m] += Number(e.amount) || 0;
    }
  }
  return months;
}

export const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

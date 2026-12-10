/**
 * FinanceReporting — consolidated financial reports generated from live records.
 *
 * Monthly expenditure, departmental expenditure, project financials, budget
 * utilisation, budget variance, income, outstanding payments and the annual
 * financial summary. Every figure is calculated from expenditure, income,
 * payment, requisition and reconciliation records — nothing is hand-keyed.
 * Amounts are summed as recorded; currencies are not converted.
 */
import { useMemo, useState } from "react";
import { SectionCard, EmptyState, SecondaryButton } from "../ui-primitives";
import { FileBarChart, Download } from "lucide-react";
import type {
  FinanceExpansionData,
  ExpenditureRow,
  IncomeRow,
  BudgetRow,
  FinancePaymentRow,
  ReconciliationRow,
} from "./FinanceExpansionShared";
import {
  fmtMoney,
  groupExpenditure,
  calcBudgetUtilisation,
  pct,
  MONTH_LABELS,
} from "./FinanceExpansionShared";
import type { FinanceRequisition } from "./FinanceShared";
import { pendingRequisitionsFor } from "./FinanceCommitments";

type ReportId =
  | "monthly"
  | "department"
  | "project"
  | "budget"
  | "variance"
  | "income"
  | "outstanding"
  | "annual";

type Cell = string | number;
type Row = Record<string, Cell>;

const REPORTS: { id: ReportId; label: string }[] = [
  { id: "monthly", label: "Monthly Expenditure" },
  { id: "department", label: "Departmental Expenditure" },
  { id: "project", label: "Project Financials" },
  { id: "budget", label: "Budget Utilisation" },
  { id: "variance", label: "Budget Variance" },
  { id: "income", label: "Income" },
  { id: "outstanding", label: "Outstanding Payments" },
  { id: "annual", label: "Annual Summary" },
];

const sum = (nums: number[]) => nums.reduce((s, n) => s + n, 0);

function scopeLabel(b: BudgetRow, deptNames: Map<string, string>): string {
  const dept = b.department_code
    ? (deptNames.get(b.department_code) ?? b.department_code)
    : "Organisation-wide";
  return [dept, b.project_code, b.category].filter(Boolean).join(" · ");
}

function toCsv(rows: Row[]): string {
  const first = rows[0];
  if (!first) return "";
  const headers = Object.keys(first);
  const esc = (v: Cell | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [
    headers.map((h) => esc(h)).join(","),
    ...rows.map((r) => headers.map((h) => esc(r[h])).join(",")),
  ].join("\n");
}

function downloadCsv(name: string, rows: Row[]) {
  const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}.csv`;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function formatCell(key: string, v: Cell): string {
  if (typeof v === "string") return v;
  if (key.includes("%")) return `${v.toLocaleString(undefined, { maximumFractionDigits: 1 })}%`;
  return v.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

interface ReportCtx {
  year: number;
  yearExp: ExpenditureRow[];
  yearIncome: IncomeRow[];
  yearBudgets: BudgetRow[];
  allExpenditures: ExpenditureRow[];
  payments: FinancePaymentRow[];
  requisitions: FinanceRequisition[];
  reconciliations: ReconciliationRow[];
  deptNames: Map<string, string>;
}

function buildReport(report: ReportId, c: ReportCtx): Row[] {
  switch (report) {
    case "monthly":
      return MONTH_LABELS.map((label, i) => {
        const prefix = `${c.year}-${String(i + 1).padStart(2, "0")}`;
        const exp = c.yearExp.filter((e) => e.transaction_date.startsWith(prefix));
        const inc = c.yearIncome.filter((x) => x.date_received.startsWith(prefix));
        const expTotal = sum(exp.map((e) => e.amount));
        const incTotal = sum(inc.map((x) => x.amount_received));
        return {
          Month: `${label} ${c.year}`,
          Income: incTotal,
          Expenditure: expTotal,
          Net: incTotal - expTotal,
          Transactions: exp.length,
        };
      });

    case "department":
      return groupExpenditure(c.yearExp, "department_code", c.deptNames).map((g) => ({
        Department: g.label,
        Transactions: g.count,
        Expenditure: g.amount,
      }));

    case "project": {
      const map = new Map<string, { Expenditure: number; Income: number }>();
      for (const g of groupExpenditure(c.yearExp, "project_code", c.deptNames)) {
        map.set(g.label, { Expenditure: g.amount, Income: 0 });
      }
      for (const i of c.yearIncome) {
        const key = i.project_code || "Unassigned";
        const cur = map.get(key) ?? { Expenditure: 0, Income: 0 };
        cur.Income += i.amount_received;
        map.set(key, cur);
      }
      return Array.from(map.entries()).map(([project, v]) => ({
        Project: project,
        Income: v.Income,
        Expenditure: v.Expenditure,
        Net: v.Income - v.Expenditure,
      }));
    }

    case "budget":
      return c.yearBudgets.map((b) => {
        const u = calcBudgetUtilisation(
          b,
          c.yearExp,
          pendingRequisitionsFor(b, c.requisitions, c.allExpenditures),
        );
        return {
          Budget: b.title || `FY ${b.fiscal_year}`,
          Scope: scopeLabel(b, c.deptNames),
          Approved: u.approved,
          Expenditure: u.expenditure,
          Pending: u.pending,
          Remaining: u.remaining,
          "Utilisation %": u.utilisationPct,
        };
      });

    case "variance":
      return c.yearBudgets.map((b) => {
        const u = calcBudgetUtilisation(b, c.yearExp, 0);
        return {
          Budget: b.title || `FY ${b.fiscal_year}`,
          Scope: scopeLabel(b, c.deptNames),
          Approved: u.approved,
          Actual: u.expenditure,
          Variance: u.variance,
          "Variance %": pct(u.variance, u.approved),
          Status: u.variance < 0 ? "Over budget" : "Within budget",
        };
      });

    case "income":
      return c.yearIncome.map((i) => ({
        Date: i.date_received,
        Reference: i.income_ref,
        Source: i.income_source || "—",
        "Funding Organisation": i.funding_organisation || "—",
        Project: i.project_code ?? "—",
        "Funding Period": i.funding_period || "—",
        Amount: i.amount_received,
      }));

    case "outstanding": {
      const paymentRows: Row[] = c.payments
        .filter((p) => p.status !== "confirmed" && p.status !== "reversed")
        .map((p) => ({
          Reference: p.payment_ref,
          Payee: p.payee || "—",
          Status: p.status.replace("_", " "),
          Amount: p.amount,
          Date: p.payment_date ?? p.created_at.slice(0, 10),
        }));
      // Approved requisitions with no payment request yet are also outstanding.
      const linkedReqIds = new Set(
        c.payments
          .filter((p) => p.requisition_id && p.status !== "reversed")
          .map((p) => p.requisition_id as string),
      );
      const requisitionRows: Row[] = c.requisitions
        .filter((r) => r.status === "Approved by Executive Director" && !linkedReqIds.has(r.id))
        .map((r) => ({
          Reference: r.reference,
          Payee: r.originating_department_name,
          Status: "Awaiting payment",
          Amount: r.amount ?? 0,
          Date: r.created_at.slice(0, 10),
        }));
      return [...paymentRows, ...requisitionRows];
    }

    case "annual": {
      const approved = sum(c.yearBudgets.map((b) => b.approved_limit));
      const expenditure = sum(c.yearExp.map((e) => e.amount));
      const income = sum(c.yearIncome.map((i) => i.amount_received));
      const outstanding = sum(
        c.payments
          .filter((p) => p.status !== "confirmed" && p.status !== "reversed")
          .map((p) => p.amount),
      );
      const varianceRecons = c.reconciliations.filter(
        (r) => r.period_label.startsWith(String(c.year)) && r.status === "variance",
      ).length;
      return [
        { Metric: "Approved budget", Value: approved },
        { Metric: "Total income", Value: income },
        { Metric: "Total expenditure", Value: expenditure },
        { Metric: "Net position (income − expenditure)", Value: income - expenditure },
        { Metric: "Budget remaining (approved − expenditure)", Value: approved - expenditure },
        { Metric: "Outstanding payments", Value: outstanding },
        { Metric: "Reconciliations with variance", Value: varianceRecons },
      ];
    }
  }
}

export function FinanceReporting({
  expansion,
  requisitions,
}: {
  expansion: FinanceExpansionData;
  requisitions: FinanceRequisition[];
}) {
  const { budgets, expenditures, income, payments, reconciliations, departments } = expansion;
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [report, setReport] = useState<ReportId>("monthly");

  const deptNames = useMemo(
    () => new Map<string, string>(departments.map((d) => [d.code, d.name])),
    [departments],
  );

  const years = useMemo(() => {
    const s = new Set<number>([thisYear]);
    expenditures.forEach((e) => s.add(Number(e.transaction_date.slice(0, 4))));
    income.forEach((i) => s.add(Number(i.date_received.slice(0, 4))));
    budgets.forEach((b) => s.add(Number(b.fiscal_year)));
    return Array.from(s)
      .filter((y) => Number.isFinite(y) && y > 2000)
      .sort((a, b) => b - a);
  }, [expenditures, income, budgets, thisYear]);

  const yearStr = String(year);
  const yearExp = useMemo(
    () =>
      expenditures.filter((e) => e.transaction_date.startsWith(yearStr) && e.status !== "reversed"),
    [expenditures, yearStr],
  );
  const yearIncome = useMemo(
    () => income.filter((i) => i.date_received.startsWith(yearStr)),
    [income, yearStr],
  );
  const yearBudgets = useMemo(
    () => budgets.filter((b) => b.fiscal_year === yearStr),
    [budgets, yearStr],
  );

  const rows = useMemo(
    () =>
      buildReport(report, {
        year,
        yearExp,
        yearIncome,
        yearBudgets,
        allExpenditures: expenditures,
        payments,
        requisitions,
        reconciliations,
        deptNames,
      }),
    [
      report,
      year,
      yearExp,
      yearIncome,
      yearBudgets,
      expenditures,
      payments,
      requisitions,
      reconciliations,
      deptNames,
    ],
  );

  const columns = rows[0] ? Object.keys(rows[0]) : [];
  const current = REPORTS.find((r) => r.id === report) ?? REPORTS[0];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-[22px] sm:text-[28px] font-bold text-foreground tracking-tight">
            Financial Reporting
          </h1>
          <p className="text-[14px] text-muted-foreground mt-1">
            Consolidated reports calculated from recorded finance activity
          </p>
        </div>
        <div className="flex gap-2">
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="px-3 py-2 text-sm rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                FY {y}
              </option>
            ))}
          </select>
          <SecondaryButton
            onClick={() => downloadCsv(`${report}-${year}`, rows)}
            disabled={rows.length === 0}
          >
            <Download className="w-4 h-4" /> Export CSV
          </SecondaryButton>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {REPORTS.map((r) => (
          <button
            key={r.id}
            onClick={() => setReport(r.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              report === r.id
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background text-muted-foreground border-border hover:text-foreground"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <SectionCard title={current?.label ?? "Report"} icon={FileBarChart}>
          <EmptyState
            message={`No data for ${current?.label ?? "this report"} in FY ${year}`}
            hint="Reports populate automatically as expenditure, income, budgets and payments are recorded."
          />
        </SectionCard>
      ) : (
        <SectionCard
          title={current?.label ?? "Report"}
          icon={FileBarChart}
          description={`FY ${year} · ${rows.length} row(s) · amounts as recorded (not currency-converted)`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-muted-foreground border-b border-border">
                  {columns.map((c) => (
                    <th key={c} className="py-2 pr-3 font-semibold whitespace-nowrap">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => (
                  <tr key={idx} className="border-b border-border/60 hover:bg-muted/20">
                    {columns.map((c) => (
                      <td key={c} className="py-2.5 pr-3 whitespace-nowrap text-foreground">
                        {formatCell(c, r[c] ?? "—")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}
    </div>
  );
}

export { fmtMoney };

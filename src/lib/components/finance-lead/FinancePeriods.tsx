/**
 * FinancePeriods — financial period management.
 *
 * Generates monthly, quarterly and annual reporting periods for a financial
 * year, shows consolidated expenditure and income for each period from the
 * live records, and lets Finance lock or close a period.
 */
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  SectionCard,
  PrimaryButton,
  SecondaryButton,
  EmptyState,
  StatusBadge,
} from "../ui-primitives";
import { CalendarRange, RefreshCw, Lock, Unlock, AlertCircle } from "lucide-react";
import type { FinanceExpansionData, FinancialPeriodRow } from "./FinanceExpansionShared";
import { fmtMoney, fmtDate } from "./FinanceExpansionShared";
import { resolveStaffId } from "./FinanceShared";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

type PeriodSeed = {
  period_label: string;
  period_type: "monthly" | "quarterly" | "annual";
  period_year: number;
  period_index: number;
  start_date: string;
  end_date: string;
};

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Build the 12 monthly, 4 quarterly and 1 annual period for a year. */
export function buildPeriodSeeds(year: number): PeriodSeed[] {
  const seeds: PeriodSeed[] = [];
  for (let m = 0; m < 12; m++) {
    seeds.push({
      period_label: `${MONTHS[m]} ${year}`,
      period_type: "monthly",
      period_year: year,
      period_index: m + 1,
      start_date: iso(new Date(Date.UTC(year, m, 1))),
      end_date: iso(new Date(Date.UTC(year, m + 1, 0))),
    });
  }
  for (let q = 0; q < 4; q++) {
    seeds.push({
      period_label: `Q${q + 1} ${year}`,
      period_type: "quarterly",
      period_year: year,
      period_index: q + 1,
      start_date: iso(new Date(Date.UTC(year, q * 3, 1))),
      end_date: iso(new Date(Date.UTC(year, q * 3 + 3, 0))),
    });
  }
  seeds.push({
    period_label: `Financial Year ${year}`,
    period_type: "annual",
    period_year: year,
    period_index: 1,
    start_date: iso(new Date(Date.UTC(year, 0, 1))),
    end_date: iso(new Date(Date.UTC(year, 11, 31))),
  });
  return seeds;
}

export function FinancePeriods({
  expansion,
  onRefresh,
  refreshing,
}: {
  expansion: FinanceExpansionData;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const { periods, expenditures, income } = expansion;
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [typeFilter, setTypeFilter] = useState<"all" | "monthly" | "quarterly" | "annual">("all");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const years = useMemo(() => {
    const s = new Set<number>([thisYear, year]);
    periods.forEach((p) => s.add(p.period_year));
    return Array.from(s).sort((a, b) => b - a);
  }, [periods, thisYear, year]);

  const rows = useMemo(() => {
    return periods
      .filter(
        (p) => p.period_year === year && (typeFilter === "all" || p.period_type === typeFilter),
      )
      .map((p) => {
        const exp = expenditures
          .filter(
            (e) =>
              e.status !== "reversed" &&
              e.transaction_date >= p.start_date &&
              e.transaction_date <= p.end_date,
          )
          .reduce((s, e) => s + e.amount, 0);
        const inc = income
          .filter((i) => i.date_received >= p.start_date && i.date_received <= p.end_date)
          .reduce((s, i) => s + i.amount_received, 0);
        return { p, exp, inc };
      })
      .sort(
        (a, b) =>
          a.p.start_date.localeCompare(b.p.start_date) ||
          a.p.period_type.localeCompare(b.p.period_type),
      );
  }, [periods, expenditures, income, year, typeFilter]);

  const existingForYear = periods.filter((p) => p.period_year === year).length;

  const generate = async () => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const { error } = await (supabase as any)
        .from("emis_financial_periods")
        .upsert(buildPeriodSeeds(year), {
          onConflict: "period_type,period_year,period_index",
          ignoreDuplicates: true,
        });
      if (error) throw error;
      setMsg(`Reporting periods generated for ${year}.`);
      onRefresh();
    } catch (e: any) {
      setErr(e?.message ?? "Could not generate the periods.");
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (p: FinancialPeriodRow, status: "open" | "locked" | "closed") => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const sid = status === "open" ? null : await resolveStaffId();
      const { error } = await (supabase as any)
        .from("emis_financial_periods")
        .update({
          status,
          locked_at: status === "open" ? null : new Date().toISOString(),
          locked_by_staff_id: sid,
        })
        .eq("id", p.id);
      if (error) throw error;
      setMsg(`${p.period_label} marked ${status}.`);
      onRefresh();
    } catch (e: any) {
      setErr(e?.message ?? "Could not update the period.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-[22px] sm:text-[28px] font-bold text-foreground tracking-tight">
            Financial Periods
          </h1>
          <p className="text-[14px] text-muted-foreground mt-1">
            Monthly, quarterly and annual reporting periods with consolidated totals
          </p>
        </div>
        <div className="flex gap-2">
          <SecondaryButton onClick={onRefresh} disabled={refreshing}>
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
          </SecondaryButton>
          <PrimaryButton onClick={generate} disabled={busy}>
            {existingForYear > 0
              ? `Regenerate Missing Periods ${year}`
              : `Generate Periods ${year}`}
          </PrimaryButton>
        </div>
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 px-4 py-2.5 text-sm">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200 px-4 py-2.5 text-sm">
          {err}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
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
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
          className="px-3 py-2 text-sm rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
        >
          <option value="all">All period types</option>
          <option value="monthly">Monthly</option>
          <option value="quarterly">Quarterly</option>
          <option value="annual">Annual</option>
        </select>
      </div>

      {rows.length === 0 ? (
        <SectionCard title="Reporting Periods" icon={CalendarRange}>
          <EmptyState
            message={`No periods defined for ${year}`}
            hint="Generate the monthly, quarterly and annual periods for this financial year to start consolidated reporting."
          />
        </SectionCard>
      ) : (
        <SectionCard
          title="Reporting Periods"
          icon={CalendarRange}
          description={`${rows.length} period(s)`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-muted-foreground border-b border-border">
                  <th className="py-2 pr-3 font-semibold">Period</th>
                  <th className="py-2 pr-3 font-semibold">Type</th>
                  <th className="py-2 pr-3 font-semibold">Dates</th>
                  <th className="py-2 pr-3 font-semibold">Income</th>
                  <th className="py-2 pr-3 font-semibold">Expenditure</th>
                  <th className="py-2 pr-3 font-semibold">Net</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ p, exp, inc }) => (
                  <tr key={p.id} className="border-b border-border/60 hover:bg-muted/20">
                    <td className="py-2.5 pr-3 font-medium text-foreground">{p.period_label}</td>
                    <td className="py-2.5 pr-3 capitalize text-muted-foreground">
                      {p.period_type}
                    </td>
                    <td className="py-2.5 pr-3 text-muted-foreground whitespace-nowrap">
                      {fmtDate(p.start_date)} – {fmtDate(p.end_date)}
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap text-emerald-600">
                      {fmtMoney(inc)}
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">{fmtMoney(exp)}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap font-semibold">
                      {fmtMoney(inc - exp)}
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusBadge status={p.status} className="text-[11px] !px-2 !py-0.5" />
                    </td>
                    <td className="py-2.5 text-right">
                      {p.status === "open" && (
                        <button
                          onClick={() => setStatus(p, "locked")}
                          disabled={busy}
                          className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          <Lock className="w-3 h-3" /> Lock
                        </button>
                      )}
                      {p.status === "locked" && (
                        <span className="inline-flex gap-3">
                          <button
                            onClick={() => setStatus(p, "closed")}
                            disabled={busy}
                            className="text-xs font-semibold text-primary hover:underline disabled:opacity-50"
                          >
                            Close
                          </button>
                          <button
                            onClick={() => setStatus(p, "open")}
                            disabled={busy}
                            className="text-xs font-semibold text-muted-foreground hover:underline inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            <Unlock className="w-3 h-3" /> Reopen
                          </button>
                        </span>
                      )}
                      {p.status === "closed" && (
                        <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" /> Closed
                        </span>
                      )}
                    </td>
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

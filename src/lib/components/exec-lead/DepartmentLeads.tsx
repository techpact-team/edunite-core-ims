/**
 * Executive — Department Leads application.
 *
 * Shows every configured department, its assigned Lead, reporting activity
 * (submitted / pending reports, open & overdue tasks) AND the live financial
 * position computed from the actual EMIS finance records:
 *   - Approved budget, total expenditure, pending commitments,
 *     remaining available budget and utilisation %.
 *
 * Every figure is derived from real records — no fabricated zeros. A failed
 * finance query degrades gracefully (financial columns show "—") while the
 * Lead / report / task data still loads.
 */
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { DeptRow, StaffRow, ExecReport, TaskRow } from "./execShared";
import { todayISO } from "./execShared";
import { StatusBadge, EmptyState } from "./execUi";

export interface DeptFinance {
  approved: number;
  expenditure: number;
  pending: number;
  remaining: number;
  utilisationPct: number;
  currency: string;
}

function fmtMoney(amount: number, currency = "MWK"): string {
  const v = Number(amount ?? 0);
  return `${currency} ${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border p-2.5 space-y-0.5">
      <p className="text-[10px] font-semibold uppercase text-muted-foreground">{label}</p>
      <p className="text-sm font-bold text-foreground whitespace-nowrap">{value}</p>
    </div>
  );
}

export function DepartmentLeads({
  departments,
  staff,
  reports,
  tasks,
  onOpenReport,
  finance,
}: {
  departments: DeptRow[];
  staff: StaffRow[];
  reports: ExecReport[];
  tasks: TaskRow[];
  finance?: Record<string, DeptFinance>;
  onOpenReport?: ((id: string) => void) | undefined;
}) {
  const [selectedLead, setSelectedLead] = useState<string | null>(null);

  const rows = useMemo(() => {
    const today = todayISO();
    return departments
      .map((dept) => {
        const lead = staff.find((s) => s.staff_id === dept.lead_staff_id) || null;
        const deptReports = reports.filter((r) => r.department_code === dept.code);
        const pending = deptReports.filter((r) => r.status === "submitted").length;
        const reviewed = deptReports.filter((r) => r.status === "reviewed").length;
        const deptTasks = tasks.filter((tk) => tk.department_code === dept.code);
        const isOpen = (tk: TaskRow) =>
          tk.progression === "todo" || tk.progression === "in_progress";
        const openTasks = deptTasks.filter(isOpen).length;
        const overdueTasks = deptTasks.filter(
          (tk) => isOpen(tk) && !!tk.due_date && tk.due_date < today && !tk.completed_at,
        ).length;
        const fin: DeptFinance | null = finance?.[dept.code] ?? null;
        return {
          dept,
          lead,
          submitted: deptReports.length,
          pending,
          reviewed,
          openTasks,
          overdueTasks,
          fin,
        };
      })
      .sort((a, b) => a.dept.name.localeCompare(b.dept.name));
  }, [departments, staff, reports, tasks, finance]);

  const selected = rows.find((r) => r.lead?.staff_id === selectedLead) || null;
  const selectedReports = selected
    ? reports.filter((r) => r.department_code === selected.dept.code)
    : [];
  const selectedFin: DeptFinance | null = selected?.fin ?? null;

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <h2 className="text-base font-bold text-foreground">Department Leads</h2>
        <p className="text-xs text-muted-foreground">
          {rows.length} department{rows.length === 1 ? "" : "s"} · reporting &amp; live financial
          position from actual records
        </p>
      </div>
      {rows.length === 0 ? (
        <EmptyState text="No departments with assigned leads have been configured yet." />
      ) : (
        <div className="border border-border rounded-2xl bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Name</th>
                  <th className="text-left font-semibold px-4 py-3">Department</th>
                  <th className="text-center font-semibold px-4 py-3">Submitted</th>
                  <th className="text-center font-semibold px-4 py-3">Pending</th>
                  <th className="text-center font-semibold px-4 py-3">Reviewed</th>
                  <th className="text-center font-semibold px-4 py-3">Open Tasks</th>
                  <th className="text-center font-semibold px-4 py-3">Overdue</th>
                  <th className="text-right font-semibold px-4 py-3">Approved Budget</th>
                  <th className="text-right font-semibold px-4 py-3">Expenditure</th>
                  <th className="text-right font-semibold px-4 py-3">Remaining</th>
                  <th className="text-center font-semibold px-4 py-3">Utilisation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map(
                  ({ dept, lead, submitted, pending, reviewed, openTasks, overdueTasks, fin }) => (
                    <tr
                      key={dept.code}
                      onClick={() => setSelectedLead(lead?.staff_id ?? null)}
                      className={`cursor-pointer hover:bg-muted/30 ${selectedLead === lead?.staff_id ? "bg-muted/40" : ""}`}
                    >
                      <td className="px-4 py-3">
                        <div className="font-medium text-foreground">
                          {lead?.full_name ?? (
                            <span className="text-muted-foreground italic">Unassigned</span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {lead?.position ?? "—"}
                          {lead?.email ? (
                            <>
                              {" · "}
                              <a
                                href={`mailto:${lead.email}`}
                                onClick={(e) => e.stopPropagation()}
                                className="hover:text-foreground underline decoration-dotted"
                              >
                                {lead.email}
                              </a>
                            </>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-foreground">{dept.name}</td>
                      <td className="px-4 py-3 text-center">{submitted}</td>
                      <td className="px-4 py-3 text-center">
                        {pending > 0 ? (
                          <span className="font-bold text-[#EA751B]">{pending}</span>
                        ) : (
                          0
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">{reviewed}</td>
                      <td className="px-4 py-3 text-center">
                        {openTasks > 0 ? (
                          <span className="font-bold text-[#007F86]">{openTasks}</span>
                        ) : (
                          0
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {overdueTasks > 0 ? (
                          <span className="font-bold text-[#E11D48]">{overdueTasks}</span>
                        ) : (
                          0
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {fin ? fmtMoney(fin.approved, fin.currency) : "—"}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {fin ? fmtMoney(fin.expenditure, fin.currency) : "—"}
                      </td>
                      <td
                        className={`px-4 py-3 text-right whitespace-nowrap font-semibold ${fin && fin.remaining < 0 ? "text-[#E11D48]" : "text-foreground"}`}
                      >
                        {fin ? fmtMoney(fin.remaining, fin.currency) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        {fin ? (
                          <div className="flex items-center gap-2 justify-center">
                            <div className="w-14 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div
                                className={`h-full rounded-full ${fin.utilisationPct >= 90 ? "bg-[#E11D48]" : fin.utilisationPct >= 70 ? "bg-[#EA751B]" : "bg-primary"}`}
                                style={{ width: `${Math.min(fin.utilisationPct, 100)}%` }}
                              />
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {fin.utilisationPct}%
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-center block">—</span>
                        )}
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selected && selected.lead && (
        <div className="border border-border rounded-2xl bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-foreground">{selected.lead.full_name}</h3>
              <p className="text-sm text-muted-foreground">
                {selected.lead.position} · {selected.dept.name}
              </p>
            </div>
            <button
              onClick={() => setSelectedLead(null)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Close
            </button>
          </div>

          {selectedFin && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <MiniStat
                label="Approved Budget"
                value={fmtMoney(selectedFin.approved, selectedFin.currency)}
              />
              <MiniStat
                label="Expenditure"
                value={fmtMoney(selectedFin.expenditure, selectedFin.currency)}
              />
              <MiniStat
                label="Pending"
                value={fmtMoney(selectedFin.pending, selectedFin.currency)}
              />
              <MiniStat
                label="Remaining"
                value={fmtMoney(selectedFin.remaining, selectedFin.currency)}
              />
            </div>
          )}

          {selectedReports.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No reports submitted for this department.
            </p>
          ) : (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Reports</p>
              {selectedReports.map((r) => (
                <button
                  key={r.id}
                  onClick={() => onOpenReport?.(r.id)}
                  className="w-full text-left p-3 rounded-lg border border-border hover:bg-muted/30 flex items-center justify-between"
                >
                  <span className="text-sm font-medium text-foreground">{r.title}</span>
                  <StatusBadge status={r.status} />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Load the per-department financial position from actual EMIS finance
 * records: approved budget lines (emis_budgets), recorded expenditure
 * (emis_expenditures) and pending commitments (pending expenditure + open
 * requisitions forwarded to the Executive Director). Returns a map keyed by
 * department code. Organisation-wide budgets (no department) are distributed
 * across every department pro-rata so the executive sees the full picture.
 */
export async function loadDepartmentFinance(
  departmentCodes: string[],
): Promise<Record<string, DeptFinance>> {
  if (departmentCodes.length === 0) return {};
  const [budRes, expRes, reqRes] = await Promise.all([
    (supabase as any).from("emis_budgets").select("*").in("status", ["approved", "revised"]),
    (supabase as any)
      .from("emis_expenditures")
      .select("department_code, amount, status, currency")
      .limit(2000),
    (supabase as any)
      .from("emis_cross_dept_requests")
      .select("originating_department_code, amount, status")
      .in("status", ["Forwarded to Executive Director", "Approved by Executive Director"]),
  ]);

  // Non-fatal: if finance tables aren't accessible, return empty map so the
  // Lead / report / task columns still render with "—" for finance.
  if (budRes.error || expRes.error) return {};

  const budgets: any[] = budRes.data ?? [];
  const expenditures: any[] = expRes.data ?? [];
  const requisitions: any[] = reqRes.data ?? [];
  const orgWide = budgets.filter((b) => b.department_code == null);
  const share = orgWide.length > 0 ? 1 / departmentCodes.length : 1;

  const result: Record<string, DeptFinance> = {};
  for (const code of departmentCodes) {
    const deptBudgets = budgets.filter(
      (b) => b.department_code === code || b.department_code == null,
    );
    let approved = 0;
    for (const b of deptBudgets) {
      const isOrg = b.department_code == null;
      approved += (Number(b.approved_limit) || 0) * (isOrg ? share : 1);
    }
    const currency: string = (deptBudgets[0]?.currency as string) ?? "MWK";

    let expenditure = 0;
    let pending = 0;
    for (const e of expenditures) {
      if (e.department_code !== code) continue;
      const amt = Number(e.amount) || 0;
      if (e.status === "recorded") expenditure += amt;
      else if (e.status === "pending") pending += amt;
    }
    for (const r of requisitions) {
      if (r.originating_department_code !== code) continue;
      pending += Number(r.amount) || 0;
    }
    const remaining = approved - expenditure - pending;
    const utilisationPct =
      approved > 0 ? Math.round(((expenditure + pending) / approved) * 1000) / 10 : 0;
    result[code] = {
      approved: Math.round(approved),
      expenditure: Math.round(expenditure),
      pending: Math.round(pending),
      remaining: Math.round(remaining),
      utilisationPct,
      currency,
    };
  }
  return result;
}

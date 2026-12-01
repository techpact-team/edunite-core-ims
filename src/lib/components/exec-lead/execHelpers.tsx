/**
 * Executive Lead Dashboard — shared helpers and small presentational
 * sub-components. Kept in its own module so the main dashboard file stays
 * focused on the six required sections.
 */
import { useState } from "react";
import { CheckCircle2, Filter, AlertTriangle } from "lucide-react";
import { STATUS_COLORS, statusLabel } from "../../types/reporting-framework";
import { SecondaryButton } from "../ui-primitives";

export interface DeptRow {
  code: string;
  name: string;
  description: string;
  status: string;
  lead_staff_id: string | null;
}

export interface StaffRow {
  staff_id: string;
  full_name: string;
  position: string;
  department_code: string | null;
  department_name: string | null;
  status: string;
}

export interface RelationshipRow {
  id: string;
  category: string;
  is_active: boolean;
  department_code: string | null;
  notes: string;
  reporter_staff_id: string;
  recipient_staff_id: string;
}

export function todayISO() {
  return new Date().toISOString().split("T")[0]!;
}

export function errorMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e)
    return String((e as { message: string }).message);
  return "An error occurred.";
}

export function csvEscape(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function downloadCSV(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map(csvEscape).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function Badge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
        STATUS_COLORS[status] ?? "bg-muted text-muted-foreground"
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}

export function Field({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="space-y-0.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{value}</p>
    </div>
  );
}

export function EmptyCard({ text }: { text: string }) {
  return (
    <div className="p-12 text-center border border-dashed border-border rounded-2xl bg-card space-y-2">
      <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
      <p className="text-sm font-semibold text-foreground">Nothing here yet</p>
      <p className="text-xs text-muted-foreground max-w-md mx-auto">{text}</p>
    </div>
  );
}

export function EmptyHint({ text }: { text: string }) {
  return <p className="text-sm text-muted-foreground">{text}</p>;
}

export function SectionHeader({
  title,
  count,
  hint,
}: {
  title: string;
  count: number;
  hint: string;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          {title} ({count})
        </h3>
        <p className="text-xs text-muted-foreground mt-0.5">{hint}</p>
      </div>
    </div>
  );
}

export function MiniStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="p-3 rounded-lg border border-border bg-muted/20">
      <p className="text-xl font-bold text-foreground">{value}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

export function KpiTile({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  hint: string;
  icon: any;
  tone: "primary" | "info" | "success" | "warning" | "danger";
}) {
  const toneClass: Record<string, string> = {
    primary: "text-primary",
    info: "text-blue-600 dark:text-blue-400",
    success: "text-emerald-600 dark:text-emerald-400",
    warning: "text-amber-600 dark:text-amber-400",
    danger: "text-rose-600 dark:text-rose-400",
  };
  return (
    <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-1">
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="text-xs font-semibold uppercase tracking-wider">{label}</span>
        <Icon className={`w-4 h-4 ${toneClass[tone]}`} />
      </div>
      <div className={`text-2xl font-black ${toneClass[tone]}`}>{value}</div>
      <p className="text-[11px] text-muted-foreground">{hint}</p>
    </div>
  );
}

export function FilterBar({
  deptFilter,
  setDeptFilter,
  periodFilter,
  setPeriodFilter,
  departments,
  availablePeriods,
}: {
  deptFilter: string;
  setDeptFilter: (v: string) => void;
  periodFilter: string;
  setPeriodFilter: (v: string) => void;
  departments: DeptRow[];
  availablePeriods: string[];
}) {
  return (
    <div className="flex flex-wrap items-end gap-3 p-4 rounded-xl border border-border bg-card">
      <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <Filter className="w-4 h-4" /> Filters
      </div>
      <div className="space-y-1">
        <label className="block text-[11px] font-semibold uppercase text-muted-foreground">
          Department
        </label>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="border border-input rounded-lg px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="all">All Departments</option>
          {departments.map((d) => (
            <option key={d.code} value={d.code}>
              {d.name} ({d.code})
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <label className="block text-[11px] font-semibold uppercase text-muted-foreground">
          Reporting Period
        </label>
        <select
          value={periodFilter}
          onChange={(e) => setPeriodFilter(e.target.value)}
          className="border border-input rounded-lg px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="all">All Periods</option>
          {availablePeriods.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>
      {(deptFilter !== "all" || periodFilter !== "all") && (
        <SecondaryButton
          onClick={() => {
            setDeptFilter("all");
            setPeriodFilter("all");
          }}
        >
          Clear
        </SecondaryButton>
      )}
    </div>
  );
}

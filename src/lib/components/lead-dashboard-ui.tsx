/**
 * Shared presentational helpers for the ICT & Marketing and the
 * Enrollment & Recruitment lead dashboards.
 */
import type { ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { PageHeader } from "./ui-primitives";

export function errorMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e)
    return String((e as { message: unknown }).message);
  return "An error occurred while loading data.";
}

export function fmtDate(d: string | null | undefined): string {
  if (!d) return "—";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function LoadingPanel({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center py-24 text-sm text-muted-foreground">
      {label}
    </div>
  );
}

export function EmptyRow({ message }: { message: string }) {
  return (
    <div className="py-10 text-center text-sm text-muted-foreground border border-dashed border-border rounded-lg">
      {message}
    </div>
  );
}

export function LeadHeader({
  title,
  description,
  onRefresh,
  refreshing,
}: {
  title: string;
  description: string;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <PageHeader title={title} description={description} />
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-card text-sm font-medium text-foreground hover:bg-muted/40 disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      )}
    </div>
  );
}

export function ErrorBanner({ error }: { error: string }) {
  return (
    <div className="p-6 rounded-xl border border-destructive/40 bg-destructive/10 text-foreground">
      <p className="font-semibold text-sm flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-destructive" /> Data could not be loaded
      </p>
      <p className="text-sm mt-1">{error}</p>
      <p className="text-xs mt-2 text-muted-foreground">
        Figures are not shown because the query failed — no misleading zeros are displayed.
      </p>
    </div>
  );
}

export function DataTable({
  headers,
  rows,
  empty,
}: {
  headers: string[];
  rows: ReactNode[][];
  empty: string;
}) {
  if (rows.length === 0) return <EmptyRow message={empty} />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[14px]">
        <thead className="bg-muted/50 text-muted-foreground">
          <tr>
            {headers.map((h) => (
              <th key={h} className="text-left font-semibold px-4 py-3 whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((cells, i) => (
            <tr key={i} className="hover:bg-muted/30">
              {cells.map((cell, j) => (
                <td key={j} className="px-4 py-3 align-top text-foreground">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

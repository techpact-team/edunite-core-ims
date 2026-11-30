/**
 * AttendanceCalendar — monthly calendar view of attendance.
 *
 * Shows each day of the selected month, colour-coded by the most advanced
 * attendance status for that date (reviewed > submitted > returned > draft).
 * Uses real emis_attendance_records only.
 */
import { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { AttendanceExportRow } from "./attendance-exports";

interface Props {
  rows: AttendanceExportRow[];
  month: string; // "YYYY-MM"
  onMonthChange: (m: string) => void;
}

const STATUS_RANK: Record<string, number> = {
  reviewed: 4,
  submitted: 3,
  returned: 2,
  draft: 1,
};

const DAY_CLASSES: Record<string, string> = {
  reviewed:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700",
  submitted:
    "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border-blue-300 dark:border-blue-700",
  returned:
    "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-amber-300 dark:border-amber-700",
  draft: "bg-muted text-muted-foreground border-border",
};

const MONTH_NAMES = [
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

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function AttendanceCalendar({ rows, month, onMonthChange }: Props) {
  // Build a map of date (YYYY-MM-DD) -> best status
  const byDate = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of rows) {
      const d = r.attendance_date.slice(0, 10);
      const prev = m.get(d);
      const cur = r.status || "draft";
      if (!prev || (STATUS_RANK[cur] ?? 0) > (STATUS_RANK[prev] ?? 0)) {
        m.set(d, cur);
      }
    }
    return m;
  }, [rows]);

  const [yearPart, monthPart] = month.split("-");
  const year = Number(yearPart) || new Date().getFullYear();
  const monthIdx = Number(monthPart) || new Date().getMonth() + 1;
  const firstDay = new Date(year, monthIdx - 1, 1);
  const daysInMonth = new Date(year, monthIdx, 0).getDate();
  // JS getDay: 0=Sun ... 6=Sat. We want Mon=0.
  const startOffset = (firstDay.getDay() + 6) % 7;

  const cells: (number | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const todayStr = new Date().toISOString().slice(0, 10);

  const shiftMonth = (delta: number) => {
    const d = new Date(year, monthIdx - 1 + delta, 1);
    onMonthChange(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Attendance Calendar</h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="p-1.5 rounded-lg border border-border hover:bg-muted text-muted-foreground"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-foreground min-w-[140px] text-center">
            {MONTH_NAMES[monthIdx - 1]} {year}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="p-1.5 rounded-lg border border-border hover:bg-muted text-muted-foreground"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {DOW.map((d) => (
          <div key={d} className="text-center text-[10px] font-semibold text-muted-foreground py-1">
            {d}
          </div>
        ))}
        {cells.map((day, i) => {
          if (day === null) return <div key={`e-${i}`} />;
          const dateStr = `${month}-${String(day).padStart(2, "0")}`;
          const status = byDate.get(dateStr);
          const isToday = dateStr === todayStr;
          return (
            <div
              key={dateStr}
              title={status ? `${dateStr} — ${status}` : dateStr}
              className={[
                "h-12 rounded-lg border flex flex-col items-center justify-center text-xs font-medium",
                status ? DAY_CLASSES[status] : "border-border/60 text-muted-foreground/60",
                isToday ? "ring-2 ring-ring" : "",
              ].join(" ")}
            >
              <span>{day}</span>
              {status && (
                <span className="text-[9px] uppercase tracking-wide opacity-80">
                  {status.slice(0, 4)}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
        {(["reviewed", "submitted", "returned", "draft"] as const).map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className={`inline-block w-3 h-3 rounded border ${DAY_CLASSES[s]}`} />
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </span>
        ))}
      </div>
    </div>
  );
}

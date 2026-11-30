/**
 * attendance-exports — client-side export of a staff member's monthly
 * attendance summary to a signed PDF (via print) or CSV (download).
 *
 * Uses real emis_attendance_records rows only. No fabricated figures.
 */

export interface AttendanceExportRow {
  attendance_date: string;
  record_type: string;
  time_in: string | null;
  time_out: string | null;
  status: string | null;
  source_note: string | null;
}

interface ExportInput {
  staffName: string;
  staffId: string | null;
  department: string;
  monthLabel: string;
  rows: AttendanceExportRow[];
}

const PRETTY_STATUS: Record<string, string> = {
  draft: "Draft",
  submitted: "Submitted",
  reviewed: "Reviewed",
  returned: "Returned",
};

function prettyDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/* ------------------------------------------------------------------ */
/* CSV export                                                          */
/* ------------------------------------------------------------------ */
function downloadCSV(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function csvCell(v: string): string {
  if (v.includes(",") || v.includes('"') || v.includes("\n")) {
    return `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}

export function exportAttendanceCSV(input: ExportInput): void {
  const { staffName, staffId, department, monthLabel, rows } = input;
  const header = [
    "Date",
    "Day",
    "Record Type",
    "Time In",
    "Time Out",
    "Status",
    "Remarks",
  ];
  const lines: string[] = [];
  lines.push(`Edunite2Serve IMS — Monthly Attendance Summary`);
  lines.push(`Staff,${csvCell(staffName)}`);
  lines.push(`Staff ID,${csvCell(staffId || "")}`);
  lines.push(`Department,${csvCell(department)}`);
  lines.push(`Period,${csvCell(monthLabel)}`);
  lines.push("");
  lines.push(header.map(csvCell).join(","));
  for (const r of rows) {
    lines.push(
      [
        csvCell(r.attendance_date),
        csvCell(prettyDate(r.attendance_date).split(" ")[0]),
        csvCell(r.record_type),
        csvCell(r.time_in || ""),
        csvCell(r.time_out || ""),
        csvCell(PRETTY_STATUS[r.status || ""] || r.status || ""),
        csvCell(r.source_note || ""),
      ].join(","),
    );
  }
  const filename = `attendance_${staffName.replace(/\s+/g, "_")}_${monthLabel.replace(/\s+/g, "_")}.csv`;
  downloadCSV(filename, lines.join("\n"));
}

/* ------------------------------------------------------------------ */
/* PDF export (print-to-PDF via a styled hidden window)               */
/* ------------------------------------------------------------------ */
export function exportAttendancePDF(input: ExportInput): void {
  const { staffName, staffId, department, monthLabel, rows } = input;

  const reviewed = rows.filter((r) => r.status === "reviewed").length;
  const submitted = rows.filter((r) => r.status === "submitted").length;
  const returned = rows.filter((r) => r.status === "returned").length;
  const draft = rows.filter((r) => r.status === "draft").length;
  const totalDays = rows.length;

  const rowsHtml = rows
    .map(
      (r) => `<tr>
        <td>${prettyDate(r.attendance_date)}</td>
        <td>${r.time_in || "—"}</td>
        <td>${r.time_out || "—"}</td>
        <td><span class="badge ${r.status || ""}">${PRETTY_STATUS[r.status || ""] || r.status || "—"}</span></td>
        <td>${(r.source_note || "").replace(/</g, "&lt;")}</td>
      </tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Attendance Summary — ${staffName} — ${monthLabel}</title>
<style>
  @page { size: A4 landscape; margin: 16mm; }
  * { box-sizing: border-box; }
  body { font-family: 'Mulish', 'Segoe UI', Arial, sans-serif; color: #1f2937; margin: 0; padding: 24px; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0f766e; padding-bottom: 12px; margin-bottom: 18px; }
  .header h1 { font-size: 20px; margin: 0 0 4px; color: #0f766e; }
  .header .org { font-size: 13px; color: #4b5563; }
  .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 24px; margin-bottom: 18px; font-size: 13px; }
  .meta .label { color: #6b7280; font-weight: 600; }
  .stats { display: flex; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
  .stat { border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px 16px; min-width: 90px; }
  .stat .n { font-size: 22px; font-weight: 800; color: #0f766e; }
  .stat .l { font-size: 11px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.04em; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { background: #f3f4f6; text-align: left; padding: 8px 10px; border-bottom: 2px solid #e5e7eb; font-size: 11px; text-transform: uppercase; letter-spacing: 0.03em; color: #374151; }
  td { padding: 8px 10px; border-bottom: 1px solid #f3f4f6; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; }
  .badge.reviewed { background: #d1fae5; color: #065f46; }
  .badge.submitted { background: #dbeafe; color: #1e40af; }
  .badge.returned { background: #fef3c7; color: #92400e; }
  .badge.draft { background: #f3f4f6; color: #4b5563; }
  .footer { margin-top: 24px; font-size: 11px; color: #9ca3af; border-top: 1px solid #e5e7eb; padding-top: 10px; }
  .sign { margin-top: 28px; display: flex; gap: 80px; font-size: 12px; }
  .sign .line { border-top: 1px solid #9ca3af; width: 200px; padding-top: 6px; color: #6b7280; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>Edunite2Serve IMS</h1>
      <div class="org">Monthly Attendance Summary</div>
    </div>
    <div style="text-align:right; font-size:12px; color:#6b7280;">
      <div><strong>${monthLabel}</strong></div>
      <div>Generated: ${new Date().toLocaleString("en-GB", { timeZone: "Africa/Blantyre" })}</div>
    </div>
  </div>

  <div class="meta">
    <div><span class="label">Staff:</span> ${staffName}</div>
    <div><span class="label">Staff ID:</span> ${staffId || "—"}</div>
    <div><span class="label">Department:</span> ${department || "—"}</div>
    <div><span class="label">Records:</span> ${totalDays} day(s)</div>
  </div>

  <div class="stats">
    <div class="stat"><div class="n">${reviewed}</div><div class="l">Reviewed</div></div>
    <div class="stat"><div class="n">${submitted}</div><div class="l">Submitted</div></div>
    <div class="stat"><div class="n">${returned}</div><div class="l">Returned</div></div>
    <div class="stat"><div class="n">${draft}</div><div class="l">Drafts</div></div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Date</th><th>Time In</th><th>Time Out</th><th>Status</th><th>Remarks</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || `<tr><td colspan="5" style="text-align:center;color:#9ca3af;padding:24px;">No attendance records for this period.</td></tr>`}
    </tbody>
  </table>

  <div class="sign">
    <div>
      <div class="line">Staff Signature</div>
    </div>
    <div>
      <div class="line">HR Reviewer</div>
    </div>
  </div>

  <div class="footer">
    This document was generated from authenticated Edunite2Serve IMS records. Figures reflect
    actual saved attendance submissions only.
  </div>

  <script>
    window.onload = function () { window.print(); };
  </script>
</body>
</html>`;

  const w = window.open("", "_blank");
  if (!w) {
    // Pop-up blocked — fall back to CSV
    exportAttendanceCSV(input);
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
}

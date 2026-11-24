import { useState } from "react";
import { SectionCard, PrimaryButton, SecondaryButton, EmptyState } from "../ui-primitives";
import { downloadTextDocument } from "../../file-utils";
import { supabase } from "@/integrations/supabase/client";
import { departments, errorMessage, field, today, type Workspace } from "./workspace";
const columns = ["Staff ID", "Name", "Department", "Period / date", "Record", "Status"];
export function Reports({ data }: { data: Workspace }) {
  const staff = data.staff.filter((s) => s.managed);
  const [dept, setDept] = useState(""),
    [start, setStart] = useState(() => today().slice(0, 7) + "-01"),
    [end, setEnd] = useState(today),
    [kind, setKind] = useState("Staff documents");
  const [rows, setRows] = useState<string[][] | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const allowed = staff.filter((s) => !dept || s.department === dept);
  const totals = new Map<string, number>();
  for (const record of rows ?? []) {
    const leaveDays = kind === "Attendance" && record[4] === "Approved leave";
    const label = leaveDays
      ? "Approved leave days"
      : kind === "Staff documents"
        ? "Document versions"
        : (record[5] ?? "");
    totals.set(label, (totals.get(label) ?? 0) + (leaveDays ? parseInt(record[5]!, 10) : 1));
  }
  async function generate(exporting: boolean) {
    setBusy(true);
    setError("");
    try {
      const result = await (supabase.rpc as any)("emis_hr_report", {
        p_kind: kind,
        p_from: start,
        p_to: end,
        p_department: dept,
        p_export: exporting,
      });
      if (result.error) throw result.error;
      const records = result.data as string[][];
      setRows(records);
      if (exporting) {
        const csv = [columns, ...records]
          .map((cells) =>
            cells
              .map((raw) => {
                const value = /^\s*[=+@-]|^[\t\r\n]/.test(raw) ? "'" + raw : raw;
                return '"' + value.replaceAll('"', '""') + '"';
              })
              .join(","),
          )
          .join("\r\n");
        downloadTextDocument(
          "HR-" + kind + "-" + start + "-" + end + ".csv",
          "\uFEFF" + csv,
          "text/csv;charset=utf-8",
        );
      }
    } catch (err) {
      setError(errorMessage(err));
      setRows(null);
    } finally {
      setBusy(false);
    }
  }
  return (
    <SectionCard title="HR reports" bodyClassName="space-y-4">
      <form
        onChange={() => setRows(null)}
        onSubmit={(e) => {
          e.preventDefault();
          void generate(false);
        }}
      >
        <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label>
            Report
            <select
              aria-label="Report"
              className={field}
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              {["Staff documents", "Leave", "Attendance", "Pending HR actions"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Department
            <select className={field} value={dept} onChange={(e) => setDept(e.target.value)}>
              <option value="">All permitted departments</option>
              {departments(staff).map(([v, n]) => (
                <option key={v} value={v}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            From
            <input
              className={field}
              type="date"
              required
              max={end}
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
          <label>
            To
            <input
              className={field}
              type="date"
              required
              min={start}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </label>
          <PrimaryButton>Generate report</PrimaryButton>
          {rows && allowed.length > 0 && allowed.every((s) => s.export) && (
            <SecondaryButton type="button" onClick={() => void generate(true)}>
              Export CSV
            </SecondaryButton>
          )}
        </fieldset>
      </form>
      {error && <p role="alert">{error}</p>}
      {rows && (
        <>
          <p>
            {rows.length} matching records · {new Set(rows.map((r) => r[0])).size} staff represented
          </p>
          {!!totals.size && (
            <dl className="flex flex-wrap gap-3">
              {Array.from(totals, ([label, value]) => (
                <div className="rounded-md bg-muted px-3 py-2" key={label}>
                  <dt className="text-sm">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {rows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    {columns.map((c) => (
                      <th className="p-2" key={c}>
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr className="border-t" key={i}>
                      {r.map((v, j) => (
                        <td className="p-2" key={j}>
                          {v}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState message="No records match this report." />
          )}
        </>
      )}
    </SectionCard>
  );
}

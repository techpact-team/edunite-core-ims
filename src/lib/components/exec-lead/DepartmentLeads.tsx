/**
 * Executive — Department Leads application.
 * Shows actual configured departments and their assigned Leads.
 */
import { useMemo, useState } from "react";
import type { DeptRow, StaffRow, ExecReport, TaskRow } from "./execShared";
import { StatusBadge, EmptyState } from "./execUi";

export function DepartmentLeads({
  departments,
  staff,
  reports,
  tasks,
  onOpenReport,
}: {
  departments: DeptRow[];
  staff: StaffRow[];
  reports: ExecReport[];
  tasks: TaskRow[];
  onOpenReport?: ((id: string) => void) | undefined;
}) {
  const [selectedLead, setSelectedLead] = useState<string | null>(null);

  const rows = useMemo(() => {
    return departments
      .map((dept) => {
        const lead = staff.find((s) => s.staff_id === dept.lead_staff_id) || null;
        const deptReports = reports.filter((r) => r.department_code === dept.code);
        const pending = deptReports.filter((r) => r.status === "submitted").length;
        const openTasks = tasks.filter(
          (t) =>
            t.assigned_to_staff_id === dept.lead_staff_id &&
            (t.progression === "todo" || t.progression === "in_progress"),
        ).length;
        return { dept, lead, submitted: deptReports.length, pending, openTasks };
      })
      .sort((a, b) => a.dept.name.localeCompare(b.dept.name));
  }, [departments, staff, reports, tasks]);

  const selected = rows.find((r) => r.lead?.staff_id === selectedLead) || null;
  const selectedReports = selected
    ? reports.filter((r) => r.department_code === selected.dept.code)
    : [];

  return (
    <div className="space-y-4">
      <h2 className="text-base font-bold text-foreground">Department Leads</h2>
      {rows.length === 0 ? (
        <EmptyState text="No departments with assigned leads have been configured yet." />
      ) : (
        <div className="border border-border rounded-2xl bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="text-left font-semibold px-4 py-3">Name</th>
                <th className="text-left font-semibold px-4 py-3">Email</th>
                <th className="text-left font-semibold px-4 py-3">Position</th>
                <th className="text-left font-semibold px-4 py-3">Department</th>
                <th className="text-center font-semibold px-4 py-3">Submitted</th>
                <th className="text-center font-semibold px-4 py-3">Pending</th>
                <th className="text-center font-semibold px-4 py-3">Open Tasks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(({ dept, lead, submitted, pending, openTasks }) => (
                <tr
                  key={dept.code}
                  onClick={() => setSelectedLead(lead?.staff_id ?? null)}
                  className={`cursor-pointer hover:bg-muted/30 ${selectedLead === lead?.staff_id ? "bg-muted/40" : ""}`}
                >
                  <td className="px-4 py-3 font-medium text-foreground">
                    {lead?.full_name ?? (
                      <span className="text-muted-foreground italic">Unassigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {lead?.email ? (
                      <a
                        href={`mailto:${lead.email}`}
                        onClick={(e) => e.stopPropagation()}
                        className="hover:text-foreground underline decoration-dotted"
                      >
                        {lead.email}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{lead?.position ?? "—"}</td>
                  <td className="px-4 py-3">{dept.name}</td>
                  <td className="px-4 py-3 text-center">{submitted}</td>
                  <td className="px-4 py-3 text-center">
                    {pending > 0 ? <span className="font-bold text-[#EA751B]">{pending}</span> : 0}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {openTasks > 0 ? (
                      <span className="font-bold text-[#007F86]">{openTasks}</span>
                    ) : (
                      0
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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

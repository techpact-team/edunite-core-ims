/**
 * HRStaffRoster — complete personnel roster with job descriptions.
 *
 * Shown on the HR People tab. Renders every staff member with their employee
 * id, name, job title, position within the hierarchy, department, employment
 * status, contract period, leave balance, emergency contact and reporting
 * supervisor — all from the live IMS state, with no fictional records.
 *
 * Searchable and exportable (CSV) for HR administration.
 */
import { useState, useMemo } from "react";
import { Users, Search, Download } from "lucide-react";
import { useIMS } from "../../ims-context";
import { PageHeader, PrimaryButton, SectionCard, StatusBadge, RefChip } from "../ui-primitives";
import { downloadCSV } from "../exec-lead/execHelpers";

export function HRStaffRoster() {
  const { state } = useIMS();
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return state.users;
    return state.users.filter((u) =>
      [u.name, u.employeeId, u.jobTitle, u.position ?? "", u.departmentId, u.email]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [state.users, q]);

  const exportRoster = () => {
    const header = [
      "Employee ID",
      "Name",
      "Email",
      "Job Title",
      "Position",
      "Department",
      "Employment Status",
      "Contract Start",
      "Contract End",
      "Annual Leave",
      "Sick Leave",
      "Supervisor",
    ];
    const sup = (id?: string) => state.users.find((u) => u.id === id)?.name ?? "—";
    const data = rows.map((u) => [
      u.employeeId,
      u.name,
      u.email,
      u.jobTitle,
      u.position ?? "—",
      u.departmentId,
      u.employmentStatus,
      u.contractStartDate,
      u.contractEndDate,
      String(u.leaveBalance.annual),
      String(u.leaveBalance.sick),
      sup(u.supervisorId),
    ]);
    downloadCSV(`emis-hr-staff-roster_${new Date().toISOString().split("T")[0]}.csv`, [
      header,
      ...data,
    ]);
  };

  return (
    <SectionCard
      title="Staff Roster & Job Descriptions"
      description="Complete personnel records — roles, positions, departments, contracts, leave and reporting lines"
      icon={Users}
      bodyClassName="space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, role, department…"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <PrimaryButton onClick={exportRoster} disabled={rows.length === 0}>
          <Download className="w-4 h-4" /> Export Roster (CSV)
        </PrimaryButton>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">
          No staff match your search.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-xs">
            <thead className="bg-muted/40 text-muted-foreground uppercase tracking-wider">
              <tr>
                <th className="text-left font-bold px-3 py-2">Employee</th>
                <th className="text-left font-bold px-3 py-2">Job Title</th>
                <th className="text-left font-bold px-3 py-2">Position</th>
                <th className="text-left font-bold px-3 py-2">Department</th>
                <th className="text-left font-bold px-3 py-2">Status</th>
                <th className="text-left font-bold px-3 py-2">Contract</th>
                <th className="text-left font-bold px-3 py-2">Leave Bal.</th>
                <th className="text-left font-bold px-3 py-2">Reports To</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((u) => {
                const supervisor = state.users.find((s) => s.id === u.supervisorId);
                return (
                  <tr key={u.id} className="hover:bg-muted/20">
                    <td className="px-3 py-2">
                      <div className="font-semibold text-foreground">{u.name}</div>
                      <RefChip>{u.employeeId}</RefChip>
                    </td>
                    <td className="px-3 py-2 text-foreground">{u.jobTitle}</td>
                    <td className="px-3 py-2 text-muted-foreground">{u.position ?? "—"}</td>
                    <td className="px-3 py-2 text-muted-foreground">{u.departmentId}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={u.employmentStatus} />
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {u.contractStartDate} → {u.contractEndDate}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {u.leaveBalance.annual} ann · {u.leaveBalance.sick} sick
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{supervisor?.name ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

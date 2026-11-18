import React, { useState, useMemo } from "react";
import {
  Users,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Shield,
  FileText,
  Building2,
  MapPin,
  ExternalLink,
} from "lucide-react";
import type { SuperAdminStaffItem } from "@/lib/superadmin.functions";

interface StaffRosterTabProps {
  staffList: SuperAdminStaffItem[];
  onSelectDepartment?: (deptCode: string) => void;
}

export function StaffRosterTab({ staffList, onSelectDepartment }: StaffRosterTabProps) {
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState<string>("ALL");
  const [selectedRegion, setSelectedRegion] = useState<string>("ALL");

  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        s.staffId.toLowerCase().includes(q) ||
        s.fullName.toLowerCase().includes(q) ||
        s.position.toLowerCase().includes(q) ||
        (s.email && s.email.toLowerCase().includes(q));

      const matchesDept = selectedDept === "ALL" || s.departmentCode === selectedDept;
      const matchesRegion =
        selectedRegion === "ALL" ||
        (selectedRegion === "NONE" ? !s.region : s.region === selectedRegion);

      return matchesSearch && matchesDept && matchesRegion;
    });
  }, [staffList, search, selectedDept, selectedRegion]);

  const departments = useMemo(() => {
    const map = new Map<string, { code: string; name: string; count: number }>();
    for (const s of staffList) {
      const existing = map.get(s.departmentCode);
      if (existing) {
        existing.count++;
      } else {
        map.set(s.departmentCode, {
          code: s.departmentCode,
          name: s.departmentName,
          count: 1,
        });
      }
    }
    return Array.from(map.values());
  }, [staffList]);

  return (
    <div className="space-y-6">
      {/* Overview header */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-foreground text-base flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-500" />
            Official EMIS Staff Roster (D01–D33)
          </h3>
          <p className="text-sm text-muted-foreground mt-0.5">
            The immutable 33 staff register across 8 departments. Names, positions, and staff IDs are permanent records.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
            {staffList.length} Roster Records
          </span>
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
            8 Departments
          </span>
        </div>
      </div>

      {/* Department summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {departments.map((d) => (
          <button
            key={d.code}
            onClick={() => setSelectedDept(selectedDept === d.code ? "ALL" : d.code)}
            className={`p-2.5 rounded-lg border text-left transition-all ${
              selectedDept === d.code
                ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200"
                : "border-border bg-card text-muted-foreground hover:border-emerald-400 hover:text-foreground"
            }`}
          >
            <div className="text-[11px] font-bold uppercase truncate">{d.code}</div>
            <div className="text-lg font-bold text-foreground mt-0.5">{d.count}</div>
            <div className="text-[10px] text-muted-foreground truncate">{d.name}</div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by staff ID (e.g. D01), name, position, or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border bg-background focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="text-xs rounded-lg border border-border bg-background px-3 py-2 font-medium focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Departments (8)</option>
            {departments.map((d) => (
              <option key={d.code} value={d.code}>
                {d.name} ({d.count})
              </option>
            ))}
          </select>

          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="text-xs rounded-lg border border-border bg-background px-3 py-2 font-medium focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Regions</option>
            <option value="Central">Central Region</option>
            <option value="Northern">Northern Region</option>
            <option value="Southern">Southern Region</option>
            <option value="NONE">No Region Assigned</option>
          </select>
        </div>
      </div>

      {/* Roster Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground uppercase">
                <th className="py-3 px-4">Staff ID</th>
                <th className="py-3 px-4">Full Name</th>
                <th className="py-3 px-4">Position</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Assigned Dashboard</th>
                <th className="py-3 px-4">Region</th>
                <th className="py-3 px-4">Auth Account</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-muted-foreground text-sm">
                    No roster staff members match your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((staff) => (
                  <tr key={staff.staffId} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400">
                      {staff.staffId}
                    </td>
                    <td className="py-3 px-4 font-medium text-foreground">
                      {staff.fullName}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground text-xs">
                      {staff.position}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-muted text-foreground">
                        <Building2 className="w-3 h-3 text-muted-foreground" />
                        {staff.departmentName}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-muted-foreground">
                      {staff.dashboardName}
                    </td>
                    <td className="py-3 px-4 text-xs text-muted-foreground">
                      {staff.region ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-medium">
                          <MapPin className="w-3 h-3" />
                          {staff.region}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {staff.authUserId ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" />
                          Bound ({staff.isActive ? "Active" : "Suspended"})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          Unbound
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Roster Policy Note */}
      <div className="p-4 rounded-xl border border-border/80 bg-muted/20 text-xs text-muted-foreground space-y-1">
        <p className="font-semibold text-foreground">EMIS Staff Identity Policy:</p>
        <p>
          Staff records D01 through D33 are immutable references stored in <code>emis_staff</code>. 
          When an employee account is created, it binds to their existing Staff ID via <code>emis_staff_auth_bindings</code>. 
          Permissions and role assignments are linked to this permanent ID, ensuring historical work items, financial requests, and approvals remain intact regardless of position changes.
        </p>
      </div>
    </div>
  );
}

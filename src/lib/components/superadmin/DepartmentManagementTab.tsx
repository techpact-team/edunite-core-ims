import React, { useState } from "react";
import { Building2, LayoutDashboard, ChevronDown, ChevronRight } from "lucide-react";
import type { SuperAdminStaffItem } from "@/lib/superadmin.functions";

interface DepartmentManagementTabProps {
  staffList: SuperAdminStaffItem[];
}

interface DeptDefinition {
  code: string;
  name: string;
  description: string;
  expectedStaffCount: number;
}

const DEPARTMENTS: DeptDefinition[] = [
  {
    code: "ADMIN",
    name: "Admin",
    description: "Executive coordination, operations overview, and leadership support.",
    expectedStaffCount: 3,
  },
  {
    code: "FINANCE",
    name: "Finance",
    description: "Financial review, payment processing, advance tracking, and reconciliation.",
    expectedStaffCount: 3,
  },
  {
    code: "ENTERPRISE",
    name: "Edunite2serve Enterprise",
    description: "Enterprise operations, demand coordination, Afripads requests, and delivery.",
    expectedStaffCount: 4,
  },
  {
    code: "FARM_STEW",
    name: "FARM STEW",
    description: "Regional programme coordination (Central, Northern), capacity building, Tier 3, and data systems.",
    expectedStaffCount: 8,
  },
  {
    code: "MEAL",
    name: "MEAL",
    description: "Monitoring, Evaluation, Accountability and Learning across all organizational results.",
    expectedStaffCount: 3,
  },
  {
    code: "VLC",
    name: "VLC",
    description: "Virtual Learning Centre: technical analysis, learner engagement, recruitment, and translation.",
    expectedStaffCount: 8,
  },
  {
    code: "EDUNITE",
    name: "Edunite",
    description: "Recruitment leadership, ICT and marketing coordination, and design work.",
    expectedStaffCount: 3,
  },
  {
    code: "GIVE_HOPE",
    name: "GIVE-HOPE",
    description: "Programme operations, community assistance, and activity tracking.",
    expectedStaffCount: 1,
  },
];

export function DepartmentManagementTab({ staffList }: DepartmentManagementTabProps) {
  const [expandedDept, setExpandedDept] = useState<string | null>("ADMIN");

  const toggleDept = (code: string) => {
    setExpandedDept((prev) => (prev === code ? null : code));
  };

  return (
    <div className="space-y-6">
      {/* Overview header */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-foreground text-lg flex items-center gap-2">
            <Building2 className="w-5 h-5 text-emerald-500" />
            <span>The 8 Approved Organizational Departments</span>
          </h3>
          <p className="text-sm text-muted-foreground mt-0.5">
            Initialized strictly from the approved EMIS roster. All 33 staff members map to one of these 8 departments.
          </p>
        </div>
        <div className="px-3 py-1.5 rounded-lg border border-border bg-muted/50 text-xs font-semibold text-foreground">
          Total: 33 Positions Assigned
        </div>
      </div>

      {/* Accordion / Card List */}
      <div className="space-y-3">
        {DEPARTMENTS.map((dept) => {
          const deptStaff = staffList.filter((s) => s.departmentCode === dept.code);
          const activeCount = deptStaff.filter((s) => s.authUserId && s.isActive).length;
          const isExpanded = expandedDept === dept.code;

          return (
            <div
              key={dept.code}
              className="rounded-xl border border-border bg-card overflow-hidden shadow-sm transition-all"
            >
              <button
                onClick={() => toggleDept(dept.code)}
                className="w-full p-4 flex items-center justify-between hover:bg-muted/30 text-left transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground text-base">
                        {dept.name}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-mono">
                        {dept.code}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                      {dept.description}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="hidden sm:flex items-center gap-3 text-xs">
                    <span className="text-muted-foreground">
                      Roster:{" "}
                      <strong className="text-foreground">
                        {deptStaff.length} / {dept.expectedStaffCount}
                      </strong>
                    </span>
                    <span className="text-muted-foreground">
                      Active Accounts:{" "}
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        {activeCount}
                      </strong>
                    </span>
                  </div>
                  {isExpanded ? (
                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-border/60 bg-muted/10 p-4 space-y-3">
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Assigned Staff Members & Dashboards
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {deptStaff.map((staff) => {
                      const status = staff.authUserId
                        ? staff.isActive
                          ? "active"
                          : "suspended"
                        : "pending_setup";

                      return (
                        <div
                          key={staff.staffId}
                          className="p-3 rounded-lg border border-border/60 bg-card flex items-start justify-between gap-2"
                        >
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                {staff.staffId}
                              </span>
                              <span className="font-semibold text-foreground text-sm">
                                {staff.fullName}
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5">
                              {staff.position}
                            </div>
                            <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-1.5">
                              <LayoutDashboard className="w-3 h-3 text-muted-foreground" />
                              <span>Dashboard: </span>
                              <span className="font-medium text-foreground">
                                {staff.dashboardName}
                              </span>
                            </div>
                          </div>

                          <div className="text-right">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                                status === "active"
                                  ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300"
                                  : status === "suspended"
                                  ? "bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300"
                                  : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {status === "active"
                                ? "Active"
                                : status === "suspended"
                                ? "Suspended"
                                : "Not Bound"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

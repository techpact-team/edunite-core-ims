import React, { useState } from "react";
import { useIMS } from "../ims-context";
import {
  BookOpen,
  ShieldCheck,
  Download,
  CheckCircle2,
  AlertCircle,
  Building,
  Plus,
  FileStack,
} from "lucide-react";
import {
  PolicyDocument,
  Department,
  AuditTrailLog,
  SystemNotification,
  FormCatalogEntry,
} from "../ims-types";
import { HR_FORM_CATALOG, FINANCE_FORM_CATALOG, formsForRole } from "../data/form-catalog";

export function GovernanceAndReports({
  view,
}: {
  view: "policies" | "departments" | "audit" | "notifications" | "forms";
}) {
  const {
    state,
    currentUser,
    acknowledgePolicy,
    markNotificationRead,
    addDepartment,
    downloadPolicy,
  } = useIMS();

  // Add Dept state
  const [newDeptName, setNewDeptName] = useState("");
  const [newDeptCode, setNewDeptCode] = useState("");
  const [newDeptHead, setNewDeptHead] = useState("");
  const [newDeptBudget, setNewDeptBudget] = useState(50000);
  const [newDeptDesc, setNewDeptDesc] = useState("");

  const handleAddDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim() || !newDeptCode.trim()) return;
    addDepartment({
      name: newDeptName,
      code: newDeptCode.toUpperCase(),
      headEmployeeId: "E2S-001",
      headName: newDeptHead || "Dr. Miriam Mwangi",
      budgetAllocated: Number(newDeptBudget),
      currency: "USD",
      description: newDeptDesc || "New operational unit",
      active: true,
    });
    setNewDeptName("");
    setNewDeptCode("");
    setNewDeptHead("");
  };

  return (
    <div className="space-y-6">
      {view === "policies" && (
        <div className="space-y-4">
          <div className="bg-card p-5 rounded-xl border border-border space-y-1">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              Central Policies & Procedures Library (Read-Only Official Repository)
            </h3>
            <p className="text-xs text-muted-foreground">
              Employees can read, download and acknowledge policies. Version control prevents silent
              overwriting.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {state.policies.map((pol: PolicyDocument) => {
              const acknowledged = currentUser.acknowledgedPolicyIds.includes(pol.id);
              return (
                <div
                  key={pol.id}
                  className="p-5 rounded-xl border border-border bg-card space-y-3 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-primary">{pol.reference}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                        pol.isProposed
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      }`}
                    >
                      {pol.status}
                    </span>
                  </div>

                  <h4 className="font-bold text-sm text-foreground">{pol.title}</h4>
                  <p className="text-muted-foreground text-[11px]">{pol.summary}</p>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground border-y border-border py-2">
                    <div>
                      Owner:{" "}
                      <span className="text-foreground font-medium">{pol.documentOwner}</span>
                    </div>
                    <div>
                      Version:{" "}
                      <span className="text-foreground font-mono font-bold">{pol.version}</span>
                    </div>
                    <div>
                      Effective: <span className="text-foreground">{pol.effectiveDate}</span>
                    </div>
                    <div>
                      Review Due: <span className="text-foreground">{pol.reviewDate}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    {pol.acknowledgementRequired && (
                      <div>
                        {acknowledged ? (
                          <span className="text-emerald-600 font-bold flex items-center gap-1 text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Formally Acknowledged
                          </span>
                        ) : (
                          <button
                            onClick={() => acknowledgePolicy(pol.id)}
                            className="px-3 py-1 rounded bg-primary text-primary-foreground font-semibold hover:bg-primary/90 text-[11px]"
                          >
                            Acknowledge Receipt & Compliance
                          </button>
                        )}
                      </div>
                    )}
                    <button
                      onClick={() => downloadPolicy(pol.reference, pol.title)}
                      className="px-2.5 py-1 rounded bg-secondary text-secondary-foreground font-semibold hover:bg-secondary/80 flex items-center gap-1 text-[11px]"
                    >
                      <Download className="w-3 h-3" /> PDF
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "departments" && (
        <div className="space-y-6">
          <div className="bg-card p-5 rounded-xl border border-border shadow-xs space-y-4">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Building className="w-4 h-4 text-primary" />
              Edunite2Serve Departmental Matrix & Reporting Structure
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {state.departments.map((d: Department) => (
                <div key={d.id} className="p-4 rounded-xl border border-border bg-card space-y-2">
                  <div className="flex justify-between items-center font-bold">
                    <span className="font-mono text-primary">{d.code}</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">
                      {d.employeeCount} Personnel
                    </span>
                  </div>
                  <h4 className="font-bold text-foreground">{d.name}</h4>
                  <div className="text-muted-foreground">
                    Department Head:{" "}
                    <span className="font-semibold text-foreground">{d.headName}</span>
                  </div>
                  <div className="text-muted-foreground">
                    Budget Allocated:{" "}
                    <span className="font-semibold text-foreground">
                      ${d.budgetAllocated.toLocaleString()}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">{d.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Add Department Form for System Admin */}
          {(currentUser.role === "system_admin" || currentUser.role === "executive_director") && (
            <div className="bg-card p-5 rounded-xl border border-border shadow-xs space-y-3 text-xs">
              <h4 className="font-bold text-sm text-foreground flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-primary" /> Configure New Department
              </h4>
              <form
                onSubmit={handleAddDept}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
              >
                <input
                  type="text"
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder="Department Name"
                  className="p-2 border border-border rounded bg-background"
                  required
                />
                <input
                  type="text"
                  value={newDeptCode}
                  onChange={(e) => setNewDeptCode(e.target.value)}
                  placeholder="Code (e.g. M&E)"
                  className="p-2 border border-border rounded bg-background"
                  required
                />
                <input
                  type="text"
                  value={newDeptHead}
                  onChange={(e) => setNewDeptHead(e.target.value)}
                  placeholder="Head of Department"
                  className="p-2 border border-border rounded bg-background"
                  required
                />
                <button
                  type="submit"
                  className="p-2 bg-primary text-primary-foreground font-semibold rounded hover:bg-primary/90"
                >
                  Save Department
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {view === "audit" && (
        <div className="bg-card p-5 rounded-xl border border-border shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" />
              Immutable System Audit Logs & Compliance Trails
            </h3>
            <span className="text-muted-foreground">Read-Only Forensic Audit Register</span>
          </div>

          <div className="space-y-2">
            {state.auditLogs.map((log: AuditTrailLog) => (
              <div
                key={log.id}
                className="p-3 border border-border rounded-lg bg-card flex flex-col md:flex-row md:items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-primary font-bold">{log.timestamp}</span>
                    <span className="px-1.5 py-0.2 rounded font-bold text-[10px] bg-muted uppercase">
                      {log.action}
                    </span>
                    <span className="font-mono text-muted-foreground">{log.recordRef}</span>
                  </div>
                  <div className="text-foreground font-medium">{log.details}</div>
                </div>
                <div className="text-right text-[11px] text-muted-foreground">
                  <div>
                    Actor: <span className="text-foreground font-semibold">{log.actorName}</span> (
                    {log.actorRole})
                  </div>
                  <div className="font-mono text-[10px]">{log.ipAddress}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === "notifications" && (
        <div className="bg-card p-5 rounded-xl border border-border shadow-xs space-y-4 text-xs">
          <h3 className="font-bold text-sm text-foreground">
            Role-Based System Notifications & Pending Reminders
          </h3>
          <div className="space-y-2">
            {state.notifications.map((n: SystemNotification) => (
              <div
                key={n.id}
                className={`p-3.5 rounded-xl border transition-colors flex items-start justify-between gap-3 ${
                  n.read
                    ? "bg-muted/10 border-border opacity-70"
                    : "bg-card border-primary/40 shadow-xs"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-foreground">{n.title}</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-primary/10 text-primary font-bold uppercase">
                      {n.module}
                    </span>
                    <span className="text-[10px] text-muted-foreground">{n.createdAt}</span>
                  </div>
                  <p className="text-muted-foreground text-[11px]">{n.description}</p>
                </div>
                {!n.read && (
                  <button
                    onClick={() => markNotificationRead(n.id)}
                    className="px-2.5 py-1 rounded bg-secondary text-secondary-foreground font-semibold hover:bg-secondary/80 text-[11px] whitespace-nowrap"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {view === "forms" && (
        <div className="space-y-6">
          <div className="bg-card p-5 rounded-xl border border-border space-y-1">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <FileStack className="w-4 h-4 text-primary" />
              Digital Form Catalogue — 26 HR Forms & F01–F48 Finance Records
            </h3>
            <p className="text-xs text-muted-foreground">
              Forms are filtered by your role and the approved authority matrix. Employee-accessible
              forms are shown to staff; administrator-only forms are restricted.
            </p>
          </div>

          <FormCatalogueSection
            title="HR Forms (HR-01 to HR-26)"
            entries={HR_FORM_CATALOG}
            role={currentUser.role}
          />
          <FormCatalogueSection
            title="Finance Forms (F01 to F48)"
            entries={FINANCE_FORM_CATALOG}
            role={currentUser.role}
          />
        </div>
      )}
    </div>
  );
}

function FormCatalogueSection({
  title,
  entries,
  role,
}: {
  title: string;
  entries: FormCatalogEntry[];
  role: string;
}) {
  const visible = formsForRole(role as any).filter((e) => entries.some((x) => x.code === e.code));
  return (
    <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-3">
      <h4 className="font-bold text-sm text-foreground">
        {title}{" "}
        <span className="text-[11px] font-normal text-muted-foreground">
          ({visible.length} available to your role)
        </span>
      </h4>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        {visible.map((f) => (
          <div key={f.code} className="p-3 rounded-lg border border-border bg-card space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-primary">{f.code}</span>
              <span className="text-[9px] px-1.5 py-0.2 rounded font-semibold bg-muted text-muted-foreground uppercase">
                {f.employeeAccessible ? "Employee" : "Admin"}
              </span>
            </div>
            <div className="font-semibold text-foreground leading-tight">{f.title}</div>
            <div className="text-[11px] text-muted-foreground">{f.category}</div>
            <div className="text-[10px] text-muted-foreground italic">{f.description}</div>
            <div className="text-[10px] text-muted-foreground pt-1 border-t border-border">
              Route: {f.approvalRoute.join(" ➔ ")}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

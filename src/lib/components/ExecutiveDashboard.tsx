import React from "react";
import { useIMS } from "../ims-context";
import { Users, Landmark, ShoppingCart, FolderKanban, ShieldAlert, ArrowUpRight, CheckCircle2, Clock } from "lucide-react";
import { FinancialRequest, LeaveRequest } from "../ims-types";

export function ExecutiveDashboard({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const { state, currentUser } = useIMS();

  const totalEmployees = state.users.length;
  const pendingLeaves = state.leaveRequests.filter((l: LeaveRequest) => l.status !== "Approved" && !l.status.includes("Rejected")).length;
  const pendingFinance = state.financialRequests.filter((f: FinancialRequest) => !f.status.includes("Paid") && !f.status.includes("Rejected")).length;
  const totalBudget = state.departments.reduce((acc, d) => acc + d.budgetAllocated, 0);
  const totalSpent = state.departments.reduce((acc, d) => acc + d.budgetSpent, 0);

  return (
    <div className="space-y-6">
      {/* Top Welcome Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="bg-card border border-border p-5 rounded-xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground font-medium">
            <span>Personnel & Departments</span>
            <Users className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-extrabold text-foreground">{totalEmployees} Active Staff</div>
          <div className="text-[11px] text-muted-foreground">{state.departments.length} Organized Departments</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground font-medium">
            <span>Pending Financial Approvals</span>
            <Landmark className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-600">{pendingFinance} Requests</div>
          <div className="text-[11px] text-muted-foreground">Multi-stage F01-F48 vouchers</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground font-medium">
            <span>Pending Leave Authorisations</span>
            <Clock className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-extrabold text-sky-600">{pendingLeaves} Reviews Due</div>
          <div className="text-[11px] text-muted-foreground">Supervisor & HR stages</div>
        </div>

        <div className="bg-card border border-border p-5 rounded-xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground font-medium">
            <span>Budget Utilisation</span>
            <FolderKanban className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-600">${totalSpent.toLocaleString()}</div>
          <div className="text-[11px] text-muted-foreground">Allocated: ${totalBudget.toLocaleString()}</div>
        </div>
      </div>

      {/* Quick Launch & Key Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Landmark className="w-4 h-4 text-primary" />
              Priority Financial Approval Queue (Requiring Action)
            </h3>
            <button onClick={() => onNavigate("finance-module")} className="text-primary hover:underline text-xs font-semibold flex items-center gap-1">
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3 text-xs">
            {state.financialRequests.slice(0, 3).map((f: FinancialRequest) => (
              <div key={f.id} className="p-3.5 rounded-xl border border-border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary">{f.reference}</span>
                    <span className="font-semibold text-foreground">{f.formCode} — {f.payee}</span>
                  </div>
                  <p className="text-muted-foreground line-clamp-1">{f.purpose}</p>
                </div>
                <div className="text-right flex sm:flex-col items-center sm:items-end justify-between gap-1">
                  <span className="font-bold text-foreground">{f.currency} {f.amount.toLocaleString()}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-amber-100 text-amber-800">
                    {f.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Links for Personas */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4 text-xs">
          <h3 className="font-bold text-sm text-foreground">Integrated Modules Directory</h3>
          <div className="space-y-2">
            <button onClick={() => onNavigate("self-service")} className="w-full text-left p-3 rounded-lg border border-border hover:border-primary transition-colors flex items-center justify-between">
              <div>
                <div className="font-semibold text-foreground">Employee Self-Service</div>
                <div className="text-[11px] text-muted-foreground">Leaves, profile update & claims</div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
            </button>

            <button onClick={() => onNavigate("policies")} className="w-full text-left p-3 rounded-lg border border-border hover:border-primary transition-colors flex items-center justify-between">
              <div>
                <div className="font-semibold text-foreground">Policies & Compliance Library</div>
                <div className="text-[11px] text-muted-foreground">Official documents & acknowledgements</div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
            </button>

            <button onClick={() => onNavigate("hr-module")} className="w-full text-left p-3 rounded-lg border border-border hover:border-primary transition-colors flex items-center justify-between">
              <div>
                <div className="font-semibold text-foreground">HR Management & People</div>
                <div className="text-[11px] text-muted-foreground">Leaves, staff records & grievances</div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
            </button>

            <button onClick={() => onNavigate("finance-module")} className="w-full text-left p-3 rounded-lg border border-border hover:border-primary transition-colors flex items-center justify-between">
              <div>
                <div className="font-semibold text-foreground">Finance & Approvals (F01–F48)</div>
                <div className="text-[11px] text-muted-foreground">Vouchers, segregation & bank records</div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

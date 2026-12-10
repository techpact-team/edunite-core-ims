import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useIMS } from "../ims-context";
import { PageHeader, StatCard, StatusBadge, EmptyState, SecondaryButton } from "./ui-primitives";
import { BackButton } from "./BackButton";
import {
  Network,
  Users,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Package,
  GraduationCap,
  RefreshCw,
  Search,
} from "lucide-react";

export interface EMISWorkflowsDashboardProps {
  onNavigate?: (tab: string) => void;
}

interface DeptRow {
  code: string;
  name: string;
}

interface StaffDirectoryRow {
  staff_id: string;
  full_name: string;
  position: string;
  department_code: string | null;
  dashboard_name: string | null;
  status: string;
}

interface AppRow {
  application_id: string;
  applicant_name: string;
  application_summary: string;
  status: string;
  created_at: string;
}

interface ActivityRow {
  activity_id: string;
  department_code: string;
  title: string;
  region: string | null;
  activity_date: string;
  status: string;
}

interface EnterpriseRow {
  request_id: string;
  request_title: string;
  request_type: string;
  request_source: string;
  fulfilment_status: string;
  financial_status: string;
}

interface FinanceRow {
  request_id: string;
  purpose: string;
  amount: number;
  currency: string;
  status: string;
  payment_status: string;
}

interface WorkRow {
  work_id: string;
  title: string;
  department_code: string;
  category: string;
  status: string;
  due_at: string | null;
}

export function EMISWorkflowsDashboard({ onNavigate }: EMISWorkflowsDashboardProps) {
  const { currentUser } = useIMS();
  const [activeTab, setActiveTab] = useState<
    "all" | "W01" | "W02" | "W04" | "W05" | "work" | "directory"
  >("all");
  const [deptFilter, setDeptFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const [departments, setDepartments] = useState<DeptRow[]>([]);
  const [staffRows, setStaffRows] = useState<StaffDirectoryRow[]>([]);
  const [applications, setApplications] = useState<AppRow[]>([]);
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [enterpriseOrders, setEnterpriseOrders] = useState<EnterpriseRow[]>([]);
  const [financialRequests, setFinancialRequests] = useState<FinanceRow[]>([]);
  const [workItems, setWorkItems] = useState<WorkRow[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [deptRes, staffRes, appRes, actRes, entRes, finRes, workRes] = await Promise.all([
        (supabase as any).from("emis_departments").select("code, name").order("name"),
        (supabase as any)
          .from("emis_staff")
          .select("staff_id, full_name, position, department_code, dashboard_name, status")
          .eq("status", "active")
          .order("full_name"),
        (supabase as any)
          .from("emis_applications")
          .select("application_id, applicant_name, application_summary, status, created_at")
          .order("created_at", { ascending: false })
          .limit(50),
        (supabase as any)
          .from("emis_programme_activities")
          .select("activity_id, department_code, title, region, activity_date, status")
          .order("activity_date", { ascending: false })
          .limit(50),
        (supabase as any)
          .from("emis_enterprise_requests")
          .select(
            "request_id, request_title, request_type, request_source, fulfilment_status, financial_status",
          )
          .order("created_at", { ascending: false })
          .limit(50),
        (supabase as any)
          .from("emis_financial_requests")
          .select("request_id, purpose, amount, currency, status, payment_status")
          .order("created_at", { ascending: false })
          .limit(50),
        (supabase as any)
          .from("emis_work_items")
          .select("work_id, title, department_code, category, status, due_at")
          .order("updated_at", { ascending: false })
          .limit(50),
      ]);

      setDepartments((deptRes.data as DeptRow[]) ?? []);
      setStaffRows((staffRes.data as StaffDirectoryRow[]) ?? []);
      setApplications((appRes.data as AppRow[]) ?? []);
      setActivities((actRes.data as ActivityRow[]) ?? []);
      setEnterpriseOrders((entRes.data as EnterpriseRow[]) ?? []);
      setFinancialRequests((finRes.data as FinanceRow[]) ?? []);
      setWorkItems((workRes.data as WorkRow[]) ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const deptMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const d of departments) m.set(d.code, d.name);
    return m;
  }, [departments]);

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return staffRows.filter((s) => {
      if (deptFilter !== "all" && s.department_code !== deptFilter) return false;
      if (!q) return true;
      return (
        s.full_name.toLowerCase().includes(q) ||
        s.staff_id.toLowerCase().includes(q) ||
        s.position.toLowerCase().includes(q)
      );
    });
  }, [staffRows, deptFilter, searchQuery]);

  const filteredWork = useMemo(() => {
    return workItems.filter((w) =>
      deptFilter === "all" ? true : w.department_code === deptFilter,
    );
  }, [workItems, deptFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operational Workflows"
        description={`Connected workflow activity across your authorized EMIS scope${currentUser.name ? ` · ${currentUser.name}` : ""}`}
        icon={Network}
        actions={
          <div className="flex items-center gap-2">
            {onNavigate && (
              <SecondaryButton onClick={() => onNavigate("reports")}>
                Open Reporting
              </SecondaryButton>
            )}
            <SecondaryButton onClick={() => void loadData()} disabled={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
            </SecondaryButton>
          </div>
        }
      />

      {activeTab !== "all" && (
        <BackButton label="All workflows" onClick={() => setActiveTab("all")} />
      )}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <button type="button" onClick={() => setActiveTab("W01")} className="text-left">
          <StatCard
            label="Applications"
            value={applications.length}
            icon={GraduationCap}
            tone="review"
          />
        </button>
        <button type="button" onClick={() => setActiveTab("W02")} className="text-left">
          <StatCard
            label="Programme Activities"
            value={activities.length}
            icon={CheckCircle2}
            tone="positive"
          />
        </button>
        <button type="button" onClick={() => setActiveTab("W04")} className="text-left">
          <StatCard
            label="Enterprise Orders"
            value={enterpriseOrders.length}
            icon={Package}
            tone="warning"
          />
        </button>
        <button type="button" onClick={() => setActiveTab("W05")} className="text-left">
          <StatCard
            label="Financial Requests"
            value={financialRequests.length}
            icon={DollarSign}
            tone="info"
          />
        </button>
        <button type="button" onClick={() => setActiveTab("work")} className="text-left">
          <StatCard
            label="Work Items"
            value={workItems.length}
            icon={ClipboardList}
            tone="neutral"
          />
        </button>
      </div>

      {/* Filters & Navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-2">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: "all", label: "All Workflows" },
            { id: "work", label: `Work Items (${filteredWork.length})` },
            { id: "W01", label: `Applications (${applications.length})` },
            { id: "W02", label: `Programmes (${activities.length})` },
            { id: "W04", label: `Enterprise (${enterpriseOrders.length})` },
            { id: "W05", label: `Finance (${financialRequests.length})` },
            { id: "directory", label: `Directory (${staffRows.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap rounded-lg transition-colors ${
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-3 py-1.5 text-xs bg-background border border-border rounded-lg font-medium text-foreground"
          aria-label="Filter by department"
        >
          <option value="all">All Departments ({departments.length})</option>
          {departments.map((d) => (
            <option key={d.code} value={d.code}>
              {d.name} ({d.code})
            </option>
          ))}
        </select>
      </div>

      {/* Work Items */}
      {(activeTab === "all" || activeTab === "work") && (
        <section className="bg-card border border-border rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground">
              Assigned & Departmental Work Items
            </h3>
            <span className="text-xs text-muted-foreground">{filteredWork.length} records</span>
          </div>
          {filteredWork.length === 0 ? (
            <EmptyState message="No work items in your current scope." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-muted-foreground uppercase">
                    <th className="py-2 px-3">Title</th>
                    <th className="py-2 px-3">Department</th>
                    <th className="py-2 px-3">Category</th>
                    <th className="py-2 px-3">Due</th>
                    <th className="py-2 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredWork.map((w) => (
                    <tr key={w.work_id} className="hover:bg-muted/20">
                      <td className="py-2.5 px-3 font-medium text-foreground">{w.title}</td>
                      <td className="py-2.5 px-3 text-muted-foreground">
                        {deptMap.get(w.department_code) ?? w.department_code}
                      </td>
                      <td className="py-2.5 px-3 text-muted-foreground capitalize">{w.category}</td>
                      <td className="py-2.5 px-3 text-muted-foreground">
                        {w.due_at ? new Date(w.due_at).toLocaleDateString() : "—"}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <StatusBadge status={w.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* W01: Applications */}
      {(activeTab === "all" || activeTab === "W01") && (
        <section className="bg-card border border-border rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground">Learner Applications</h3>
            <span className="text-xs text-muted-foreground">{applications.length} records</span>
          </div>
          {applications.length === 0 ? (
            <EmptyState message="No learner applications in your scope." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-muted-foreground uppercase">
                    <th className="py-2 px-3">Applicant</th>
                    <th className="py-2 px-3">Summary</th>
                    <th className="py-2 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {applications.map((app) => (
                    <tr key={app.application_id} className="hover:bg-muted/20">
                      <td className="py-2.5 px-3 font-semibold text-foreground">
                        {app.applicant_name}
                      </td>
                      <td className="py-2.5 px-3 text-muted-foreground">
                        {app.application_summary || "—"}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <StatusBadge status={app.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* W02: Programme Activities */}
      {(activeTab === "all" || activeTab === "W02") && (
        <section className="bg-card border border-border rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground">Programme Delivery Activities</h3>
            <span className="text-xs text-muted-foreground">{activities.length} records</span>
          </div>
          {activities.length === 0 ? (
            <EmptyState message="No programme activities in your scope." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-muted-foreground uppercase">
                    <th className="py-2 px-3">Activity</th>
                    <th className="py-2 px-3">Department</th>
                    <th className="py-2 px-3">Region</th>
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {activities.map((act) => (
                    <tr key={act.activity_id} className="hover:bg-muted/20">
                      <td className="py-2.5 px-3 font-semibold text-foreground">{act.title}</td>
                      <td className="py-2.5 px-3 text-muted-foreground">{act.department_code}</td>
                      <td className="py-2.5 px-3 text-muted-foreground">{act.region || "—"}</td>
                      <td className="py-2.5 px-3 text-muted-foreground">{act.activity_date}</td>
                      <td className="py-2.5 px-3 text-right">
                        <StatusBadge status={act.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* W04: Enterprise */}
      {(activeTab === "all" || activeTab === "W04") && (
        <section className="bg-card border border-border rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground">Enterprise Orders & Fulfilment</h3>
            <span className="text-xs text-muted-foreground">{enterpriseOrders.length} records</span>
          </div>
          {enterpriseOrders.length === 0 ? (
            <EmptyState message="No enterprise orders in your scope." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-muted-foreground uppercase">
                    <th className="py-2 px-3">Title</th>
                    <th className="py-2 px-3">Source</th>
                    <th className="py-2 px-3">Fulfilment</th>
                    <th className="py-2 px-3 text-right">Finance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {enterpriseOrders.map((order) => (
                    <tr key={order.request_id} className="hover:bg-muted/20">
                      <td className="py-2.5 px-3 font-semibold text-foreground">
                        {order.request_title}
                      </td>
                      <td className="py-2.5 px-3 text-muted-foreground">{order.request_source}</td>
                      <td className="py-2.5 px-3">
                        <StatusBadge status={order.fulfilment_status} />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <StatusBadge status={order.financial_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* W05: Finance */}
      {(activeTab === "all" || activeTab === "W05") && (
        <section className="bg-card border border-border rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground">Financial Requests</h3>
            <span className="text-xs text-muted-foreground">
              {financialRequests.length} records
            </span>
          </div>
          {financialRequests.length === 0 ? (
            <EmptyState message="No financial requests in your scope." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-muted-foreground uppercase">
                    <th className="py-2 px-3">Purpose</th>
                    <th className="py-2 px-3">Amount</th>
                    <th className="py-2 px-3">Payment</th>
                    <th className="py-2 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {financialRequests.map((req) => (
                    <tr key={req.request_id} className="hover:bg-muted/20">
                      <td className="py-2.5 px-3 font-semibold text-foreground">{req.purpose}</td>
                      <td className="py-2.5 px-3 font-mono font-semibold">
                        {req.currency} {Number(req.amount).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-muted-foreground capitalize">
                        {req.payment_status.replaceAll("_", " ")}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <StatusBadge status={req.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Live Staff Directory */}
      {activeTab === "directory" && (
        <section className="bg-card border border-border rounded-xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold text-foreground">EMIS Directory</h3>
              <span className="text-xs text-muted-foreground">({filteredStaff.length} staff)</span>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, ID, or position..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-background border border-border rounded-lg"
              />
            </div>
          </div>

          {filteredStaff.length === 0 ? (
            <EmptyState message="No staff records match your filter." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredStaff.map((s) => (
                <div key={s.staff_id} className="p-3 border border-border rounded-xl bg-background">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-muted text-foreground">
                      {s.staff_id}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {(s.department_code && deptMap.get(s.department_code)) ||
                        s.department_code ||
                        "Unassigned"}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-foreground">{s.full_name}</p>
                  <p className="text-xs text-muted-foreground">{s.position}</p>
                  {s.dashboard_name && (
                    <p className="text-[11px] text-muted-foreground mt-1">{s.dashboard_name}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
export default EMISWorkflowsDashboard;

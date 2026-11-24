import React, { useState } from "react";
import { EMIS_STAFF_ROSTER, type EMISStaffRosterEntry } from "../data/emis-roster";
import {
  INITIAL_W01_LEARNERS,
  INITIAL_W02_ACTIVITIES,
  INITIAL_W03_CONTENT,
  INITIAL_W04_ENTERPRISE,
  INITIAL_W05_FINANCE,
  INITIAL_W07_GIVEHOPE,
  type W01LearnerRecord,
  type W02FarmStewActivityRecord,
  type W03ContentRecord,
  type W04EnterpriseOrderRecord,
  type W05FinancialRecord,
  type W07GiveHopeRecord,
} from "../data/emis-workflows";
import {
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  Filter,
  FileText,
  DollarSign,
  TrendingUp,
  Sparkles,
  Search,
  ExternalLink,
  ChevronDown,
  Layers,
  Send,
  Building2,
  BadgeCheck,
  Briefcase,
  AlertCircle,
  Info,
  Network,
} from "lucide-react";
import { BlueprintOverviewModal } from "./BlueprintOverviewModal";

export interface EMISWorkflowsDashboardProps {
  currentStaffId?: string;
  onStaffChange?: (staff: EMISStaffRosterEntry) => void;
  onNavigate?: (tab: string) => void;
}

export function EMISWorkflowsDashboard({
  currentStaffId = "D01",
  onStaffChange,
  onNavigate,
}: EMISWorkflowsDashboardProps) {
  const [selectedStaffId, setSelectedStaffId] = useState<string>(currentStaffId);
  const [activeWorkflowTab, setActiveWorkflowTab] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState<string>("all");

  // Workflow datasets state
  const [learners, setLearners] = useState<W01LearnerRecord[]>(INITIAL_W01_LEARNERS);
  const [activities, setActivities] = useState<W02FarmStewActivityRecord[]>(INITIAL_W02_ACTIVITIES);
  const [content, setContent] = useState<W03ContentRecord[]>(INITIAL_W03_CONTENT);
  const [orders, setOrders] = useState<W04EnterpriseOrderRecord[]>(INITIAL_W04_ENTERPRISE);
  const [finRequests, setFinRequests] = useState<W05FinancialRecord[]>(INITIAL_W05_FINANCE);
  const [giveHope, setGiveHope] = useState<W07GiveHopeRecord[]>(INITIAL_W07_GIVEHOPE);

  // New action modal / feedback state
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [showBlueprintModal, setShowBlueprintModal] = useState(false);

  const fallbackStaff = EMIS_STAFF_ROSTER[0]!;
  const activeStaff: EMISStaffRosterEntry =
    EMIS_STAFF_ROSTER.find((s) => s.staffId === selectedStaffId) ?? fallbackStaff;

  const handleStaffSelect = (staffId: string) => {
    setSelectedStaffId(staffId);
    const staff = EMIS_STAFF_ROSTER.find((s) => s.staffId === staffId);
    if (staff && onStaffChange) {
      onStaffChange(staff);
    }
  };

  // Filtered staff list for the role switcher
  const filteredStaffList = EMIS_STAFF_ROSTER.filter((s) => {
    const matchesDept = deptFilter === "all" || s.departmentCode === deptFilter;
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.position.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.staffId.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDept && matchesSearch;
  });

  // Action handlers demonstrating handoffs across workflows
  const handleVerifyLearner = (id: string) => {
    setLearners((prev) =>
      prev.map((l) =>
        l.id === id
          ? {
              ...l,
              mealVerified: true,
              status: "Verified Complete",
              updatedAt: new Date().toISOString(),
              history: [
                ...l.history,
                {
                  timestamp: new Date().toISOString(),
                  staffId: activeStaff.staffId,
                  staffName: activeStaff.name,
                  action: `Verified by ${activeStaff.name} (${activeStaff.position})`,
                },
              ],
            }
          : l,
      ),
    );
    setActionNotice(`Learner record ${id} verified and updated in shared dataset.`);
    setTimeout(() => setActionNotice(null), 4000);
  };

  const handleVerifyActivity = (id: string) => {
    setActivities((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              mealVerified: true,
              dataQueryStatus: "Clean",
              status: "Verified Complete",
              updatedAt: new Date().toISOString(),
              history: [
                ...a.history,
                {
                  timestamp: new Date().toISOString(),
                  staffId: activeStaff.staffId,
                  staffName: activeStaff.name,
                  action: `MEAL Verified & approved for national reporting by ${activeStaff.name}`,
                },
              ],
            }
          : a,
      ),
    );
    setActionNotice(`FARM STEW activity ${id} signed off for MEAL reporting.`);
    setTimeout(() => setActionNotice(null), 4000);
  };

  const handleAdvanceOrderStatus = (id: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const nextStatus =
          o.fulfilmentStatus === "Stock Verified"
            ? "Dispatched"
            : o.fulfilmentStatus === "Dispatched"
              ? "Delivered & Signed"
              : o.fulfilmentStatus;
        return {
          ...o,
          fulfilmentStatus: nextStatus,
          status: nextStatus === "Delivered & Signed" ? "Verified Complete" : "In Progress",
          updatedAt: new Date().toISOString(),
          history: [
            ...o.history,
            {
              timestamp: new Date().toISOString(),
              staffId: activeStaff.staffId,
              staffName: activeStaff.name,
              action: `Fulfilment status updated to ${nextStatus}`,
            },
          ],
        };
      }),
    );
    setActionNotice(`Order ${id} advanced to next fulfilment stage.`);
    setTimeout(() => setActionNotice(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: Active EMIS Role Indicator & Quick Switcher */}
      <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b pb-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-lg shrink-0">
              {activeStaff.staffId}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-xl text-foreground">{activeStaff.name}</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                  {activeStaff.department}
                </span>
                <span className="px-2 py-0.5 rounded-md text-xs font-mono bg-muted text-muted-foreground">
                  ID: {activeStaff.staffId}
                </span>
              </div>
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400 mt-0.5">
                {activeStaff.position} • {activeStaff.dashboardTitle}
              </p>
              <button
                onClick={() => setShowBlueprintModal(true)}
                className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold bg-primary/10 hover:bg-primary/20 text-primary transition-colors cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" />
                View 12-Section Blueprint Overview &amp; Diagrams
              </button>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate("reporting")}
                  className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold bg-purple-100 dark:bg-purple-900/40 text-purple-800 dark:text-purple-300 hover:bg-purple-200 transition-colors cursor-pointer ml-2"
                >
                  <Network className="w-3.5 h-3.5" />
                  Open Reporting Hub
                </button>
              )}
            </div>
          </div>

          {/* Quick Stats on Staff Register */}
          <div className="flex items-center gap-3 self-end lg:self-center">
            <div className="text-right">
              <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
                EMIS Staff Register
              </p>
              <p className="text-sm font-extrabold text-foreground">33 Staff • 8 Departments</p>
            </div>
            <div className="h-8 w-px bg-border" />
            <div className="text-right">
              <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
                Active Workflows
              </p>
              <p className="text-sm font-extrabold text-primary">W01 – W08 Connected</p>
            </div>
          </div>
        </div>

        {/* Role Selector bar with Search & Dept Filter */}
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search among 33 staff members by name, ID, or position..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-3 py-1.5 text-sm bg-background border rounded-lg font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All 8 Departments</option>
              <option value="admin">Executive & Admin (3)</option>
              <option value="finance">Finance (3)</option>
              <option value="enterprise">Edunite2serve Enterprise (4)</option>
              <option value="farmstew">FARM STEW (8)</option>
              <option value="meal">MEAL (3)</option>
              <option value="vlc">VLC (8)</option>
              <option value="edunite">Edunite (3)</option>
              <option value="givehope">Give-Hope (1)</option>
            </select>

            <select
              value={selectedStaffId}
              onChange={(e) => handleStaffSelect(e.target.value)}
              className="px-3 py-1.5 text-sm bg-primary text-primary-foreground font-semibold rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer max-w-[260px] truncate"
            >
              {filteredStaffList.map((s) => (
                <option key={s.staffId} value={s.staffId} className="bg-background text-foreground">
                  [{s.staffId}] {s.name} — {s.position}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Selected Staff Key Focus Highlights */}
        <div className="bg-muted/40 rounded-lg p-3 text-xs flex flex-wrap gap-2 items-center">
          <span className="font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-primary" /> Key Focus Areas:
          </span>
          {activeStaff.keyFocus.map((focus, idx) => (
            <span
              key={idx}
              className="bg-background border px-2 py-0.5 rounded text-foreground font-medium"
            >
              {focus}
            </span>
          ))}
        </div>
      </div>

      {actionNotice && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 px-4 py-3 rounded-lg text-sm flex items-center gap-2 shadow-sm animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Workflow Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b">
        {[
          { id: "all", label: "All Connected Workflows" },
          { id: "W01", label: "W01: Learner Journey (VLC/Edunite)" },
          { id: "W02", label: "W02: FARM STEW Delivery" },
          { id: "W03", label: "W03: Content Production" },
          { id: "W04", label: "W04: Enterprise & Afripads" },
          { id: "W05", label: "W05: Financial Requests" },
          { id: "W07", label: "W07: Give-Hope Work" },
          { id: "roster", label: "Staff Roster (All 33)" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveWorkflowTab(tab.id)}
            className={`px-3.5 py-2 text-sm font-bold whitespace-nowrap rounded-t-lg transition-colors ${
              activeWorkflowTab === tab.id
                ? "border-b-2 border-primary text-primary bg-primary/5"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* WORKFLOW CONTENT PANELS */}

      {/* ALL OR W01: LEARNER JOURNEY */}
      {(activeWorkflowTab === "all" || activeWorkflowTab === "W01") && (
        <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300">
                  W01
                </span>
                <h3 className="font-extrabold text-lg text-foreground">
                  Learner Journey & Enrollment Work
                </h3>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Bridget (D28) captures enquiries → John (D30) recruitment review → Jane (D26) &
                Moses S. (D27) engagement → Tonneck (D23) technical support → Joyce (D22) overview →
                MEAL
              </p>
            </div>
            <span className="text-xs font-bold text-muted-foreground">
              {learners.length} Active Records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b bg-muted/30 text-xs uppercase font-extrabold text-muted-foreground">
                  <th className="py-2.5 px-3">Reference</th>
                  <th className="py-2.5 px-3">Applicant Name</th>
                  <th className="py-2.5 px-3">Course & Cohort</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Assigned Mentor</th>
                  <th className="py-2.5 px-3">MEAL Verified</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {learners.map((learner) => (
                  <tr key={learner.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-xs text-primary">
                      {learner.reference}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-foreground">{learner.applicantName}</div>
                      <div className="text-xs text-muted-foreground">{learner.applicantPhone}</div>
                    </td>
                    <td className="py-3 px-3 text-xs">
                      <div className="font-semibold">{learner.courseRequested}</div>
                      <div className="text-muted-foreground">{learner.intakeCohort}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                        {learner.enrollmentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs">
                      {learner.currentAssigneeName || "Unassigned"}
                    </td>
                    <td className="py-3 px-3">
                      {learner.mealVerified ? (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
                          <Clock className="w-3.5 h-3.5" /> Pending MEAL
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {!learner.mealVerified && (
                        <button
                          onClick={() => handleVerifyLearner(learner.id)}
                          className="px-2.5 py-1 text-xs font-bold bg-primary/10 text-primary hover:bg-primary/20 rounded transition-colors"
                        >
                          Verify Record
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ALL OR W02: FARM STEW DELIVERY */}
      {(activeWorkflowTab === "all" || activeWorkflowTab === "W02") && (
        <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                  W02
                </span>
                <h3 className="font-extrabold text-lg text-foreground">
                  FARM STEW Community Delivery & Tier 3
                </h3>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Peter (D12) / Dr. Mwale (D13) Regional delivery → Grey (D14) & Cecilia (D17)
                Capacity Building → Bertha (D11) National → Mollen (D15) Data Validation → Harry
                (D19) MEAL → Trina (D02) Operations
              </p>
            </div>
            <span className="text-xs font-bold text-muted-foreground">
              {activities.length} Recorded Activities
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b bg-muted/30 text-xs uppercase font-extrabold text-muted-foreground">
                  <th className="py-2.5 px-3">Reference</th>
                  <th className="py-2.5 px-3">Region & Location</th>
                  <th className="py-2.5 px-3">Activity Type</th>
                  <th className="py-2.5 px-3">Trainer</th>
                  <th className="py-2.5 px-3">Data Validation</th>
                  <th className="py-2.5 px-3">MEAL Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {activities.map((act) => (
                  <tr key={act.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-xs text-primary">
                      {act.reference}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-foreground">{act.communityName}</div>
                      <div className="text-xs text-muted-foreground">{act.region}</div>
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold">{act.activityType}</td>
                    <td className="py-3 px-3 text-xs">{act.trainerName}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                        {act.dataQueryStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      {act.mealVerified ? (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Sign-off Complete
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
                          <Clock className="w-3.5 h-3.5" /> Pending Sign-off
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {!act.mealVerified && (
                        <button
                          onClick={() => handleVerifyActivity(act.id)}
                          className="px-2.5 py-1 text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 rounded transition-colors"
                        >
                          Sign-off MEAL
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ALL OR W04: ENTERPRISE & AFRIPADS */}
      {(activeWorkflowTab === "all" || activeWorkflowTab === "W04") && (
        <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                  W04
                </span>
                <h3 className="font-extrabold text-lg text-foreground">
                  Enterprise Orders & Afripads Fulfilment
                </h3>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Chrissy (D10) captures intake → Arnold (D09) Afripads lead verification → Wezie
                (D08) fulfilment coordination → Zinenani (D07) Enterprise overview & finance link
              </p>
            </div>
            <span className="text-xs font-bold text-muted-foreground">
              {orders.length} Enterprise Orders
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b bg-muted/30 text-xs uppercase font-extrabold text-muted-foreground">
                  <th className="py-2.5 px-3">Reference</th>
                  <th className="py-2.5 px-3">Customer / School</th>
                  <th className="py-2.5 px-3">Product & Qty</th>
                  <th className="py-2.5 px-3">Fulfilment Status</th>
                  <th className="py-2.5 px-3">Financial Status</th>
                  <th className="py-2.5 px-3">Assigned Lead</th>
                  <th className="py-2.5 px-3 text-right">Advance Handoff</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-xs text-primary">
                      {order.reference}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-foreground">{order.customerName}</div>
                      <div className="text-xs text-muted-foreground">{order.deliveryLocation}</div>
                    </td>
                    <td className="py-3 px-3 text-xs">
                      <div className="font-semibold">{order.productType}</div>
                      <div className="text-muted-foreground">{order.quantity} units</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                        {order.fulfilmentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold">{order.financialStatus}</td>
                    <td className="py-3 px-3 text-xs">{order.currentAssigneeName}</td>
                    <td className="py-3 px-3 text-right">
                      {order.fulfilmentStatus !== "Delivered & Signed" && (
                        <button
                          onClick={() => handleAdvanceOrderStatus(order.id)}
                          className="px-2.5 py-1 text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 rounded transition-colors inline-flex items-center gap-1"
                        >
                          Next Step <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ALL OR W05: FINANCIAL REQUESTS */}
      {(activeWorkflowTab === "all" || activeWorkflowTab === "W05") && (
        <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
                  W05
                </span>
                <h3 className="font-extrabold text-lg text-foreground">
                  Financial Request & Review Pipeline (F01 → F02)
                </h3>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Staff requester → Dept Lead endorsement → Alex (D05) completeness & F02 prep →
                Sharon (D06) document support → Yankho (D04) Finance review → Executive Director
                approval
              </p>
            </div>
            <span className="text-xs font-bold text-muted-foreground">
              {finRequests.length} Financial Records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b bg-muted/30 text-xs uppercase font-extrabold text-muted-foreground">
                  <th className="py-2.5 px-3">Reference</th>
                  <th className="py-2.5 px-3">Requester & Dept</th>
                  <th className="py-2.5 px-3">Purpose & Budget Line</th>
                  <th className="py-2.5 px-3">Amount (MWK)</th>
                  <th className="py-2.5 px-3">Finance Review</th>
                  <th className="py-2.5 px-3">Payment Voucher</th>
                  <th className="py-2.5 px-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {finRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-xs text-primary">
                      {req.reference}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-foreground">{req.requesterName}</div>
                      <div className="text-xs text-muted-foreground capitalize">
                        {req.departmentCode}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs">
                      <div className="font-semibold">{req.purpose}</div>
                      <div className="text-muted-foreground">{req.budgetLine}</div>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-xs">
                      {req.currency} {req.amount.toLocaleString()}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                        {req.financeReviewStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs font-medium">{req.paymentExecutionStatus}</td>
                    <td className="py-3 px-3 text-right">
                      <span className="px-2.5 py-1 rounded text-xs font-bold bg-primary/10 text-primary">
                        {req.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ALL STAFF ROSTER VIEW (33 MEMBERS) */}
      {activeWorkflowTab === "roster" && (
        <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
            <div>
              <h3 className="font-extrabold text-lg text-foreground">
                EMIS Staff & Dashboard Register (All 33 Entries)
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Exact roster mapping across Executive & Admin (3), Finance (3), Enterprise (4), FARM
                STEW (8), MEAL (3), VLC (8), Edunite (3), and Give-Hope (1)
              </p>
            </div>
            <span className="text-xs font-bold text-primary px-2.5 py-1 rounded-full bg-primary/10">
              33 Verified Entries
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {EMIS_STAFF_ROSTER.map((staff) => (
              <div
                key={staff.staffId}
                onClick={() => handleStaffSelect(staff.staffId)}
                className={`p-3.5 border rounded-xl cursor-pointer transition-all hover:border-primary/50 ${
                  selectedStaffId === staff.staffId
                    ? "bg-primary/5 border-primary shadow-sm"
                    : "bg-card"
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-muted text-foreground">
                    {staff.staffId}
                  </span>
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    {staff.department}
                  </span>
                </div>
                <div className="font-extrabold text-sm text-foreground">{staff.name}</div>
                <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium mb-2">
                  {staff.position}
                </div>
                <div className="text-[11px] text-muted-foreground line-clamp-2">
                  <strong>Dashboard:</strong> {staff.dashboardTitle}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showBlueprintModal && (
        <BlueprintOverviewModal onClose={() => setShowBlueprintModal(false)} />
      )}
    </div>
  );
}

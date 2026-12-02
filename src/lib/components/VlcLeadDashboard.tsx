/**
 * VlcLeadDashboard — dedicated workspace for the FARM STEW VLC Department Lead.
 *
 * Reporting chain: VLC staff  →  VLC Lead  →  HR / Executive Lead.
 *
 * The VLC Lead (department_code 'VLC') can:
 *  1. View every staff member under the FARM STEW VLC department.
 *  2. View all tasks assigned to VLC staff (grouped Kanban + filters).
 *  3. Assign new tasks to any VLC staff member, with a time period
 *     (start + due date) so approaching/elapsed reminders fire.
 *  4. Comment on any VLC staff task — a lead/staff thread stored in the
 *     task's `comments` jsonb column.
 *
 * All persistence goes through the existing `emis_staff` + `emis_staff_tasks`
 * tables and the RLS policies added in the companion migration. No existing
 * module or reporting feature is changed.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  PageHeader,
  SubTabs,
  SectionCard,
  StatCard,
  EmptyState,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
} from "./ui-primitives";
import {
  Users,
  ListTodo,
  Plus,
  RefreshCw,
  MessageSquare,
  CalendarRange,
  Paperclip,
  UserCircle2,
  AlertCircle,
  CheckCircle2,
  Clock,
  Search,
} from "lucide-react";
import {
  VLC_DEPT,
  COLUMNS,
  PRIORITY_STYLES,
  isOverdue,
  isApproaching,
  daysUntilDue,
  mapStaffRow,
  mapTaskRow,
  type VlcStaff,
  type LeadTask,
  type ProgressionStage,
} from "./vlc-lead/types";
import { AssignTaskModal } from "./vlc-lead/AssignTaskModal";
import { CommentDrawer } from "./vlc-lead/CommentDrawer";
import { StatusBarChart } from "./ui/DataCharts";

type LeadTab = "overview" | "staff" | "tasks";

export function VlcLeadDashboard() {
  const [activeTab, setActiveTab] = useState<LeadTab>("overview");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [staff, setStaff] = useState<VlcStaff[]>([]);
  const [tasks, setTasks] = useState<LeadTask[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [progressionFilter, setProgressionFilter] = useState<string>("all");
  const [staffFilter, setStaffFilter] = useState<string>("all");

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [staffRes, tasksRes] = await Promise.all([
        supabase.from("emis_staff").select("*").eq("department_code", VLC_DEPT).order("full_name"),
        (supabase as any)
          .from("emis_staff_tasks")
          .select("*")
          .eq("department_code", VLC_DEPT)
          .order("position", { ascending: true })
          .order("created_at", { ascending: false }),
      ]);
      if (staffRes.error) throw staffRes.error;
      if (tasksRes.error) throw tasksRes.error;
      setStaff((staffRes.data ?? []).map(mapStaffRow));
      setTasks((tasksRes.data ?? []).map(mapTaskRow));
    } catch (e: any) {
      setError(e?.message ?? "Failed to load VLC department data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const refresh = () => {
    setRefreshing(true);
    void loadData();
  };

  const stats = useMemo(() => {
    const overdue = tasks.filter((t) => t.progression !== "done" && isOverdue(t.due_date));
    const approaching = tasks.filter(
      (t) => t.progression !== "done" && !isOverdue(t.due_date) && isApproaching(t.due_date),
    );
    const done = tasks.filter((t) => t.progression === "done");
    const inProgress = tasks.filter((t) => t.progression === "in_progress");
    return {
      staffCount: staff.length,
      totalTasks: tasks.length,
      overdue: overdue.length,
      approaching: approaching.length,
      done: done.length,
      inProgress: inProgress.length,
      completionRate: tasks.length ? Math.round((done.length / tasks.length) * 100) : 0,
    };
  }, [staff, tasks]);

  const taskCountByStaff = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of tasks) {
      const k = t.assigned_to_staff_id ?? t.staff_id ?? "unassigned";
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (progressionFilter !== "all" && t.progression !== progressionFilter) return false;
      if (staffFilter !== "all") {
        const assigned = t.assigned_to_staff_id ?? t.staff_id ?? "unassigned";
        if (assigned !== staffFilter) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = t.title.toLowerCase().includes(q);
        const inDesc = (t.description || "").toLowerCase().includes(q);
        const inTags = t.tags.some((tag) => tag.toLowerCase().includes(q));
        if (!inTitle && !inDesc && !inTags) return false;
      }
      return true;
    });
  }, [tasks, progressionFilter, staffFilter, searchQuery]);

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="FARM STEW VLC — Lead Dashboard"
          description="Loading department staff and tasks…"
          icon={Users}
        />
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <RefreshCw className="h-6 w-6 animate-spin mr-2" /> Loading…
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="FARM STEW VLC — Lead Dashboard"
        description="View and assign tasks for all staff under the FARM STEW VLC department, and comment on their task progress. Reporting chain: VLC staff → VLC Lead → HR / Executive Lead."
        icon={Users}
        actions={
          <SecondaryButton
            onClick={refresh}
            icon={<RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />}
            size="sm"
          >
            Refresh
          </SecondaryButton>
        }
      />

      {error && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-200 text-sm">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      <SubTabs
        tabs={[
          { id: "overview", label: "Overview", badge: stats.totalTasks },
          { id: "staff", label: "Staff & Assignments", badge: stats.staffCount },
          { id: "tasks", label: "All Tasks", badge: stats.totalTasks },
        ]}
        active={activeTab}
        onChange={(t) => setActiveTab(t as LeadTab)}
      />

      {activeTab === "overview" && (
        <OverviewTab
          stats={stats}
          staff={staff}
          tasks={tasks}
          taskCountByStaff={taskCountByStaff}
        />
      )}
      {activeTab === "staff" && (
        <StaffTab staff={staff} tasks={tasks} taskCountByStaff={taskCountByStaff} />
      )}
      {activeTab === "tasks" && (
        <TasksTab
          staff={staff}
          tasks={filteredTasks}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          progressionFilter={progressionFilter}
          setProgressionFilter={setProgressionFilter}
          staffFilter={staffFilter}
          setStaffFilter={setStaffFilter}
          onRefresh={refresh}
        />
      )}
    </div>
  );
}

/* ── Overview ──────────────────────────────────────────────────────────── */

function OverviewTab({
  stats,
  staff,
  tasks,
  taskCountByStaff,
}: {
  stats: {
    staffCount: number;
    totalTasks: number;
    overdue: number;
    approaching: number;
    done: number;
    inProgress: number;
    completionRate: number;
  };
  staff: VlcStaff[];
  tasks: LeadTask[];
  taskCountByStaff: Map<string, number>;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="VLC Staff"
          value={stats.staffCount}
          icon={Users}
          tone="info"
          hint="Across all VLC positions"
        />
        <StatCard
          label="Total Tasks"
          value={stats.totalTasks}
          icon={ListTodo}
          tone="neutral"
          hint={`${stats.inProgress} in progress`}
        />
        <StatCard
          label="Overdue"
          value={stats.overdue}
          icon={AlertCircle}
          tone={stats.overdue ? "danger" : "positive"}
          hint="Past due date"
        />
        <StatCard
          label="Completion"
          value={`${stats.completionRate}%`}
          icon={CheckCircle2}
          tone="positive"
          hint={`${stats.done} done`}
        />
      </div>

      {stats.approaching > 0 && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-sm">
          <Clock className="h-4 w-4 shrink-0" />
          <span>
            <strong>{stats.approaching}</strong> task(s) are due within 2 days — reminders have been
            sent to each staff member's notification bell.
          </span>
        </div>
      )}

      <StatusBarChart
        title="Task Completion by Stage"
        subtitle="Active VLC team tasks grouped by stage"
        emptyMessage="No VLC tasks recorded yet."
        data={[
          {
            name: "To Do",
            value: tasks.filter((t) => t.progression === "todo").length,
            color: "#64748b",
          },
          {
            name: "In Progress",
            value: tasks.filter((t) => t.progression === "in_progress").length,
            color: "#2696C2",
          },
          {
            name: "Pending Review",
            value: tasks.filter((t) => t.progression === "pending_review").length,
            color: "#EA751B",
          },
          {
            name: "Completed",
            value: tasks.filter((t) => t.progression === "done").length,
            color: "#008A65",
          },
        ]}
      />

      <SectionCard
        title="Task distribution by staff"
        description="Current workload across the VLC team"
        icon={Users}
      >
        {staff.length === 0 ? (
          <EmptyState
            message="No VLC staff found"
            hint="Staff appear here once assigned to the VLC department."
          />
        ) : (
          <div className="space-y-3">
            {staff.map((s) => {
              const count = taskCountByStaff.get(s.staff_id) ?? 0;
              const pct = stats.totalTasks ? Math.round((count / stats.totalTasks) * 100) : 0;
              const staffTasks = tasks.filter(
                (t) => (t.assigned_to_staff_id ?? t.staff_id) === s.staff_id,
              );
              const overdue = staffTasks.filter(
                (t) => t.progression !== "done" && isOverdue(t.due_date),
              ).length;
              const done = staffTasks.filter((t) => t.progression === "done").length;
              return (
                <div
                  key={s.staff_id}
                  className="flex items-center gap-3 p-3 rounded-lg border border-border/70 bg-muted/20"
                >
                  <div className="h-9 w-9 rounded-full bg-primary/15 text-primary flex items-center justify-center font-semibold text-sm shrink-0">
                    {s.full_name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground truncate">
                        {s.full_name}
                      </span>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {count} task(s)
                      </span>
                    </div>
                    <p className="text-[12px] text-muted-foreground truncate">{s.position}</p>
                    <div className="mt-1.5 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <div className="hidden sm:flex items-center gap-2 text-[11px] shrink-0">
                    {done > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-emerald-600">
                        <CheckCircle2 className="h-3 w-3" /> {done}
                      </span>
                    )}
                    {overdue > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-rose-600">
                        <AlertCircle className="h-3 w-3" /> {overdue}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

/* ── Staff & Assignments ────────────────────────────────────────────────── */

function StaffTab({
  staff,
  tasks,
  taskCountByStaff,
}: {
  staff: VlcStaff[];
  tasks: LeadTask[];
  taskCountByStaff: Map<string, number>;
}) {
  const [selectedStaff, setSelectedStaff] = useState<VlcStaff | null>(null);

  if (staff.length === 0) {
    return (
      <SectionCard title="VLC Staff" icon={Users}>
        <EmptyState
          message="No VLC staff found"
          hint="Staff appear here once assigned to the VLC department by the Super Admin."
        />
      </SectionCard>
    );
  }

  const selectedTasks = selectedStaff
    ? tasks.filter((t) => (t.assigned_to_staff_id ?? t.staff_id) === selectedStaff.staff_id)
    : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <SectionCard
        title="VLC Team"
        description={`${staff.length} staff members`}
        icon={Users}
        className="lg:col-span-1"
      >
        <div className="space-y-2 max-h-[600px] overflow-y-auto -mr-1 pr-1">
          {staff.map((s) => {
            const count = taskCountByStaff.get(s.staff_id) ?? 0;
            const active = selectedStaff?.staff_id === s.staff_id;
            const overdue = tasks
              .filter((t) => (t.assigned_to_staff_id ?? t.staff_id) === s.staff_id)
              .filter((t) => t.progression !== "done" && isOverdue(t.due_date)).length;
            return (
              <button
                key={s.staff_id}
                onClick={() => setSelectedStaff(s)}
                className={`w-full text-left p-3 rounded-lg border transition-colors flex items-center gap-3 ${
                  active
                    ? "border-primary bg-primary/10"
                    : "border-border/60 bg-card hover:border-primary/40 hover:bg-muted/30"
                }`}
              >
                <div
                  className={`h-10 w-10 rounded-full flex items-center justify-center font-semibold text-sm shrink-0 ${active ? "bg-primary text-primary-foreground" : "bg-primary/15 text-primary"}`}
                >
                  {s.full_name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-foreground truncate">
                    {s.full_name}
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">{s.position}</div>
                  {s.region && (
                    <div className="text-[10px] text-muted-foreground/70 truncate">
                      📍 {s.region}
                    </div>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-bold text-foreground">{count}</div>
                  <div className="text-[10px] text-muted-foreground">tasks</div>
                  {overdue > 0 && (
                    <div className="text-[10px] text-rose-600 font-semibold">{overdue} overdue</div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </SectionCard>

      <div className="lg:col-span-2">
        {selectedStaff ? (
          <StaffTaskList staff={selectedStaff} tasks={selectedTasks} />
        ) : (
          <SectionCard title="Select a staff member" icon={UserCircle2}>
            <EmptyState
              message="Pick a team member on the left"
              hint="Their assigned tasks and progress will appear here."
            />
          </SectionCard>
        )}
      </div>
    </div>
  );
}

function StaffTaskList({ staff, tasks }: { staff: VlcStaff; tasks: LeadTask[] }) {
  return (
    <SectionCard
      title={`${staff.full_name}'s tasks`}
      description={staff.position}
      icon={ListTodo}
      actions={<span className="text-xs text-muted-foreground">{tasks.length} task(s)</span>}
    >
      {tasks.length === 0 ? (
        <EmptyState
          message="No tasks assigned yet"
          hint="Assign a new task from the All Tasks tab."
        />
      ) : (
        <div className="space-y-2.5">
          {tasks
            .slice()
            .sort((a, b) => {
              const order: Record<ProgressionStage, number> = {
                in_progress: 0,
                todo: 1,
                pending_review: 2,
                done: 3,
              };
              return (order[a.progression] ?? 9) - (order[b.progression] ?? 9);
            })
            .map((t) => (
              <MiniTaskRow key={t.task_id} task={t} />
            ))}
        </div>
      )}
    </SectionCard>
  );
}

function MiniTaskRow({ task }: { task: LeadTask }) {
  const col = COLUMNS.find((c) => c.id === task.progression);
  const overdue = task.progression !== "done" && isOverdue(task.due_date);
  const approaching =
    task.progression !== "done" && !isOverdue(task.due_date) && isApproaching(task.due_date);
  const days = daysUntilDue(task.due_date);
  const dotColor: Record<ProgressionStage, string> = {
    todo: "bg-amber-500",
    in_progress: "bg-blue-500",
    pending_review: "bg-purple-500",
    done: "bg-emerald-500",
  };
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg border border-border/70 bg-muted/20">
      <span
        className={`inline-block w-2 h-2 rounded-full shrink-0 ${dotColor[task.progression] ?? "bg-muted-foreground"}`}
      />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-foreground truncate">{task.title}</div>
        {task.description && (
          <div className="text-[12px] text-muted-foreground truncate">{task.description}</div>
        )}
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${PRIORITY_STYLES[task.priority]?.className ?? ""}`}
          >
            {PRIORITY_STYLES[task.priority]?.label ?? task.priority}
          </span>
          {task.due_date && (
            <span
              className={`text-[10px] flex items-center gap-0.5 ${overdue ? "text-rose-600 font-semibold" : approaching ? "text-amber-600 font-medium" : "text-muted-foreground"}`}
            >
              <CalendarRange className="h-3 w-3" />
              {new Date(task.due_date + "T00:00:00").toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
              })}
              {task.progression !== "done" && days !== null && (
                <span className="ml-1">
                  ({overdue ? `${Math.abs(days)}d late` : days === 0 ? "today" : `${days}d left`})
                </span>
              )}
            </span>
          )}
          {task.attachments && task.attachments.length > 0 && (
            <span className="text-[10px] text-emerald-700 dark:text-emerald-400 flex items-center gap-0.5">
              <Paperclip className="h-3 w-3" /> {task.attachments.length}
            </span>
          )}
          {task.comments && task.comments.length > 0 && (
            <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
              <MessageSquare className="h-3 w-3" /> {task.comments.length}
            </span>
          )}
        </div>
      </div>
      <StatusBadge status={col?.label ?? task.progression} className="text-[11px] !px-2 !py-0.5" />
    </div>
  );
}

/* ── All Tasks — Kanban with assign + comment ───────────────────────────── */

function TasksTab({
  staff,
  tasks,
  searchQuery,
  setSearchQuery,
  progressionFilter,
  setProgressionFilter,
  staffFilter,
  setStaffFilter,
  onRefresh,
}: {
  staff: VlcStaff[];
  tasks: LeadTask[];
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  progressionFilter: string;
  setProgressionFilter: (v: string) => void;
  staffFilter: string;
  setStaffFilter: (v: string) => void;
  onRefresh: () => void;
}) {
  const [assignOpen, setAssignOpen] = useState(false);
  const [commentTask, setCommentTask] = useState<LeadTask | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks…"
              className="w-full pl-9 h-9 text-sm rounded-md border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <select
            value={progressionFilter}
            onChange={(e) => setProgressionFilter(e.target.value)}
            className="h-9 text-sm rounded-md border border-border bg-card text-foreground px-2.5 focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All statuses</option>
            {COLUMNS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={staffFilter}
            onChange={(e) => setStaffFilter(e.target.value)}
            className="h-9 text-sm rounded-md border border-border bg-card text-foreground px-2.5 focus:outline-none focus:ring-2 focus:ring-ring max-w-[200px]"
          >
            <option value="all">All staff</option>
            {staff.map((s) => (
              <option key={s.staff_id} value={s.staff_id}>
                {s.full_name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <PrimaryButton
            onClick={() => setAssignOpen(true)}
            icon={<Plus className="h-4 w-4" />}
            size="sm"
          >
            Assign Task
          </PrimaryButton>
          <SecondaryButton onClick={onRefresh} icon={<RefreshCw className="h-4 w-4" />} size="sm">
            Refresh
          </SecondaryButton>
        </div>
      </div>

      {tasks.length === 0 ? (
        <SectionCard title="No matching tasks" icon={ListTodo}>
          <EmptyState
            message="No tasks match the current filters."
            hint="Adjust the filters or assign a new task."
          />
        </SectionCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {COLUMNS.map((col) => {
            const colTasks = tasks.filter((t) => t.progression === col.id);
            const ColIcon = col.icon;
            return (
              <div
                key={col.id}
                className={`flex flex-col rounded-xl border bg-card/70 border-border/80 shadow-xs min-h-[300px] border-t-4 ${col.accentBorder}`}
              >
                <div className="p-3.5 border-b border-border/60 flex items-center justify-between bg-muted/20">
                  <div className="flex items-center gap-2">
                    <ColIcon className={`h-4 w-4 ${col.color}`} />
                    <h3 className="font-semibold text-sm text-foreground">{col.label}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded ${col.badgeClass}`}>
                      {colTasks.length}
                    </span>
                  </div>
                </div>
                <div className="p-2.5 space-y-2.5 flex-1 overflow-y-auto max-h-[640px]">
                  {colTasks.length === 0 ? (
                    <div className="h-20 border-2 border-dashed rounded-lg flex items-center justify-center text-muted-foreground/60 text-xs">
                      No tasks
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <LeadTaskCard
                        key={task.task_id}
                        task={task}
                        onClick={() => setCommentTask(task)}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {assignOpen && (
        <AssignTaskModal
          staff={staff}
          onClose={() => setAssignOpen(false)}
          onSaved={() => {
            setAssignOpen(false);
            onRefresh();
          }}
        />
      )}
      {commentTask && (
        <CommentDrawer
          task={commentTask}
          staff={staff}
          onClose={() => setCommentTask(null)}
          onSaved={onRefresh}
        />
      )}
    </div>
  );
}

function LeadTaskCard({ task, onClick }: { task: LeadTask; onClick: () => void }) {
  const overdue = task.progression !== "done" && isOverdue(task.due_date);
  const approaching =
    task.progression !== "done" && !isOverdue(task.due_date) && isApproaching(task.due_date);
  const days = daysUntilDue(task.due_date);
  return (
    <div
      onClick={onClick}
      className="group p-3 rounded-lg border border-border/80 bg-card hover:border-primary/50 hover:shadow-md cursor-pointer transition-all"
    >
      {(overdue || approaching) && (
        <div
          className={`-mt-3 -mx-3 mb-2 h-0.5 rounded-full ${overdue ? "bg-rose-500" : "bg-amber-500"}`}
        />
      )}
      <div className="flex items-center justify-between gap-2 mb-1">
        <span
          className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${PRIORITY_STYLES[task.priority]?.className ?? ""}`}
        >
          {PRIORITY_STYLES[task.priority]?.label ?? task.priority}
        </span>
        {task.attachments && task.attachments.length > 0 && (
          <span className="text-[10px] text-emerald-700 dark:text-emerald-400 flex items-center gap-0.5">
            <Paperclip className="h-3 w-3" /> {task.attachments.length}
          </span>
        )}
      </div>
      <h4 className="text-sm font-semibold text-foreground line-clamp-2 mb-1 group-hover:text-primary">
        {task.title}
      </h4>
      {task.description && (
        <p className="text-[11px] text-muted-foreground line-clamp-2 mb-2">{task.description}</p>
      )}
      {task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {task.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1.5 border-t border-border/40">
        <div className="flex items-center gap-1.5 min-w-0">
          {task.due_date ? (
            <span
              className={`flex items-center gap-0.5 ${overdue ? "text-rose-600 font-semibold" : approaching ? "text-amber-600 font-medium" : ""}`}
            >
              <CalendarRange className="h-3 w-3" />
              {new Date(task.due_date + "T00:00:00").toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
              })}
              {task.progression !== "done" &&
                days !== null &&
                ` · ${overdue ? `${Math.abs(days)}d late` : days === 0 ? "today" : `${days}d left`}`}
            </span>
          ) : (
            <span>No due date</span>
          )}
        </div>
        {task.comments && task.comments.length > 0 && (
          <span className="flex items-center gap-0.5 shrink-0">
            <MessageSquare className="h-3 w-3" /> {task.comments.length}
          </span>
        )}
      </div>
    </div>
  );
}

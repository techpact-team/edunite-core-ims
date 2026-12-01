/**
 * MEALLeadDashboard — Dedicated dashboard for the MEAL Department Lead.
 *
 * The MEAL Lead sits between MEAL team members (monitors, collectors,
 * reviewers) and the Executive Lead. This dashboard:
 *
 *  1. Receives operational reports submitted by MEAL team members and lets
 *     the MEAL Lead accept them or return them with feedback.
 *  2. Lets the MEAL Lead prepare a consolidated MEAL executive report and
 *     submit it to the Executive Lead (the "Report to Executive" function).
 *  3. Tracks executive follow-up actions assigned to the MEAL Lead and lets
 *     the Lead update their progress.
 *  4. Surfaces MEAL KPIs drawn from the existing MEAL module state
 *     (plans, monitoring, evaluation, learning, reports).
 *
 * All persistence goes through the existing EMIS reporting RPCs
 * (`emis_lead_inbox`, `emis_reporting_workspace`, `emis_reporting_save`),
 * so the same staff identity, reporting relationships and audit trail are
 * reused — no fictional users, roles or departments are seeded.
 */
import { useState, useCallback, useEffect, useMemo } from "react";
import {
  Target,
  BarChart3,
  PieChart,
  Lightbulb,
  Inbox,
  Send,
  RotateCcw,
  Clock,
  AlertTriangle,
  RefreshCw,
  Plus,
  ListTodo,
  ArrowUpRight,
  Users,
} from "lucide-react";
import { useIMS } from "../ims-context";
import {
  PageHeader,
  SubTabs,
  PrimaryButton,
  SecondaryButton,
  StatCard,
  SectionCard,
  EmptyState,
} from "./ui-primitives";
import {
  type LeadInbox,
  type ExecutiveReport,
  type ReportingWorkspace,
} from "../types/reporting-framework";
import { errorMsg, loadInbox, loadWorkspace, Badge, FieldRow } from "./meal-lead/MealLeadHelpers";
import { OprReviewCard } from "./meal-lead/OprReviewCard";
import { ExecReportForm } from "./meal-lead/ExecReportForm";
import { ActionCard } from "./meal-lead/ActionCard";
import { MealTeamSection } from "./meal-lead/MealTeamSection";

type LeadTab = "overview" | "inbox" | "executive" | "actions" | "team";

export function MEALLeadDashboard() {
  const { state } = useIMS();
  const [activeTab, setActiveTab] = useState<LeadTab>("overview");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [inbox, setInbox] = useState<LeadInbox | null>(null);
  const [workspace, setWorkspace] = useState<ReportingWorkspace | null>(null);
  const [showExecForm, setShowExecForm] = useState(false);
  const [reviseReport, setReviseReport] = useState<ExecutiveReport | null>(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [oprInbox, ws] = await Promise.all([loadInbox("operational"), loadWorkspace()]);
      setInbox(oprInbox);
      setWorkspace(ws);
    } catch (e) {
      setError(errorMsg(e));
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

  const mealPlans = state.mealPlans;
  const mealMonitoring = state.mealMonitoringRecords;
  const mealEvaluations = state.mealEvaluationRecords;
  const mealLearning = state.mealLearningRecords;

  const pendingOpr = useMemo(
    () => inbox?.operationalReports.filter((r) => r.status === "submitted") ?? [],
    [inbox],
  );
  const myExecReports = useMemo(() => workspace?.executiveReports ?? [], [workspace]);
  const myActions = useMemo(() => workspace?.assignedActions ?? [], [workspace]);
  const overdueActions = useMemo(() => {
    const today = new Date().toISOString().split("T")[0]!;
    return myActions.filter(
      (a) => (a.status === "pending" || a.status === "in_progress") && a.due_at && a.due_at < today,
    );
  }, [myActions]);

  const tabs: {
    id: LeadTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number | undefined;
  }[] = [
    { id: "overview", label: "Overview", icon: Target },
    { id: "inbox", label: "Team Reports", icon: Inbox, badge: pendingOpr.length || undefined },
    {
      id: "executive",
      label: "Report to Executive",
      icon: Send,
      badge: myExecReports.filter((r) => r.status === "changes_requested").length || undefined,
    },
    {
      id: "actions",
      label: "Executive Actions",
      icon: ListTodo,
      badge:
        myActions.filter((a) => a.status === "pending" || a.status === "in_progress").length ||
        undefined,
    },
    { id: "team", label: "Team & Staff", icon: Users },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-muted-foreground">
        Loading MEAL Lead dashboard…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="MEAL Lead Dashboard"
        description="Consolidate MEAL department activity, review team reports, and report to the Executive Lead."
        icon={Target}
        actions={
          <SecondaryButton onClick={refresh} disabled={refreshing}>
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </SecondaryButton>
        }
      />

      {error && (
        <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/10 text-sm text-destructive">
          {error}
        </div>
      )}

      <SubTabs
        tabs={tabs}
        active={activeTab}
        onChange={(id: string) => setActiveTab(id as LeadTab)}
      />

      {activeTab === "overview" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <StatCard
              label="MEAL Plans"
              value={mealPlans.length}
              hint="Total plans"
              icon={Target}
              tone="neutral"
            />
            <StatCard
              label="Monitoring"
              value={mealMonitoring.length}
              hint="Records collected"
              icon={BarChart3}
              tone="info"
            />
            <StatCard
              label="Evaluations"
              value={mealEvaluations.length}
              hint="Completed"
              icon={PieChart}
              tone="review"
            />
            <StatCard
              label="Learning"
              value={mealLearning.length}
              hint="Lessons logged"
              icon={Lightbulb}
              tone="neutral"
            />
            <StatCard
              label="Pending Review"
              value={pendingOpr.length}
              hint="Team reports awaiting you"
              icon={Clock}
              tone="pending"
            />
            <StatCard
              label="Overdue Actions"
              value={overdueActions.length}
              hint="Executive follow-ups overdue"
              icon={AlertTriangle}
              tone="danger"
            />
          </div>

          <SectionCard
            title="Reporting Workflow"
            description="MEAL team → MEAL Lead → Executive Lead"
            icon={ArrowUpRight}
            bodyClassName="space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 rounded-lg border border-border bg-card">
                <div className="flex items-center gap-2 mb-1">
                  <Inbox className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Team Reports
                  </span>
                </div>
                <p className="text-2xl font-bold text-foreground">{pendingOpr.length}</p>
                <p className="text-[11px] text-muted-foreground">awaiting your review</p>
              </div>
              <div className="p-3 rounded-lg border border-border bg-card">
                <div className="flex items-center gap-2 mb-1">
                  <Send className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Executive Reports
                  </span>
                </div>
                <p className="text-2xl font-bold text-foreground">{myExecReports.length}</p>
                <p className="text-[11px] text-muted-foreground">
                  {myExecReports.filter((r) => r.status === "changes_requested").length} returned
                  for revision
                </p>
              </div>
              <div className="p-3 rounded-lg border border-border bg-card">
                <div className="flex items-center gap-2 mb-1">
                  <ListTodo className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Executive Actions
                  </span>
                </div>
                <p className="text-2xl font-bold text-foreground">
                  {
                    myActions.filter((a) => a.status === "pending" || a.status === "in_progress")
                      .length
                  }
                </p>
                <p className="text-[11px] text-muted-foreground">{overdueActions.length} overdue</p>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Needs Your Attention"
            description="Returned executive reports and overdue follow-ups"
            icon={AlertTriangle}
            bodyClassName="space-y-3"
          >
            {myExecReports.filter((r) => r.status === "changes_requested").length === 0 &&
            overdueActions.length === 0 ? (
              <EmptyState message="Nothing outstanding." hint="You're all caught up." />
            ) : (
              <div className="space-y-2">
                {myExecReports
                  .filter((r) => r.status === "changes_requested")
                  .map((r) => (
                    <div
                      key={r.id}
                      className="p-3 rounded-lg border border-amber-300/40 bg-amber-50/50 dark:bg-amber-900/10 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{r.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {r.reference} · Returned by Executive ·{" "}
                          {r.feedback ? "Feedback provided" : ""}
                        </p>
                      </div>
                      <SecondaryButton
                        size="sm"
                        onClick={() => {
                          setReviseReport(r);
                          setActiveTab("executive");
                          setShowExecForm(true);
                        }}
                      >
                        Revise
                      </SecondaryButton>
                    </div>
                  ))}
                {overdueActions.map((a) => (
                  <div
                    key={a.id}
                    className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{a.description}</p>
                      <p className="text-xs text-destructive">Overdue · Due {a.due_at}</p>
                    </div>
                    <SecondaryButton size="sm" onClick={() => setActiveTab("actions")}>
                      Update
                    </SecondaryButton>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {activeTab === "inbox" && (
        <SectionCard
          title="MEAL Team Reports"
          description="Operational reports submitted by MEAL monitors, collectors and reviewers"
          icon={Inbox}
          bodyClassName="space-y-3"
        >
          {!inbox || inbox.operationalReports.length === 0 ? (
            <EmptyState
              message="No team reports yet."
              hint="Reports submitted by your MEAL team members will appear here for review."
            />
          ) : (
            inbox.operationalReports.map((r) => (
              <OprReviewCard key={r.id} report={r} onAction={refresh} />
            ))
          )}
        </SectionCard>
      )}

      {activeTab === "executive" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              Prepare and submit consolidated MEAL department reports to the Executive Lead.
            </p>
            {!showExecForm && (
              <PrimaryButton
                onClick={() => {
                  setReviseReport(null);
                  setShowExecForm(true);
                }}
              >
                <Plus className="w-4 h-4" /> New Report
              </PrimaryButton>
            )}
          </div>

          {showExecForm && workspace && (
            <ExecReportForm
              workspace={workspace}
              editing={reviseReport ?? undefined}
              onDone={async () => {
                setShowExecForm(false);
                setReviseReport(null);
                await refresh();
              }}
            />
          )}

          <SectionCard
            title="My Executive Reports"
            description="Consolidated MEAL reports submitted to the Executive Lead"
            icon={Send}
            bodyClassName="space-y-3"
          >
            {myExecReports.length === 0 ? (
              <EmptyState
                message="No executive reports submitted yet."
                hint="Create your first consolidated MEAL report above."
              />
            ) : (
              myExecReports.map((r) => (
                <div key={r.id} className="border border-border rounded-xl bg-card p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{r.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {r.reference} · {r.period_label} · {r.recipient_name ?? "Executive Lead"}
                      </p>
                    </div>
                    <Badge status={r.status} />
                  </div>
                  <FieldRow label="Executive Summary" value={r.executive_summary} />
                  {r.feedback && <FieldRow label="Executive Feedback" value={r.feedback} />}
                  {r.status === "changes_requested" && (
                    <div className="pt-1">
                      <SecondaryButton
                        size="sm"
                        onClick={() => {
                          setReviseReport(r);
                          setShowExecForm(true);
                        }}
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Revise & Resubmit
                      </SecondaryButton>
                    </div>
                  )}
                </div>
              ))
            )}
          </SectionCard>
        </div>
      )}

      {activeTab === "actions" && (
        <SectionCard
          title="Executive Follow-up Actions"
          description="Tasks assigned to you by the Executive Lead from reviewed reports"
          icon={ListTodo}
          bodyClassName="space-y-3"
        >
          {myActions.length === 0 ? (
            <EmptyState
              message="No executive actions assigned to you."
              hint="Follow-up tasks from the Executive Lead will appear here."
            />
          ) : (
            myActions.map((a) => <ActionCard key={a.id} action={a} onAction={refresh} />)
          )}
        </SectionCard>
      )}

      {activeTab === "team" && (
        <MealTeamSection
          reporters={inbox?.reporters ?? []}
          operationalReports={inbox?.operationalReports ?? []}
          mealMonitoring={mealMonitoring}
          mealEvaluations={mealEvaluations}
          mealLearning={mealLearning}
        />
      )}
    </div>
  );
}

export default MEALLeadDashboard;

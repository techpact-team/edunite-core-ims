/**
 * MealProgrammeWorkspace — the expanded MEAL Programme Management shell.
 *
 * Nine capabilities, each a sub-tab with a create form and a live data table,
 * driven entirely by the meal_* tables (RLS-scoped browser client):
 *   1. Results Framework   — goals → objectives → outcomes → outputs → activities
 *   2. Indicator Tracking   — baseline / target / actual + auto achievement %
 *   3. Data Collection      — configurable forms, questions, collectors, evidence
 *   4. Beneficiary Mgmt     — programme beneficiary records
 *   5. Field Monitoring     — visits, observations, challenges, corrective actions
 *   6. Evaluation Mgmt      — baseline / midline / endline vs targets
 *   7. Accountability       — feedback & complaints workflow
 *   8. Lessons Learned      — approaches, challenges, lessons, recommendations
 *   9. MEAL Reporting        — programme / indicator / beneficiary / evaluation reports
 *
 * Connects to programme activities and feeds Executive Management reporting
 * through the existing Executive Reports view.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Target,
  BarChart3,
  ClipboardList,
  Users,
  MapPin,
  PieChart,
  MessageSquareWarning,
  Lightbulb,
  FileText,
  LayoutDashboard,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import {
  PageHeader,
  SectionCard,
  SubTabs,
  StatCard,
  SecondaryButton,
  InfoCallout,
} from "../ui-primitives";
import {
  loadMealProgramme,
  indicatorAchievement,
  type MealProgrammeData,
} from "./MealProgrammeData";
import { MealResultsFramework } from "./cap/MealResultsFramework";
import { MealIndicators } from "./cap/MealIndicators";
import { MealDataCollection } from "./cap/MealDataCollection";
import { MealBeneficiaries } from "./cap/MealBeneficiaries";
import { MealFieldMonitoring } from "./cap/MealFieldMonitoring";
import { MealEvaluations } from "./cap/MealEvaluations";
import { MealAccountability } from "./cap/MealAccountability";
import { MealLessons } from "./cap/MealLessons";
import { MealReporting } from "./cap/MealReporting";

export type MealProgTab =
  | "overview"
  | "framework"
  | "indicators"
  | "collection"
  | "beneficiaries"
  | "monitoring"
  | "evaluation"
  | "accountability"
  | "lessons"
  | "reporting";

export function MealProgrammeWorkspace({
  initialTab = "overview",
}: {
  initialTab?: MealProgTab;
} = {}) {
  const [tab, setTab] = useState<MealProgTab>(initialTab);
  const [data, setData] = useState<MealProgrammeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const d = await loadMealProgramme();
      setData(d);
    } catch (e) {
      setData(null);
      setError(e instanceof Error ? e.message : "Could not load MEAL programme data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const refresh = () => {
    setRefreshing(true);
    void load();
  };

  const after = async (res: { error: string | null }, okMsg: string) => {
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success(okMsg);
      await load();
    }
  };

  const tabs = useMemo(() => {
    if (!data) return [{ id: "overview", label: "Overview" }];
    return [
      { id: "overview", label: "Overview" },
      { id: "framework", label: "Results Framework", badge: data.resultsItems.length },
      { id: "indicators", label: "Indicators", badge: data.indicators.length },
      { id: "collection", label: "Data Collection", badge: data.dataForms.length },
      { id: "beneficiaries", label: "Beneficiaries", badge: data.beneficiaries.length },
      { id: "monitoring", label: "Field Monitoring", badge: data.fieldVisits.length },
      { id: "evaluation", label: "Evaluation", badge: data.evaluations.length },
      { id: "accountability", label: "Accountability", badge: data.feedback.length },
      { id: "lessons", label: "Lessons", badge: data.lessons.length },
      { id: "reporting", label: "Reporting", badge: data.reports.length },
    ];
  }, [data]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-sm text-muted-foreground">
        Loading MEAL Programme Management…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <PageHeader
          title="MEAL Programme Management"
          description="Results framework, indicators, data collection, beneficiaries, field monitoring, evaluation, accountability, lessons & reporting."
          icon={Target}
        />
        <SecondaryButton onClick={refresh} disabled={refreshing}>
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
        </SecondaryButton>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-sm">
          <p className="font-semibold">Data could not be loaded</p>
          <p className="mt-1">{error}</p>
        </div>
      )}

      <SubTabs tabs={tabs} active={tab} onChange={(id) => setTab(id as MealProgTab)} />

      {data && tab === "overview" && <Overview data={data} onNavigate={setTab} />}
      {data && tab === "framework" && <MealResultsFramework data={data} after={after} />}
      {data && tab === "indicators" && <MealIndicators data={data} after={after} />}
      {data && tab === "collection" && <MealDataCollection data={data} after={after} />}
      {data && tab === "beneficiaries" && <MealBeneficiaries data={data} after={after} />}
      {data && tab === "monitoring" && <MealFieldMonitoring data={data} after={after} />}
      {data && tab === "evaluation" && <MealEvaluations data={data} after={after} />}
      {data && tab === "accountability" && <MealAccountability data={data} after={after} />}
      {data && tab === "lessons" && <MealLessons data={data} after={after} />}
      {data && tab === "reporting" && <MealReporting data={data} after={after} />}
    </div>
  );
}

function Overview({
  data,
  onNavigate,
}: {
  data: MealProgrammeData;
  onNavigate: (t: MealProgTab) => void;
}) {
  const avgAchievement = useMemo(() => {
    const withPct = data.indicators
      .map((i) => indicatorAchievement(i))
      .filter((x): x is number => x != null);
    if (withPct.length === 0) return null;
    return Math.round(withPct.reduce((a, b) => a + b, 0) / withPct.length);
  }, [data.indicators]);

  const tiles: {
    tab: MealProgTab;
    label: string;
    value: number;
    icon: typeof Target;
    tone: string;
  }[] = [
    {
      tab: "framework",
      label: "Results items",
      value: data.resultsItems.length,
      icon: Target,
      tone: "neutral",
    },
    {
      tab: "indicators",
      label: "Indicators",
      value: data.indicators.length,
      icon: BarChart3,
      tone: "info",
    },
    {
      tab: "collection",
      label: "Data forms",
      value: data.dataForms.length,
      icon: ClipboardList,
      tone: "review",
    },
    {
      tab: "beneficiaries",
      label: "Beneficiaries",
      value: data.beneficiaries.length,
      icon: Users,
      tone: "positive",
    },
    {
      tab: "monitoring",
      label: "Field visits",
      value: data.fieldVisits.length,
      icon: MapPin,
      tone: "neutral",
    },
    {
      tab: "evaluation",
      label: "Evaluations",
      value: data.evaluations.length,
      icon: PieChart,
      tone: "review",
    },
    {
      tab: "accountability",
      label: "Feedback",
      value: data.feedback.length,
      icon: MessageSquareWarning,
      tone: "pending",
    },
    {
      tab: "lessons",
      label: "Lessons",
      value: data.lessons.length,
      icon: Lightbulb,
      tone: "neutral",
    },
    {
      tab: "reporting",
      label: "Reports",
      value: data.reports.length,
      icon: FileText,
      tone: "info",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {tiles.map((t) => (
          <button key={t.tab} onClick={() => onNavigate(t.tab)} className="text-left">
            <StatCard
              label={t.label}
              value={t.value}
              icon={t.icon}
              tone={t.tone as never}
              hint="Open section"
            />
          </button>
        ))}
      </div>

      <SectionCard title="Programme performance snapshot" icon={LayoutDashboard}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-lg border border-border p-4">
            <p className="text-xs text-muted-foreground uppercase">Avg. indicator achievement</p>
            <p className="text-3xl font-bold text-foreground mt-1">
              {avgAchievement == null ? "—" : `${avgAchievement}%`}
            </p>
          </div>
          <div className="rounded-lg border border-border p-4">
            <p className="text-xs text-muted-foreground uppercase">Verified indicators</p>
            <p className="text-3xl font-bold text-foreground mt-1">
              {data.indicators.filter((i) => i.verification_status === "verified").length}
            </p>
          </div>
          <div className="rounded-lg border border-border p-4">
            <p className="text-xs text-muted-foreground uppercase">Open feedback</p>
            <p className="text-3xl font-bold text-foreground mt-1">
              {data.feedback.filter((f) => f.resolution_status !== "closed").length}
            </p>
          </div>
        </div>
      </SectionCard>

      <InfoCallout tone="info" icon={Target}>
        MEAL records connect to programme activities and feed Executive Management reporting. Use
        the Executive Reports application to submit consolidated summaries to the Executive Lead.
      </InfoCallout>
    </div>
  );
}

export default MealProgrammeWorkspace;

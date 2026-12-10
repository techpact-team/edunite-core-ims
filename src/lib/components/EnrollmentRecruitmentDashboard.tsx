/**
 * Enrollment & Recruitment Dashboard.
 *
 * Live EMIS records for the enrollment pipeline (applications, decisions,
 * learners) and recruitment (vacancies, applicants, interviews). Every figure
 * is derived from those tables — a failed query shows an error, never a
 * misleading zero.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  CalendarClock,
  GraduationCap,
  UserPlus,
  Users,
  ClipboardList,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SectionCard, StatCard, StatusBadge } from "./ui-primitives";
import type { EnrollmentViewId } from "./enrollment-apps";
import {
  DataTable,
  ErrorBanner,
  LeadHeader,
  LoadingPanel,
  errorMsg,
  fmtDate,
} from "./lead-dashboard-ui";

interface ApplicationRow {
  application_id: string;
  applicant_name: string;
  application_summary: string;
  status: string;
  created_at: string;
  contact_email: string | null;
  contact_phone: string | null;
  review_note: string | null;
}

interface DecisionRow {
  application_id: string;
  decision: string;
  reason: string;
  created_at: string;
}

interface LearnerRow {
  learner_id: string;
  application_id: string;
  display_name: string;
  status: string;
  enrolled_at: string;
}

interface VacancyRow {
  id: string;
  title: string;
  department_code: string | null;
  status: string;
  opening_date: string;
  closing_date: string | null;
}

interface JobApplicationRow {
  id: string;
  vacancy_id: string;
  applicant_name: string;
  email: string | null;
  status: string;
  applied_at: string;
}

interface InterviewRow {
  id: string;
  application_id: string;
  scheduled_at: string | null;
  outcome: string;
  assessment: string;
}

interface EnrollmentWorkspace {
  applications: ApplicationRow[];
  decisions: DecisionRow[];
  learners: LearnerRow[];
  vacancies: VacancyRow[];
  jobApplications: JobApplicationRow[];
  interviews: InterviewRow[];
}

const CLOSED_RE = /closed|filled|cancel/i;

async function loadEnrollmentWorkspace(): Promise<EnrollmentWorkspace> {
  const [appsRes, decRes, lrnRes, vacRes, japRes, intRes] = await Promise.all([
    supabase
      .from("emis_applications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(300),
    supabase
      .from("emis_enrollment_decisions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(300),
    supabase
      .from("emis_learners")
      .select("*")
      .order("enrolled_at", { ascending: false })
      .limit(300),
    supabase
      .from("emis_job_vacancies")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("emis_job_applications")
      .select("*")
      .order("applied_at", { ascending: false })
      .limit(300),
    supabase
      .from("emis_job_interviews")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  for (const r of [appsRes, decRes, lrnRes, vacRes, japRes, intRes]) {
    if (r.error) throw r.error;
  }

  return {
    applications: (appsRes.data ?? []) as unknown as ApplicationRow[],
    decisions: (decRes.data ?? []) as unknown as DecisionRow[],
    learners: (lrnRes.data ?? []) as unknown as LearnerRow[],
    vacancies: (vacRes.data ?? []) as unknown as VacancyRow[],
    jobApplications: (japRes.data ?? []) as unknown as JobApplicationRow[],
    interviews: (intRes.data ?? []) as unknown as InterviewRow[],
  };
}

function buildModel(d: EnrollmentWorkspace) {
  const now = Date.now();
  const decisionByApp = new Map(d.decisions.map((x) => [x.application_id, x] as const));
  const applicantByApp = new Map(
    d.applications.map((a) => [a.application_id, a.applicant_name] as const),
  );
  const vacancyTitle = new Map(d.vacancies.map((v) => [v.id, v.title] as const));
  const interviewByJobApp = new Map(d.interviews.map((i) => [i.application_id, i] as const));
  const applicantsPerVacancy = new Map<string, number>();
  for (const j of d.jobApplications) {
    applicantsPerVacancy.set(j.vacancy_id, (applicantsPerVacancy.get(j.vacancy_id) ?? 0) + 1);
  }
  return {
    data: d,
    decisionByApp,
    applicantByApp,
    vacancyTitle,
    interviewByJobApp,
    applicantsPerVacancy,
    totals: {
      applications: d.applications.length,
      awaiting: d.applications.filter((a) => !decisionByApp.has(a.application_id)).length,
      learners: d.learners.length,
      openVacancies: d.vacancies.filter((v) => !CLOSED_RE.test(v.status ?? "")).length,
      jobApplicants: d.jobApplications.length,
      interviewsScheduled: d.interviews.filter(
        (i) => !!i.scheduled_at && new Date(i.scheduled_at).getTime() >= now,
      ).length,
    },
  };
}

type EnrollmentModel = ReturnType<typeof buildModel>;

export interface EnrollmentRecruitmentDashboardProps {
  activeSection?: EnrollmentViewId;
}

export function EnrollmentRecruitmentDashboard({
  activeSection,
}: EnrollmentRecruitmentDashboardProps = {}) {
  const view: EnrollmentViewId = activeSection ?? "overview";
  const [data, setData] = useState<EnrollmentWorkspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setData(await loadEnrollmentWorkspace());
    } catch (err) {
      setData(null);
      setError(errorMsg(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const model = useMemo(() => (data ? buildModel(data) : null), [data]);
  const refresh = () => {
    setRefreshing(true);
    void load();
  };

  if (loading) return <LoadingPanel label="Loading Enrollment & Recruitment dashboard…" />;

  const header = (
    <LeadHeader
      title="Enrollment & Recruitment"
      description="Enrollment pipeline, learners and recruitment from live EMIS records"
      onRefresh={refresh}
      refreshing={refreshing}
    />
  );

  if (error || !model) {
    return (
      <div className="space-y-4">
        {header}
        <ErrorBanner error={error ?? "Unknown error"} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {header}
      {view === "overview" && <EnrollmentOverview model={model} />}
      {view === "enrollment" && <EnrollmentList model={model} />}
      {view === "learners" && <LearnerList model={model} />}
      {view === "recruitment" && <RecruitmentView model={model} />}
    </div>
  );
}

function DecisionCell({ model, applicationId }: { model: EnrollmentModel; applicationId: string }) {
  const dec = model.decisionByApp.get(applicationId);
  return dec ? <StatusBadge status={dec.decision} /> : <StatusBadge status="Awaiting decision" />;
}

function EnrollmentOverview({ model }: { model: EnrollmentModel }) {
  const t = model.totals;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        <StatCard
          label="Applications"
          value={t.applications}
          icon={ClipboardList}
          hint="Enrollment applications"
        />
        <StatCard
          label="Awaiting decision"
          value={t.awaiting}
          icon={UserPlus}
          tone={t.awaiting > 0 ? "pending" : "neutral"}
          hint="No decision recorded"
        />
        <StatCard
          label="Learners"
          value={t.learners}
          icon={GraduationCap}
          tone="positive"
          hint="Enrolled learners"
        />
        <StatCard
          label="Open vacancies"
          value={t.openVacancies}
          icon={Briefcase}
          tone="review"
          hint="Not closed or filled"
        />
        <StatCard
          label="Job applicants"
          value={t.jobApplicants}
          icon={Users}
          hint="Recruitment applications"
        />
        <StatCard
          label="Interviews"
          value={t.interviewsScheduled}
          icon={CalendarClock}
          tone="info"
          hint="Scheduled, upcoming"
        />
      </div>
      <SectionCard
        title="Recent enrollment applications"
        description="Latest eight submissions and their decision"
      >
        <DataTable
          empty="No enrollment applications have been submitted yet."
          headers={["Applicant", "Submitted", "Application status", "Decision"]}
          rows={model.data.applications
            .slice(0, 8)
            .map((a) => [
              <span className="font-medium text-foreground">{a.applicant_name}</span>,
              fmtDate(a.created_at),
              <StatusBadge status={a.status} />,
              <DecisionCell model={model} applicationId={a.application_id} />,
            ])}
        />
      </SectionCard>
    </div>
  );
}

function EnrollmentList({ model }: { model: EnrollmentModel }) {
  return (
    <SectionCard
      title="Enrollment applications"
      description="All applications with their decision and review note"
    >
      <DataTable
        empty="No enrollment applications have been submitted yet."
        headers={[
          "Applicant",
          "Contact",
          "Submitted",
          "Application status",
          "Decision",
          "Reason / note",
        ]}
        rows={model.data.applications.map((a) => {
          const dec = model.decisionByApp.get(a.application_id);
          return [
            <span className="font-medium text-foreground">{a.applicant_name}</span>,
            a.contact_email || a.contact_phone || "—",
            fmtDate(a.created_at),
            <StatusBadge status={a.status} />,
            <DecisionCell model={model} applicationId={a.application_id} />,
            dec?.reason || a.review_note || "—",
          ];
        })}
      />
    </SectionCard>
  );
}

function LearnerList({ model }: { model: EnrollmentModel }) {
  return (
    <SectionCard title="Learners" description="Learners enrolled from approved applications">
      <DataTable
        empty="No learners have been enrolled yet."
        headers={["Learner", "Application", "Enrolled", "Status"]}
        rows={model.data.learners.map((l) => [
          <span className="font-medium text-foreground">{l.display_name}</span>,
          model.applicantByApp.get(l.application_id) ?? "—",
          fmtDate(l.enrolled_at),
          <StatusBadge status={l.status} />,
        ])}
      />
    </SectionCard>
  );
}

function RecruitmentView({ model }: { model: EnrollmentModel }) {
  return (
    <div className="space-y-5">
      <SectionCard title="Vacancies" description="Open and closed positions with applicant counts">
        <DataTable
          empty="No job vacancies have been published yet."
          headers={["Position", "Department", "Opens", "Closes", "Status", "Applicants"]}
          rows={model.data.vacancies.map((v) => [
            <span className="font-medium text-foreground">{v.title}</span>,
            v.department_code || "—",
            fmtDate(v.opening_date),
            fmtDate(v.closing_date),
            <StatusBadge status={v.status} />,
            model.applicantsPerVacancy.get(v.id) ?? 0,
          ])}
        />
      </SectionCard>
      <SectionCard
        title="Applicants & interviews"
        description="Recruitment applications and their interview status"
      >
        <DataTable
          empty="No recruitment applications have been received yet."
          headers={["Applicant", "Position", "Applied", "Status", "Interview", "Outcome"]}
          rows={model.data.jobApplications.map((j) => {
            const iv = model.interviewByJobApp.get(j.id);
            return [
              <span className="font-medium text-foreground">{j.applicant_name}</span>,
              model.vacancyTitle.get(j.vacancy_id) ?? "—",
              fmtDate(j.applied_at),
              <StatusBadge status={j.status} />,
              iv?.scheduled_at ? fmtDate(iv.scheduled_at) : "Not scheduled",
              iv?.outcome ? <StatusBadge status={iv.outcome} /> : "—",
            ];
          })}
        />
      </SectionCard>
    </div>
  );
}

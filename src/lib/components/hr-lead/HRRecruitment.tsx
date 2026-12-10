/**
 * Recruitment Management — applicant tracking: job vacancies, applications,
 * applicant profiles, shortlisting, interview schedules, interview
 * assessments, selection decisions and appointment records. Uses
 * public.emis_job_vacancies, emis_job_applications and emis_job_interviews.
 */
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  SubTabs,
  StatusBadge,
  EmptyState,
  PrimaryButton,
  SecondaryButton,
  Field,
} from "../ui-primitives";
import { HRHeader, fmtDate, inputCls, labelCls, type HRStaffRow } from "./hrShared";
import {
  type VacancyRow,
  type JobApplicationRow,
  type JobInterviewRow,
  prettyLabel,
} from "./hrPeopleShared";
import { AlertCircle, CheckCircle2, Plus, Briefcase } from "lucide-react";

const TABS = [
  { id: "vacancies", label: "Vacancies" },
  { id: "applications", label: "Applications" },
  { id: "interviews", label: "Interviews" },
];

const VACANCY_STATUS = ["draft", "open", "on_hold", "closed", "filled"];
const APP_STATUS = [
  "submitted",
  "shortlisted",
  "interview_scheduled",
  "selected",
  "appointed",
  "rejected",
  "withdrawn",
];
const INTERVIEW_OUTCOME = ["pending", "passed", "failed", "hold"];

export function HRRecruitment({
  data,
  onRefresh,
  refreshing,
}: {
  data: { staff: HRStaffRow[] };
  onNavigate: (v: any) => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [tab, setTab] = useState<string>("vacancies");
  const [vacancies, setVacancies] = useState<VacancyRow[]>([]);
  const [applications, setApplications] = useState<JobApplicationRow[]>([]);
  const [interviews, setInterviews] = useState<JobInterviewRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [v, a, i] = await Promise.all([
      supabase.from("emis_job_vacancies").select("*").order("created_at", { ascending: false }),
      supabase.from("emis_job_applications").select("*").order("applied_at", { ascending: false }),
      supabase.from("emis_job_interviews").select("*").order("created_at", { ascending: false }),
    ]);
    setVacancies((v.data as VacancyRow[]) ?? []);
    setApplications((a.data as JobApplicationRow[]) ?? []);
    setInterviews((i.data as JobInterviewRow[]) ?? []);
    setLoading(false);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const vacancyTitle = (id: string) =>
    vacancies.find((v) => v.id === id)?.title ?? "Unknown vacancy";
  const applicationName = (id: string) =>
    applications.find((a) => a.id === id)?.applicant_name ?? "Unknown applicant";

  return (
    <div className="space-y-4">
      <HRHeader
        title="Recruitment Management"
        description="Vacancies, applications, shortlisting, interviews and appointments."
        onRefresh={onRefresh}
        refreshing={refreshing}
      />
      <SubTabs tabs={TABS} active={tab} onChange={setTab} />
      {loading ? (
        <p className="text-sm text-muted-foreground text-center py-6">Loading…</p>
      ) : tab === "vacancies" ? (
        <VacanciesTab
          vacancies={vacancies}
          onRefresh={() => {
            void load();
            onRefresh();
          }}
        />
      ) : tab === "applications" ? (
        <ApplicationsTab
          applications={applications}
          interviews={interviews}
          vacancyTitle={vacancyTitle}
          onRefresh={() => {
            void load();
            onRefresh();
          }}
        />
      ) : interviews.length === 0 ? (
        <EmptyState
          message="No interviews scheduled"
          hint="Schedule interviews from an application."
        />
      ) : (
        <div className="border border-border rounded-xl bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="text-left font-semibold px-4 py-3">Applicant</th>
                <th className="text-left font-semibold px-4 py-3">Vacancy</th>
                <th className="text-left font-semibold px-4 py-3">Scheduled</th>
                <th className="text-left font-semibold px-4 py-3">Outcome</th>
                <th className="text-left font-semibold px-4 py-3">Assessment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {interviews.map((iv) => (
                <tr key={iv.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium text-foreground">
                    {applicationName(iv.application_id)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {vacancyTitle(
                      applications.find((a) => a.id === iv.application_id)?.vacancy_id ?? "",
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{fmtDate(iv.scheduled_at)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={prettyLabel(iv.outcome)} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground line-clamp-1">
                    {iv.assessment || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function VacanciesTab({
  vacancies,
  onRefresh,
}: {
  vacancies: VacancyRow[];
  onRefresh: () => void;
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [description, setDescription] = useState("");
  const [opening, setOpening] = useState(new Date().toISOString().slice(0, 10));
  const [closing, setClosing] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const create = async () => {
    setErr(null);
    if (!title.trim()) {
      setErr("Vacancy title is required.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.from("emis_job_vacancies").insert({
        title: title.trim(),
        department_code: department || null,
        description,
        status: "open",
        opening_date: opening,
        closing_date: closing || null,
      });
      if (error) throw error;
      setTitle("");
      setDepartment("");
      setDescription("");
      setClosing("");
      setShowCreate(false);
      onRefresh();
    } catch (e: any) {
      setErr(e?.message ?? "Could not create vacancy.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <PrimaryButton onClick={() => setShowCreate((s) => !s)}>
          <Plus className="w-4 h-4" /> New vacancy
        </PrimaryButton>
      </div>
      {showCreate && (
        <div className="bg-card border border-border rounded-xl p-4 space-y-3 max-w-2xl">
          {err && (
            <p className="text-sm text-destructive flex items-start gap-1.5">
              <AlertCircle className="w-4 h-4 mt-0.5" />
              {err}
            </p>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Title">
              <input
                className={inputCls}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </Field>
            <Field label="Department Code">
              <input
                className={inputCls}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Opening Date">
                <input
                  type="date"
                  className={inputCls}
                  value={opening}
                  onChange={(e) => setOpening(e.target.value)}
                />
              </Field>
              <Field label="Closing Date">
                <input
                  type="date"
                  className={inputCls}
                  value={closing}
                  onChange={(e) => setClosing(e.target.value)}
                />
              </Field>
            </div>
          </div>
          <Field label="Description">
            <textarea
              rows={3}
              className={inputCls}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>
          <PrimaryButton onClick={create} disabled={busy}>
            {busy ? "Creating…" : "Create vacancy"}
          </PrimaryButton>
        </div>
      )}
      {vacancies.length === 0 ? (
        <EmptyState message="No job vacancies" hint="Create a vacancy to begin recruitment." />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {vacancies.map((v) => (
            <div key={v.id} className="bg-card border border-border rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-bold text-foreground">{v.title}</h3>
              </div>
              {v.description && (
                <p className="text-xs text-muted-foreground line-clamp-3">{v.description}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Opened {fmtDate(v.opening_date)}
                {v.closing_date ? ` · closes ${fmtDate(v.closing_date)}` : ""}
              </p>
              <StatusBadge status={prettyLabel(v.status)} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ApplicationsTab({
  applications,
  interviews,
  vacancyTitle,
  onRefresh,
}: {
  applications: JobApplicationRow[];
  interviews: JobInterviewRow[];
  vacancyTitle: (id: string) => string;
  onRefresh: () => void;
}) {
  const [selected, setSelected] = useState<JobApplicationRow | null>(null);

  if (selected) {
    return (
      <ApplicationDetail
        application={selected}
        vacancyTitle={vacancyTitle}
        hasInterview={interviews.some((iv) => iv.application_id === selected.id)}
        onBack={() => setSelected(null)}
        onRefresh={onRefresh}
      />
    );
  }

  if (applications.length === 0) {
    return (
      <EmptyState
        message="No applications"
        hint="Applications will appear as they are submitted."
      />
    );
  }

  return (
    <div className="border border-border rounded-xl bg-card overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-muted-foreground">
          <tr>
            <th className="text-left font-semibold px-4 py-3">Applicant</th>
            <th className="text-left font-semibold px-4 py-3">Vacancy</th>
            <th className="text-left font-semibold px-4 py-3">Applied</th>
            <th className="text-left font-semibold px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {applications.map((a) => (
            <tr
              key={a.id}
              onClick={() => setSelected(a)}
              className="cursor-pointer hover:bg-muted/30"
            >
              <td className="px-4 py-3 font-medium text-foreground">{a.applicant_name}</td>
              <td className="px-4 py-3 text-muted-foreground">{vacancyTitle(a.vacancy_id)}</td>
              <td className="px-4 py-3 text-muted-foreground">{fmtDate(a.applied_at)}</td>
              <td className="px-4 py-3">
                <StatusBadge status={prettyLabel(a.status)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ApplicationDetail({
  application,
  vacancyTitle,
  hasInterview,
  onBack,
  onRefresh,
}: {
  application: JobApplicationRow;
  vacancyTitle: (id: string) => string;
  hasInterview: boolean;
  onBack: () => void;
  onRefresh: () => void;
}) {
  const [status, setStatus] = useState(application.status);
  const [scheduledAt, setScheduledAt] = useState("");
  const [assessment, setAssessment] = useState("");
  const [outcome, setOutcome] = useState("pending");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const updateStatus = async (newStatus: string) => {
    setErr(null);
    setMsg(null);
    setBusy(true);
    try {
      const { error } = await supabase
        .from("emis_job_applications")
        .update({ status: newStatus })
        .eq("id", application.id);
      if (error) throw error;
      setStatus(newStatus);
      setMsg(`Application marked as ${prettyLabel(newStatus)}.`);
      onRefresh();
    } catch (e: any) {
      setErr(e?.message ?? "Could not update status.");
    } finally {
      setBusy(false);
    }
  };

  const scheduleInterview = async () => {
    setErr(null);
    setMsg(null);
    setBusy(true);
    try {
      const { error } = await supabase.from("emis_job_interviews").insert({
        application_id: application.id,
        scheduled_at: scheduledAt || null,
        assessment,
        outcome,
      });
      if (error) throw error;
      await supabase
        .from("emis_job_applications")
        .update({ status: "interview_scheduled" })
        .eq("id", application.id);
      setStatus("interview_scheduled");
      setMsg("Interview scheduled.");
      onRefresh();
    } catch (e: any) {
      setErr(e?.message ?? "Could not schedule interview.");
    } finally {
      setBusy(false);
    }
  };

  const profile = application.profile ?? {};

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-sm text-muted-foreground hover:text-foreground">
        ← Back to applications
      </button>
      <HRHeader
        title={application.applicant_name}
        description={`Applied for ${vacancyTitle(application.vacancy_id)} · ${fmtDate(application.applied_at)}`}
      />
      {err && <p className="text-sm text-destructive">{err}</p>}
      {msg && (
        <p className="text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" />
          {msg}
        </p>
      )}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-xl p-4 space-y-2 text-sm">
          <h3 className="text-sm font-bold text-foreground">Applicant Profile</h3>
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">Email:</span> {application.email ?? "—"}
          </p>
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">Phone:</span> {application.phone ?? "—"}
          </p>
          {profile.qualifications && (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">Qualifications:</span>{" "}
              {String(profile.qualifications)}
            </p>
          )}
          {profile.experience && (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">Experience:</span>{" "}
              {String(profile.experience)}
            </p>
          )}
        </div>
        <div className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-foreground">Shortlisting & Selection</h3>
          <Field label="Application Status">
            <select
              className={inputCls}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                void updateStatus(e.target.value);
              }}
            >
              {APP_STATUS.map((s) => (
                <option key={s} value={s}>
                  {prettyLabel(s)}
                </option>
              ))}
            </select>
          </Field>
          {!hasInterview && (
            <>
              <div className="border-t border-border pt-3 space-y-2">
                <span className={labelCls}>Schedule Interview</span>
                <Field label="Date & Time">
                  <input
                    type="datetime-local"
                    className={inputCls}
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                  />
                </Field>
                <Field label="Outcome">
                  <select
                    className={inputCls}
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value)}
                  >
                    {INTERVIEW_OUTCOME.map((o) => (
                      <option key={o} value={o}>
                        {prettyLabel(o)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Assessment Notes">
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={assessment}
                    onChange={(e) => setAssessment(e.target.value)}
                  />
                </Field>
                <PrimaryButton onClick={scheduleInterview} disabled={busy}>
                  {busy ? "Scheduling…" : "Schedule interview"}
                </PrimaryButton>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Regional Field Trainer — Application 9: Regional Performance Reporting.
 *
 * Generates regional (trainer) and national (NC) performance summaries
 * covering training activities, participants reached, implementation progress,
 * achievements and outstanding actions. Field activities can be linked to MEAL
 * indicators and programme records so implementation results feed into MEAL
 * monitoring. The National Coordinator sees the national aggregate; trainers
 * see their own regional slice.
 */
import { useMemo, useState } from "react";
import { BarChart3, Plus, Trash2, Link2 } from "lucide-react";
import {
  Field,
  inputCls,
  insertRecord,
  deleteRecord,
  Modal,
  PageHeader,
  StatusBadge,
  TABLES,
  useRecords,
  formatDate,
  type FieldTrainerContextValue,
  type TrainingSession,
  type SuccessStory,
  type CorrectedIssue,
  type CoordinatorReport,
  type RegionalAssignment,
  type MealLink,
} from "./RftShared";
import { toast } from "sonner";

const REPORT_STATUS_MAP: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  submitted: "bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400",
  delivered: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400",
  reviewed: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
  refinements_requested: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
};

const ISSUE_STATUS_MAP: Record<string, string> = {
  reported: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
  in_progress: "bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400",
  corrected: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
  verified: "bg-primary/15 text-primary",
};

export function RftPerformance({ ctx }: { ctx: FieldTrainerContextValue }) {
  const training = useRecords<TrainingSession>(TABLES.training);
  const stories = useRecords<SuccessStory>(TABLES.stories);
  const issues = useRecords<CorrectedIssue>(TABLES.issues);
  const reports = useRecords<CoordinatorReport>(TABLES.reports);
  const assignments = useRecords<RegionalAssignment>(TABLES.assignments, "created_at");
  const mealLinks = useRecords<MealLink>(TABLES.mealLinks, "created_at");

  const [linkOpen, setLinkOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const stats = useMemo(() => {
    const totalParticipants = training.rows.reduce((sum, t) => sum + (t.participants ?? 0), 0);
    const totalAttendance = training.rows.reduce((sum, t) => sum + (t.attendance ?? 0), 0);
    const completedReports = reports.rows.filter((r) => r.status === "reviewed").length;
    const submittedReports = reports.rows.filter(
      (r) => r.status === "submitted" || r.status === "delivered",
    ).length;
    const delayedReports = reports.rows.filter((r) => r.status === "refinements_requested").length;
    const openIssues = issues.rows.filter(
      (i) => i.status === "reported" || i.status === "in_progress",
    ).length;
    const verifiedIssues = issues.rows.filter((i) => i.status === "verified").length;
    const activeAssignments = assignments.rows.filter((a) => a.status === "active").length;
    const overdueAssignments = assignments.rows.filter(
      (a) =>
        a.status === "active" &&
        a.assignment_deadline &&
        new Date(a.assignment_deadline) < new Date(),
    ).length;
    return {
      totalParticipants,
      totalAttendance,
      completedReports,
      submittedReports,
      delayedReports,
      openIssues,
      verifiedIssues,
      activeAssignments,
      overdueAssignments,
    };
  }, [training.rows, reports.rows, issues.rows, assignments.rows]);

  const reportProgress = useMemo(() => {
    const total = reports.rows.length;
    const completed = reports.rows.filter((r) => r.status === "reviewed").length;
    return total > 0 ? Math.round((completed / total) * 100) : 0;
  }, [reports.rows]);

  const isNC = ctx.isNationalCoordinator;

  return (
    <div className="space-y-5">
      <PageHeader
        title={isNC ? "National Performance Reporting" : "Regional Performance Reporting"}
        description={
          isNC
            ? "National summary of training activities, participants reached, implementation progress and outstanding actions across all regions."
            : "Regional summary of your training activities, participants reached, implementation progress and outstanding actions."
        }
        icon={BarChart3}
        actions={
          <button
            onClick={() => setLinkOpen(true)}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="w-4 h-4" /> Link to MEAL / Programme
          </button>
        }
      />

      {/* Summary stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Training Sessions" value={training.rows.length} />
        <Stat label="Participants Reached" value={stats.totalParticipants} />
        <Stat label="Success Stories" value={stories.rows.length} />
        <Stat label="Corrective Actions" value={issues.rows.length} />
        <Stat label="Reports Submitted" value={stats.submittedReports} />
        <Stat label="Reports Completed" value={stats.completedReports} />
        <Stat label="Open Corrective Actions" value={stats.openIssues} tone="amber" />
        <Stat label="Overdue Assignments" value={stats.overdueAssignments} tone="rose" />
      </div>

      {/* Report progress */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground">Report Completion Progress</h3>
          <span className="text-sm font-semibold text-primary">{reportProgress}%</span>
        </div>
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${reportProgress}%` }}
          />
        </div>
        <p className="text-[11px] text-muted-foreground">
          {stats.completedReports} of {reports.rows.length} reports reviewed and completed ·{" "}
          {stats.delayedReports} returned for correction.
        </p>
      </div>

      {/* Outstanding actions summary */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-bold text-foreground">Outstanding Actions</h3>
        <div className="grid sm:grid-cols-3 gap-3 text-sm">
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide">
              Active assignments
            </p>
            <p className="text-lg font-bold text-foreground">{stats.activeAssignments}</p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide">
              Open corrective actions
            </p>
            <p className="text-lg font-bold text-foreground">{stats.openIssues}</p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide">
              Reports returned
            </p>
            <p className="text-lg font-bold text-foreground">{stats.delayedReports}</p>
          </div>
        </div>
      </div>

      {/* Reports status breakdown */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-bold text-foreground">Field Report Status</h3>
        {reports.rows.length === 0 ? (
          <p className="text-xs text-muted-foreground">No reports recorded.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="text-left px-3 py-2 font-semibold">Reference</th>
                  <th className="text-left px-3 py-2 font-semibold">Title</th>
                  <th className="text-left px-3 py-2 font-semibold">Region</th>
                  <th className="text-left px-3 py-2 font-semibold">Participants</th>
                  <th className="text-left px-3 py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {reports.rows.map((r) => (
                  <tr key={r.record_id} className="hover:bg-muted/20">
                    <td className="px-3 py-2 font-mono text-[11px] text-muted-foreground">
                      {r.reference}
                    </td>
                    <td className="px-3 py-2 font-medium text-foreground">{r.title}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {r.region || r.region_scope || "—"}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {r.participants_reached ?? "—"}
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge status={r.status} map={REPORT_STATUS_MAP} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Corrective action status */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-bold text-foreground">Corrective Action Status</h3>
        {issues.rows.length === 0 ? (
          <p className="text-xs text-muted-foreground">No corrective actions recorded.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="text-left px-3 py-2 font-semibold">Reference</th>
                  <th className="text-left px-3 py-2 font-semibold">Issue</th>
                  <th className="text-left px-3 py-2 font-semibold">Responsible</th>
                  <th className="text-left px-3 py-2 font-semibold">Deadline</th>
                  <th className="text-left px-3 py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {issues.rows.map((i) => (
                  <tr key={i.record_id} className="hover:bg-muted/20">
                    <td className="px-3 py-2 font-mono text-[11px] text-muted-foreground">
                      {i.reference}
                    </td>
                    <td className="px-3 py-2 font-medium text-foreground">{i.title}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {i.responsible_person || "—"}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {formatDate(i.action_deadline)}
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge status={i.status} map={ISSUE_STATUS_MAP} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MEAL / programme links */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Link2 className="w-4 h-4 text-primary" /> MEAL & Programme Links
        </h3>
        <p className="text-[11px] text-muted-foreground">
          Field activities linked to MEAL indicators and programme records so implementation results
          feed into MEAL monitoring.
        </p>
        {mealLinks.rows.length === 0 ? (
          <p className="text-xs text-muted-foreground">No MEAL links recorded yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="text-left px-3 py-2 font-semibold">Activity</th>
                  <th className="text-left px-3 py-2 font-semibold">MEAL Indicator</th>
                  <th className="text-left px-3 py-2 font-semibold">Programme</th>
                  <th className="text-left px-3 py-2 font-semibold">Notes</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {mealLinks.rows.map((l) => (
                  <tr key={l.link_id} className="hover:bg-muted/20">
                    <td className="px-3 py-2 text-muted-foreground capitalize">
                      {l.record_type} · {l.record_id.slice(0, 8)}
                    </td>
                    <td className="px-3 py-2 text-foreground">{l.meal_indicator_ref || "—"}</td>
                    <td className="px-3 py-2 text-foreground">{l.programme_ref || "—"}</td>
                    <td className="px-3 py-2 text-muted-foreground max-w-[200px] truncate">
                      {l.notes || "—"}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        onClick={async () => {
                          try {
                            await deleteRecord(TABLES.mealLinks, l.link_id, "link_id");
                            toast.success("MEAL link removed.");
                            void mealLinks.reload();
                          } catch (err) {
                            toast.error(
                              err instanceof Error ? err.message : "Could not remove the link.",
                            );
                          }
                        }}
                        className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <MealLinkForm
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        ctx={ctx}
        training={training.rows}
        stories={stories.rows}
        issues={issues.rows}
        reports={reports.rows}
        submitting={submitting}
        setSubmitting={setSubmitting}
        onSaved={() => {
          setLinkOpen(false);
          void mealLinks.reload();
        }}
      />
    </div>
  );
}

function MealLinkForm({
  open,
  onClose,
  ctx,
  training,
  stories,
  issues,
  reports,
  submitting,
  setSubmitting,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  ctx: FieldTrainerContextValue;
  training: TrainingSession[];
  stories: SuccessStory[];
  issues: CorrectedIssue[];
  reports: CoordinatorReport[];
  submitting: boolean;
  setSubmitting: (b: boolean) => void;
  onSaved: () => void;
}) {
  const [recordType, setRecordType] = useState<MealLink["record_type"]>("training");
  const [recordId, setRecordId] = useState("");
  const [indicator, setIndicator] = useState("");
  const [programme, setProgramme] = useState("");
  const [notes, setNotes] = useState("");

  const options = useMemo(() => {
    if (recordType === "training")
      return training.map((t) => ({ id: t.record_id, label: `${t.reference} — ${t.title}` }));
    if (recordType === "stories")
      return stories.map((s) => ({ id: s.record_id, label: `${s.reference} — ${s.title}` }));
    if (recordType === "issues")
      return issues.map((i) => ({ id: i.record_id, label: `${i.reference} — ${i.title}` }));
    return reports.map((r) => ({ id: r.record_id, label: `${r.reference} — ${r.title}` }));
  }, [recordType, training, stories, issues, reports]);

  const save = async () => {
    if (!recordId) {
      toast.error("Select a field activity to link.");
      return;
    }
    setSubmitting(true);
    try {
      await insertRecord(TABLES.mealLinks, {
        record_type: recordType,
        record_id: recordId,
        meal_indicator_ref: indicator.trim(),
        programme_ref: programme.trim(),
        notes: notes.trim(),
      });
      toast.success("Field activity linked to MEAL indicator and programme.");
      setRecordId("");
      setIndicator("");
      setProgramme("");
      setNotes("");
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create the link.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Link Field Activity to MEAL / Programme" wide>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Activity Type">
          <select
            className={inputCls}
            value={recordType}
            onChange={(e) => {
              setRecordType(e.target.value as MealLink["record_type"]);
              setRecordId("");
            }}
          >
            <option value="training">Training Session</option>
            <option value="stories">Success Story</option>
            <option value="issues">Corrective Action</option>
            <option value="reports">Field Report</option>
          </select>
        </Field>
        <Field label="Field Activity" required>
          <select
            className={inputCls}
            value={recordId}
            onChange={(e) => setRecordId(e.target.value)}
          >
            <option value="">Select an activity…</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="MEAL Indicator Reference">
          <input
            className={inputCls}
            placeholder="e.g. IND-001 — Households reached"
            value={indicator}
            onChange={(e) => setIndicator(e.target.value)}
          />
        </Field>
        <Field label="Programme Reference">
          <input
            className={inputCls}
            placeholder="e.g. PROG-VLC-2026"
            value={programme}
            onChange={(e) => setProgramme(e.target.value)}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Notes">
            <textarea
              className={inputCls}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
        </div>
      </div>
      <div className="flex justify-end pt-2 border-t border-border">
        <button
          onClick={save}
          disabled={submitting}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          <Link2 className="w-4 h-4" /> Create Link
        </button>
      </div>
    </Modal>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | string;
  tone?: "amber" | "rose";
}) {
  const accent =
    tone === "amber" ? "text-amber-600" : tone === "rose" ? "text-rose-600" : "text-foreground";
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className={`text-2xl font-bold ${accent}`}>{value}</p>
      <p className="text-[11px] text-muted-foreground mt-1">{label}</p>
    </div>
  );
}

/**
 * StaffHrForms — "Forms from HR" section for the Regular Staff Dashboard.
 *
 * Staff see evaluation/forms that HR has published to their department, open
 * them, answer the configured questions, and submit. Submissions reach HR's
 * Forms & Evaluations → Responses view, and HR can mark them reviewed.
 *
 * Reuses the existing emis_hr subsystem:
 *  - emis_hr_workspace() RPC → returns the caller's department forms + own
 *    responses (RLS-scoped, no new tables).
 *  - emis_hr_save('respond', { form_id, answers }) → inserts the response.
 *
 * No re-entry of identity: the authenticated staff_id is resolved server-side.
 */
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { FileText, Send, CheckCircle2, AlertCircle, RefreshCw, ArrowLeft } from "lucide-react";
import { PageHeader, SecondaryButton, PrimaryButton } from "../ui-primitives";
import { notifyStaffSubmissionFn } from "@/lib/staff-submission-notifications.functions";

interface HrForm {
  id: string;
  title: string;
  department: string;
  questions: Array<{ label: string; type: "text" | "number" | "date"; required: boolean }>;
  review: boolean;
  created_at: string;
}

interface HrResponse {
  id: string;
  form_id: string;
  staff_id: string;
  answers: any[];
  created_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
}

function fmtDate(d: string | null): string {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return d;
  }
}

export function StaffHrForms() {
  const [forms, setForms] = useState<HrForm[]>([]);
  const [responses, setResponses] = useState<HrResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [openForm, setOpenForm] = useState<HrForm | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const { data, error } = await (supabase.rpc as any)("emis_hr_workspace");
      if (error) throw error;
      const ws = data as any;
      setForms((ws?.forms ?? []) as HrForm[]);
      setResponses((ws?.responses ?? []) as HrResponse[]);
    } catch (e: any) {
      setErr(e?.message ?? "Could not load your HR forms.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (openForm) {
    return (
      <FormResponder
        form={openForm}
        existing={responses.find((r) => r.form_id === openForm.id) ?? null}
        onBack={() => setOpenForm(null)}
        onSubmitted={load}
      />
    );
  }

  const responseFor = (formId: string) => responses.find((r) => r.form_id === formId);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <PageHeader
          title="Forms from HR"
          description="Evaluation forms and questionnaires assigned to you by HR."
          icon={FileText}
        />
        <SecondaryButton onClick={load} disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </SecondaryButton>
      </div>

      {err && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive">
          {err}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground text-center py-6">Loading your forms…</p>
      ) : forms.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 text-center">
          <FileText className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
          <p className="text-sm font-medium text-foreground">No forms assigned yet</p>
          <p className="text-xs text-muted-foreground mt-1">
            Forms HR publishes to your department will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {forms.map((f) => {
            const resp = responseFor(f.id);
            const submitted = !!resp;
            const reviewed = !!resp?.reviewed_at;
            return (
              <div
                key={f.id}
                className="rounded-xl border border-border bg-card p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{f.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {(f.questions ?? []).length} question(s) · Assigned {fmtDate(f.created_at)}
                    {f.review ? " · Reviewed by HR" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {reviewed ? (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                      Reviewed
                    </span>
                  ) : submitted ? (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
                      Submitted
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                      Awaiting
                    </span>
                  )}
                  <PrimaryButton onClick={() => setOpenForm(f)} disabled={submitted}>
                    {submitted ? "View" : "Open Form"}
                  </PrimaryButton>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FormResponder({
  form,
  existing,
  onBack,
  onSubmitted,
}: {
  form: HrForm;
  existing: HrResponse | null;
  onBack: () => void;
  onSubmitted: () => void;
}) {
  const questions = form.questions ?? [];
  const [answers, setAnswers] = useState<string[]>(
    existing ? (existing.answers ?? questions.map(() => "")) : questions.map(() => ""),
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const setAnswer = (i: number, v: string) =>
    setAnswers((prev) => prev.map((a, idx) => (idx === i ? v : a)));

  const submit = async () => {
    setErr("");
    setMsg("");
    // Validate required answers.
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q) continue;
      if (q.required && !(answers[i] ?? "").trim()) {
        setErr(`Question ${i + 1} is required.`);
        return;
      }
      if (q.type === "number" && (answers[i] ?? "").trim() && isNaN(Number(answers[i]))) {
        setErr(`Question ${i + 1} must be a number.`);
        return;
      }
    }
    setBusy(true);
    try {
      const { error } = await (supabase.rpc as any)("emis_hr_save", {
        p_action: "respond",
        p_data: { form_id: form.id, answers },
      });
      if (error) throw error;
      setMsg("Your response has been submitted to HR.");
      void notifyStaffSubmissionFn({
        data: {
          kind: "hr_form",
          recordId: form.id,
          recordType: "hr_form",
          summary: `Submitted HR form "${form.title}".`,
        },
      });
      onSubmitted();
      setTimeout(onBack, 900);
    } catch (e: any) {
      setErr(e?.message ?? "Could not submit your response. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (existing) {
    return (
      <div className="space-y-4">
        <button
          onClick={onBack}
          className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
        >
          <ArrowLeft className="w-4 h-4" /> Back to forms
        </button>
        <PageHeader title={form.title} description="Your submitted response." icon={FileText} />
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          {questions.map((q, i) => (
            <div key={i} className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {q.label}
              </p>
              <p className="text-sm text-foreground whitespace-pre-wrap">
                {(existing.answers ?? [])[i] || "—"}
              </p>
            </div>
          ))}
          {existing.reviewed_at && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                Reviewed by HR on {fmtDate(existing.reviewed_at)}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button
        onClick={onBack}
        className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
      >
        <ArrowLeft className="w-4 h-4" /> Back to forms
      </button>
      <PageHeader
        title={form.title}
        description="Complete and submit this form to HR."
        icon={FileText}
      />

      {err && (
        <p className="text-sm text-destructive flex items-start gap-1.5">
          <AlertCircle className="w-4 h-4 mt-0.5" /> {err}
        </p>
      )}
      {msg && (
        <p className="text-sm text-emerald-700 dark:text-emerald-400 flex items-start gap-1.5">
          <CheckCircle2 className="w-4 h-4 mt-0.5" /> {msg}
        </p>
      )}

      <div className="rounded-xl border border-border bg-card p-4 space-y-4">
        {questions.map((q, i) => (
          <div key={i} className="space-y-1">
            <label className="text-sm font-medium text-foreground">
              {q.label}
              {q.required && <span className="text-destructive"> *</span>}
            </label>
            {q.type === "text" ? (
              <textarea
                rows={2}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={answers[i] ?? ""}
                onChange={(e) => setAnswer(i, e.target.value)}
              />
            ) : (
              <input
                type={q.type === "number" ? "number" : "date"}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={answers[i] ?? ""}
                onChange={(e) => setAnswer(i, e.target.value)}
              />
            )}
          </div>
        ))}
        <div className="flex justify-end gap-2">
          <SecondaryButton onClick={onBack} disabled={busy}>
            Cancel
          </SecondaryButton>
          <PrimaryButton onClick={submit} disabled={busy}>
            <Send className="w-4 h-4" /> {busy ? "Submitting…" : "Submit Form"}
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

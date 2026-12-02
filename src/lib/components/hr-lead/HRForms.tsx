/**
 * HR Forms & Evaluations — no-code form builder using the existing
 * emis_hr.forms + emis_hr.responses tables and the emis_hr_save RPC.
 * Supports: create form, add questions (text/number/date), publish to a
 * department, view responses, mark reviewed. Preserves form versions.
 */
import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Save,
  Send,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { SubTabs, PrimaryButton, SecondaryButton, StatusBadge, EmptyState } from "../ui-primitives";
import type { HRWorkspaceData } from "./hrShared";
import { fmtDate, inputCls, labelCls, HRHeader, loadHRWorkspace } from "./hrShared";
import type { HRViewId } from "../hr-apps";

const TABS = [
  { id: "builder", label: "Questions" },
  { id: "responses", label: "Responses" },
  { id: "published", label: "Settings" },
];

interface Question {
  label: string;
  type: "text" | "number" | "date";
  required: boolean;
}

export function HRForms({
  data,
  onRefresh,
  refreshing,
}: {
  data: HRWorkspaceData;
  onNavigate: (v: HRViewId) => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [tab, setTab] = useState<string>("builder");
  return (
    <div className="space-y-4">
      <HRHeader
        title="Forms & Evaluations"
        description="Create and distribute custom evaluation forms to staff and Leads."
        onRefresh={onRefresh}
        refreshing={refreshing}
      />
      <SubTabs tabs={TABS} active={tab} onChange={setTab} />
      {tab === "builder" && <FormBuilder data={data} onRefresh={onRefresh} />}
      {tab === "responses" && <Responses data={data} onRefresh={onRefresh} />}
      {tab === "published" && <PublishedForms data={data} onRefresh={onRefresh} />}
    </div>
  );
}

function FormBuilder({ data, onRefresh }: { data: HRWorkspaceData; onRefresh: () => void }) {
  const departments = useMemo(
    () => Array.from(new Set(data.staff.map((s) => s.department_name).filter(Boolean))) as string[],
    [data.staff],
  );
  const [title, setTitle] = useState("");
  const [dept, setDept] = useState<string>(departments[0] ?? "");
  const [review, setReview] = useState(true);
  const [qs, setQs] = useState<Question[]>([{ label: "", type: "text", required: true }]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const change = (i: number, patch: Partial<Question>) =>
    setQs(qs.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));
  const move = (i: number, off: number) => {
    const c = qs.slice();
    c.splice(i + off, 0, ...c.splice(i, 1));
    setQs(c);
  };

  const publish = async () => {
    setErr(null);
    setMsg(null);
    if (!title.trim()) {
      setErr("Enter a form title.");
      return;
    }
    if (!dept) {
      setErr("Select a target department.");
      return;
    }
    if (qs.some((q) => !q.label.trim())) {
      setErr("Every question needs a label.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await (supabase.rpc as any)("emis_hr_save", {
        p_action: "publish",
        p_data: {
          title: title.trim(),
          department: dept,
          questions: qs.map((q) => ({ label: q.label.trim(), type: q.type, required: q.required })),
          review,
        },
      });
      if (error) throw error;
      setMsg(`Form "${title.trim()}" published to ${dept}. Recipients will be notified.`);
      setTitle("");
      setQs([{ label: "", type: "text", required: true }]);
      onRefresh();
    } catch (e: any) {
      setErr(e?.message ?? "Could not publish the form.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-4">
      <h3 className="text-sm font-bold text-foreground">Create a form</h3>
      {err && (
        <p className="text-sm text-destructive flex items-start gap-1.5">
          <AlertCircle className="w-4 h-4 mt-0.5" />
          {err}
        </p>
      )}
      {msg && (
        <p className="text-sm text-emerald-700 dark:text-emerald-400 flex items-start gap-1.5">
          <CheckCircle2 className="w-4 h-4 mt-0.5" />
          {msg}
        </p>
      )}
      <div>
        <label className={labelCls}>Form title</label>
        <input
          className={inputCls}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={160}
          placeholder="e.g. Staff Performance Evaluation — Q4"
        />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Publish to department</label>
          <select className={inputCls} value={dept} onChange={(e) => setDept(e.target.value)}>
            <option value="">Select department…</option>
            {departments.map((d) => (
              <option key={d} value={d as string}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input type="checkbox" checked={review} onChange={(e) => setReview(e.target.checked)} />
            Send submissions to HR for review
          </label>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-foreground">Questions</span>
          <SecondaryButton
            size="sm"
            onClick={() => setQs([...qs, { label: "", type: "text", required: true }])}
            disabled={qs.length >= 50}
          >
            <Plus className="w-3.5 h-3.5" /> Add question
          </SecondaryButton>
        </div>
        {qs.map((q, i) => (
          <div key={i} className="rounded-lg border border-border p-3 space-y-2">
            <input
              className={inputCls}
              value={q.label}
              onChange={(e) => change(i, { label: e.target.value })}
              placeholder={`Question ${i + 1}`}
              maxLength={200}
            />
            <div className="flex flex-wrap items-center gap-3">
              <select
                className={inputCls + " w-auto"}
                value={q.type}
                onChange={(e) => change(i, { type: e.target.value as Question["type"] })}
              >
                <option value="text">Short answer</option>
                <option value="number">Number</option>
                <option value="date">Date</option>
              </select>
              <label className="flex items-center gap-1.5 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={q.required}
                  onChange={(e) => change(i, { required: e.target.checked })}
                />{" "}
                Required
              </label>
              <div className="ml-auto flex gap-1">
                <button
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  className="p-1.5 rounded hover:bg-muted text-muted-foreground disabled:opacity-30"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  onClick={() => move(i, 1)}
                  disabled={i === qs.length - 1}
                  className="p-1.5 rounded hover:bg-muted text-muted-foreground disabled:opacity-30"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setQs(qs.filter((_, idx) => idx !== i))}
                  disabled={qs.length === 1}
                  className="p-1.5 rounded hover:bg-muted text-destructive disabled:opacity-30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end gap-2">
        <SecondaryButton
          onClick={() => {
            setQs([{ label: "", type: "text", required: true }]);
            setTitle("");
          }}
          disabled={busy}
        >
          Clear
        </SecondaryButton>
        <PrimaryButton onClick={publish} disabled={busy}>
          <Send className="w-4 h-4" /> {busy ? "Publishing…" : "Publish form"}
        </PrimaryButton>
      </div>
    </div>
  );
}

function Responses({ data, onRefresh }: { data: HRWorkspaceData; onRefresh: () => void }) {
  const [formFilter, setFormFilter] = useState<string>("");
  const responses = useMemo(
    () => (formFilter ? data.responses.filter((r) => r.form_id === formFilter) : data.responses),
    [data.responses, formFilter],
  );
  const staffName = (id: string) => data.staff.find((s) => s.staff_id === id)?.full_name ?? "—";
  const formTitle = (id: string) => data.forms.find((f) => f.id === id)?.title ?? "—";

  return (
    <div className="space-y-3">
      <div className="bg-card border border-border rounded-xl p-3">
        <label className={labelCls}>Filter by form</label>
        <select
          className={inputCls}
          value={formFilter}
          onChange={(e) => setFormFilter(e.target.value)}
        >
          <option value="">All forms</option>
          {data.forms.map((f) => (
            <option key={f.id} value={f.id}>
              {f.title}
            </option>
          ))}
        </select>
      </div>
      {responses.length === 0 ? (
        <EmptyState message="No responses yet" hint="Submitted form responses will appear here." />
      ) : (
        <div className="border border-border rounded-xl bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="text-left font-semibold px-4 py-3">Form</th>
                <th className="text-left font-semibold px-4 py-3">Staff</th>
                <th className="text-left font-semibold px-4 py-3">Submitted</th>
                <th className="text-left font-semibold px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {responses.slice(0, 50).map((r) => (
                <tr key={r.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium text-foreground">{formTitle(r.form_id)}</td>
                  <td className="px-4 py-3">{staffName(r.staff_id)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{fmtDate(r.created_at)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.reviewed_at ? "reviewed" : "pending"} />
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

function PublishedForms({ data, onRefresh }: { data: HRWorkspaceData; onRefresh: () => void }) {
  if (data.forms.length === 0) {
    return (
      <EmptyState
        message="No published forms"
        hint="Create a form above to distribute it to staff."
      />
    );
  }
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      {data.forms.map((f) => (
        <div key={f.id} className="bg-card border border-border rounded-xl p-4 space-y-2">
          <p className="text-sm font-bold text-foreground">{f.title}</p>
          <p className="text-xs text-muted-foreground">Department: {f.department}</p>
          <p className="text-xs text-muted-foreground">
            {(f.questions ?? []).length} question(s) · Created {fmtDate(f.created_at)}
          </p>
          <p className="text-xs text-muted-foreground">
            {f.review ? "Submissions reviewed by HR" : "Submissions received without review"}
          </p>
        </div>
      ))}
    </div>
  );
}

import { useState } from "react";
import { PrimaryButton, SecondaryButton, SectionCard, EmptyState } from "../ui-primitives";
import { departments, row, field, type PanelProps, type Question, type HRForm } from "./workspace";
function Questions({ questions }: { questions: Question[] }) {
  return (
    <>
      {questions.map((q, i) => (
        <label key={i} className="block">
          {q.label}
          {q.required ? " *" : ""}
          <input
            className={field}
            type={q.type}
            step={q.type === "number" ? "any" : undefined}
            name={"answer" + i}
            required={q.required}
            maxLength={2000}
          />
        </label>
      ))}
    </>
  );
}
function Builder({ data, save }: PanelProps) {
  const allowed = departments(data.staff.filter((s) => s.customize)),
    [title, setTitle] = useState(""),
    [dept, setDept] = useState(allowed[0]![0]),
    [review, setReview] = useState(true),
    [preview, setPreview] = useState(false);
  const blank = (): Question => ({ label: "", type: "text", required: true });
  const [qs, setQs] = useState<Question[]>([blank()]);
  function change(index: number, patch: Partial<Question>) {
    setQs(qs.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  }
  function move(i: number, offset: number) {
    const copy = qs.slice();
    copy.splice(i + offset, 0, ...copy.splice(i, 1));
    setQs(copy);
  }
  return (
    <SectionCard title="Create an HR form" bodyClassName="space-y-3">
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await save("publish", { title, department: dept, questions: qs, review })) {
            setQs([blank()]);
            setTitle("");
            setPreview(false);
          }
        }}
      >
        <label>
          Form title
          <input
            className={field}
            required
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label>
          Publish to department
          <select className={field} value={dept} onChange={(e) => setDept(e.target.value)}>
            {allowed.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {qs.map((q, i) => (
          <div key={i} className={row}>
            <label>
              Question {i + 1}
              <input
                className={field}
                required
                value={q.label}
                maxLength={200}
                onChange={(e) => change(i, { label: e.target.value })}
              />
            </label>
            <label>
              Answer type
              <select
                className={field}
                value={q.type}
                onChange={(e) => change(i, { type: e.target.value as Question["type"] })}
              >
                <option value="text">Short answer</option>
                <option value="number">Number</option>
                <option value="date">Date</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={q.required}
                onChange={(e) => change(i, { required: e.target.checked })}
              />{" "}
              Required
            </label>
            <div className="flex flex-wrap gap-2">
              <SecondaryButton type="button" disabled={!i} onClick={() => move(i, -1)}>
                Move up
              </SecondaryButton>
              <SecondaryButton
                type="button"
                disabled={i === qs.length - 1}
                onClick={() => move(i, 1)}
              >
                Move down
              </SecondaryButton>
              <SecondaryButton
                type="button"
                disabled={qs.length === 1}
                onClick={() => setQs(qs.filter((_, idx) => idx !== i))}
              >
                Remove
              </SecondaryButton>
            </div>
          </div>
        ))}
        <SecondaryButton
          type="button"
          disabled={qs.length >= 50}
          onClick={() => setQs([...qs, blank()])}
        >
          Add question
        </SecondaryButton>
        <label>
          <input type="checkbox" checked={review} onChange={(e) => setReview(e.target.checked)} />{" "}
          Send submissions to HR for review
        </label>
        <div className="flex gap-2">
          <SecondaryButton type="button" onClick={() => setPreview(!preview)}>
            Preview
          </SecondaryButton>
          <PrimaryButton>Publish form</PrimaryButton>
        </div>
      </form>
      {preview && (
        <fieldset disabled className={row}>
          <legend>{title || "Form preview"}</legend>
          <Questions questions={qs} />
        </fieldset>
      )}
    </SectionCard>
  );
}
function Published({ data, save, form }: { form: HRForm } & PanelProps) {
  const responses = data.responses.filter((r) => r.form_id === form.id),
    mine = responses.find((r) => r.staff_id === data.actor);
  const manager = data.staff.some((s) => s.managed && s.department === form.department);
  return (
    <details className={row}>
      <summary className="cursor-pointer font-semibold">
        {form.title} · {form.department}
      </summary>
      {form.department === data.department && !mine && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const v = new FormData(e.currentTarget);
            void save("respond", {
              form_id: form.id,
              answers: form.questions.map((_, i) => String(v.get("answer" + i) ?? "")),
            });
          }}
        >
          <Questions questions={form.questions} />
          <PrimaryButton>Submit response</PrimaryButton>
        </form>
      )}
      {(manager || mine) && (
        <div className="space-y-2">
          <h3 className="font-semibold">
            {manager ? "Submissions (" + responses.length + ")" : "Your submission"}
          </h3>
          {responses.map((r) => (
            <div key={r.id} className={row}>
              <strong>{data.staff.find((s) => s.id === r.staff_id)?.name ?? r.staff_id}</strong>
              {form.questions.map((q, i) => (
                <p key={i}>
                  {q.label} · {r.answers[i] || "—"}
                </p>
              ))}
              <p>{r.reviewed_at ? "Reviewed" : form.review ? "Pending review" : "Received"}</p>
              {manager && form.review && !r.reviewed_at && (
                <SecondaryButton
                  onClick={() => void save("review", { form_id: form.id, id: r.id })}
                >
                  Mark reviewed
                </SecondaryButton>
              )}
            </div>
          ))}
        </div>
      )}
    </details>
  );
}
export function FormsPanel(props: PanelProps) {
  const { data } = props;
  return (
    <div className="space-y-4">
      {data.staff.some((s) => s.customize) && <Builder {...props} />}
      <SectionCard title="Published HR forms" bodyClassName="space-y-3">
        {data.forms.map((f) => (
          <Published key={f.id} form={f} {...props} />
        ))}
        {!data.forms.length && <EmptyState message="No published forms for your department." />}
      </SectionCard>
    </div>
  );
}

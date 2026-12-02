import { useState } from "react";
import { PrimaryButton, SecondaryButton, SectionCard, EmptyState } from "../ui-primitives";
import {
  departments,
  field,
  row,
  today,
  attendanceLabels,
  attendanceStatus,
  downloadDocument,
  errorMessage,
  type Staff,
  type PanelProps,
} from "./workspace";
import { readAsDataUrl } from "../../file-utils";
export function StaffSelect({
  staff,
  value,
  onChange,
  all = false,
}: {
  staff: Staff[];
  value: string;
  onChange: (s: string) => void;
  all?: boolean;
}) {
  return (
    <label>
      Staff member
      <select
        className={field}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={!all}
      >
        {all && <option value="">All staff</option>}
        {staff.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name} ({s.id})
          </option>
        ))}
      </select>
    </label>
  );
}
export function Records({ data, save }: PanelProps) {
  const staff = data.staff.filter((s) => s.managed);
  const [search, setSearch] = useState(""),
    [selected, setSelected] = useState(""),
    [title, setTitle] = useState(""),
    [error, setError] = useState("");
  const filtered = staff.filter((s) =>
    [s.name, s.position, s.departmentName, s.id].some((x) =>
      x.toLowerCase().includes(search.toLowerCase()),
    ),
  );
  const person = filtered.find((s) => s.id === selected) ?? filtered[0];
  const docs = data.documents.filter((d) => d.staff_id === person?.id);
  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      file = new FormData(form).get("file");
    if (!person || !(file instanceof File)) return;
    setError("");
    try {
      if (file.size < 1 || file.size > 4194304)
        throw new Error("Choose a non-empty file up to 4 MB.");
      const content = (await readAsDataUrl(file)).split(",")[1]!;
      if (await save("document", { staff_id: person.id, title, filename: file.name, content })) {
        setTitle("");
        form.reset();
      }
    } catch (err) {
      setError(errorMessage(err));
    }
  }
  return (
    <SectionCard title="Staff records" bodyClassName="space-y-4">
      <label>
        Search by name, position, or department
        <input
          type="search"
          className={field}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setTitle("");
          }}
        />
      </label>
      {person ? (
        <>
          <StaffSelect
            staff={filtered}
            value={person.id}
            onChange={(v) => {
              setSelected(v);
              setTitle("");
            }}
          />
          <p>
            {person.position} · {person.departmentName}
          </p>
          <form key={person.id} onSubmit={upload} className={row}>
            <label>
              Document title
              <input
                className={field}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={160}
              />
            </label>
            <label>
              Employment document (up to 4 MB)
              <input className={field} type="file" name="file" required />
            </label>
            <PrimaryButton>
              Save {docs.some((d) => d.title === title.trim()) ? "new version" : "document"}
            </PrimaryButton>
          </form>
          {docs.map((d) => (
            <div key={d.id} className={row}>
              <strong>
                {d.title} · v{d.version}
              </strong>
              <p>
                {d.filename} · {d.created_at.slice(0, 10)}
              </p>
              <div className="flex flex-wrap gap-2">
                <SecondaryButton
                  onClick={() =>
                    void downloadDocument(d.id).catch((e) => setError(errorMessage(e)))
                  }
                >
                  Download
                </SecondaryButton>
                <SecondaryButton onClick={() => setTitle(d.title)}>
                  Upload another version
                </SecondaryButton>
              </div>
            </div>
          ))}
          {!docs.length && <EmptyState message="No personnel documents on file." />}
        </>
      ) : (
        <EmptyState message="No matching staff." />
      )}
      {error && <p role="alert">{error}</p>}
    </SectionCard>
  );
}
export function Activities({ data, save }: PanelProps) {
  const staff = data.staff.filter((s) => s.managed);
  const [id, setId] = useState(staff[0]!.id);
  return (
    <SectionCard title="Employment activities" bodyClassName="space-y-3">
      <form
        className={row}
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget,
            values = new FormData(form);
          if (
            await save("activity", {
              ...Object.fromEntries(Array.from(values.entries(), ([k, v]) => [k, String(v)])),
              staff_id: id,
            })
          )
            form.reset();
        }}
      >
        <StaffSelect staff={staff} value={id} onChange={setId} />
        <label>
          Activity
          <select className={field} name="kind">
            {[
              "Induction",
              "Onboarding",
              "Contract renewal",
              "Probation review",
              "Performance review",
              "Exit",
            ].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Notes
          <textarea className={field} name="note" required maxLength={2000} />
        </label>
        <label>
          Follow-up date
          <input className={field} name="due" type="date" />
        </label>
        <label>
          Supporting document
          <select key={id} className={field} name="document_id">
            <option value="">None</option>
            {data.documents
              .filter((d) => d.staff_id === id)
              .map((d) => (
                <option value={d.id} key={d.id}>
                  {d.title} (v{d.version})
                </option>
              ))}
          </select>
        </label>
        <PrimaryButton>Record activity</PrimaryButton>
      </form>
      {!data.activities.length && <EmptyState message="No employment activities recorded." />}
      {data.activities.map((a) => (
        <div className={row} key={a.id}>
          <strong>
            {a.kind} · {staff.find((s) => s.id === a.staff_id)?.name}
          </strong>
          <p>{a.note}</p>
          {a.document_id && (
            <p>Document · {data.documents.find((d) => d.id === a.document_id)?.title}</p>
          )}
          <p>
            {a.completed_at
              ? "Completed " + a.completed_at.slice(0, 10)
              : a.due
                ? (a.due < today() ? "Overdue since " : "Due ") + a.due
                : "Pending"}
          </p>
          {!a.completed_at && (
            <SecondaryButton onClick={() => void save("complete", { id: a.id })}>
              Mark complete
            </SecondaryButton>
          )}
        </div>
      ))}
    </SectionCard>
  );
}
export function Attendance({ data, save }: PanelProps) {
  const staff = data.staff.filter((s) => s.managed);
  const [dept, setDept] = useState(""),
    [id, setId] = useState(""),
    [date, setDate] = useState(today);
  const byDept = staff.filter((s) => !dept || s.department === dept);
  const visible = byDept.filter((s) => !id || s.id === id);
  const statuses = visible.map((s) => attendanceStatus(data, s.id, date));
  return (
    <SectionCard title="Attendance register" bodyClassName="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <label>
          Date
          <input
            type="date"
            className={field}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          Department
          <select
            className={field}
            value={dept}
            onChange={(e) => {
              setDept(e.target.value);
              setId("");
            }}
          >
            <option value="">All permitted departments</option>
            {departments(staff).map(([v, n]) => (
              <option value={v} key={v}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <StaffSelect all staff={byDept} value={id} onChange={setId} />
      </div>
      {date && (
        <>
          <p>
            {Array.from(new Set(statuses))
              .map((s) => s + " " + statuses.filter((x) => x === s).length)
              .join(" · ")}
          </p>
          {visible.map((s, i) => (
            <div className={row} key={s.id}>
              <strong>{s.name}</strong>
              <p>{statuses[i]}</p>
              {statuses[i] === "Missing" && (
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void save("attendance", {
                      staff_id: s.id,
                      date,
                      status: String(new FormData(e.currentTarget).get("status")),
                    });
                  }}
                >
                  <select aria-label={"Attendance for " + s.name} name="status" className={field}>
                    {Object.entries(attendanceLabels).map(([v, n]) => (
                      <option key={v} value={v}>
                        {n}
                      </option>
                    ))}
                  </select>
                  <PrimaryButton>Record</PrimaryButton>
                </form>
              )}
            </div>
          ))}
        </>
      )}
    </SectionCard>
  );
}

export function HRRequestsPanel({ data, save }: PanelProps) {
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});
  return (
    <SectionCard title="HR requests" bodyClassName="space-y-3">
      {!data.hrRequests?.length && <EmptyState message="No HR requests from staff yet." />}
      {data.hrRequests?.map((r) => {
        const fb = feedbackMap[r.id] ?? "";
        const pending = r.status === "pending" || r.status === "submitted";
        return (
          <div className={row} key={r.id}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <strong>
                {r.request_type} · {r.subject}
              </strong>
              <span className="text-xs font-semibold capitalize px-2 py-0.5 rounded bg-muted text-muted-foreground">
                {r.status}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Staff: {data.staff.find((s) => s.id === r.staff_id)?.name ?? r.staff_id} · Submitted{" "}
              {r.created_at.slice(0, 10)}
            </p>
            {r.feedback && <p className="text-xs text-foreground/80">Feedback · {r.feedback}</p>}
            {pending && (
              <div className="space-y-2 pt-1">
                <input
                  className={field}
                  placeholder="Optional HR response or decision note"
                  value={fb}
                  onChange={(e) => setFeedbackMap((prev) => ({ ...prev, [r.id]: e.target.value }))}
                />
                <div className="flex flex-wrap gap-2">
                  <PrimaryButton
                    onClick={() => void save("hr_approve", { id: r.id, feedback: fb })}
                  >
                    Approve
                  </PrimaryButton>
                  <SecondaryButton
                    onClick={() => void save("hr_review", { id: r.id, feedback: fb })}
                  >
                    Mark reviewed
                  </SecondaryButton>
                  <SecondaryButton
                    onClick={() => void save("hr_return", { id: r.id, feedback: fb })}
                  >
                    Return
                  </SecondaryButton>
                  <SecondaryButton
                    onClick={() => void save("hr_reject", { id: r.id, feedback: fb })}
                  >
                    Decline
                  </SecondaryButton>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </SectionCard>
  );
}

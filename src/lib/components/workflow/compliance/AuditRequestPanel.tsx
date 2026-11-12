import React, { useState } from "react";
import { usePersistedState } from "../../../use-persisted-state";
import { useIMS } from "../../../ims-context";
import {
  SectionCard,
  StatusBadge,
  EmptyState,
  RefChip,
  Field,
  PrimaryButton,
  SecondaryButton,
  InfoCallout,
} from "../../ui-primitives";
import { FileSearch, Plus, Users, Lock } from "lucide-react";
import { toast } from "sonner";
import {
  AuditRequestF35,
  AuditRequestStatus,
  AuditorAccount,
  AuditorQandA,
} from "../../../types/compliance-audit-records";
import {
  INITIAL_AUDIT_REQUESTS,
  INITIAL_AUDITOR_ACCOUNTS,
  INITIAL_AUDITOR_QA,
} from "../../../data/compliance-audit-records";
import { LegalEntityId } from "../../../types/master-workflow";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

type EntityFilter = <T extends { entityId: LegalEntityId }>(l: T[]) => T[];

export function AuditRequestPanel({
  filter,
  isAuditor,
}: {
  filter: EntityFilter;
  isAuditor: boolean;
}) {
  const { currentUser } = useIMS();
  const [items, setItems] = usePersistedState<AuditRequestF35[]>(
    "auditRequests",
    INITIAL_AUDIT_REQUESTS,
  );
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    owner: "",
    preparer: "",
    reviewer: "",
    dueDate: "",
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.preparer || !form.reviewer) return;
    if (form.preparer === form.reviewer) {
      toast.error("Preparer and reviewer must be different people (segregation of duties).");
      return;
    }
    const rec: AuditRequestF35 = {
      id: `ar35-${Date.now()}`,
      reference: `E2S-MW-F35-2025-${Math.floor(1000 + Math.random() * 9000)}`,
      entityId: "E2S-MW",
      title: form.title,
      description: form.description,
      owner: form.owner,
      preparer: form.preparer,
      reviewer: form.reviewer,
      dueDate: form.dueDate,
      status: "Requested",
      auditorConfirmationAttached: false,
      versions: [],
      auditorNotifiedOfChange: false,
      createdAt: new Date().toISOString().substring(0, 10),
    };
    setItems([rec, ...items]);
    setShowForm(false);
    setForm({ title: "", description: "", owner: "", preparer: "", reviewer: "", dueDate: "" });
    toast.success("Audit request created.");
  };

  const advance = (id: string, status: AuditRequestStatus) => {
    setItems((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    toast.success(`Request marked ${status}.`);
  };

  const acceptWithConfirmation = (id: string) => {
    setItems((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: "Accepted", auditorConfirmationAttached: true } : r,
      ),
    );
    toast.success("Accepted — auditor confirmation attached.");
  };

  const uploadVersion = (id: string) => {
    setItems((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              versions: [
                ...r.versions,
                {
                  version: r.versions.length + 1,
                  fileName: `response-v${r.versions.length + 1}.pdf`,
                  uploadedAt: new Date().toISOString().substring(0, 10),
                  uploadedBy: currentUser.name,
                },
              ],
              auditorNotifiedOfChange: true,
            }
          : r,
      ),
    );
    toast.success("New version uploaded — auditor notified, old versions retained.");
  };

  const list = filter(items);

  return (
    <SectionCard
      title="F35 — Audit Request Tracker"
      description="Each request has a unique ID, owner, due date and status. Preparer ≠ reviewer. 'Accepted' requires auditor confirmation."
      icon={FileSearch}
      actions={
        !isAuditor && (
          <PrimaryButton onClick={() => setShowForm(!showForm)}>
            <Plus className="w-4 h-4" /> New Request
          </PrimaryButton>
        )
      }
      bodyClassName="space-y-3"
    >
      {showForm && (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
        >
          <Field label="Title" required>
            <input
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </Field>
          <Field label="Owner">
            <input
              className={inputCls}
              value={form.owner}
              onChange={(e) => setForm({ ...form, owner: e.target.value })}
            />
          </Field>
          <Field label="Preparer" required>
            <input
              className={inputCls}
              value={form.preparer}
              onChange={(e) => setForm({ ...form, preparer: e.target.value })}
              required
            />
          </Field>
          <Field label="Reviewer (must differ)" required>
            <input
              className={inputCls}
              value={form.reviewer}
              onChange={(e) => setForm({ ...form, reviewer: e.target.value })}
              required
            />
          </Field>
          <Field label="Due Date">
            <input
              type="date"
              className={inputCls}
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </Field>
          <Field label="Description" className="md:col-span-2">
            <textarea
              className={inputCls}
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>
          <div className="col-span-full">
            <PrimaryButton type="submit">Create Request</PrimaryButton>
          </div>
        </form>
      )}
      {list.length === 0 ? (
        <EmptyState message="No audit requests." />
      ) : (
        list.map((r) => (
          <div key={r.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <RefChip>{r.reference}</RefChip>
                <span className="font-bold text-foreground">{r.title}</span>
              </div>
              <StatusBadge status={r.status} />
            </div>
            <div className="text-[14px] text-muted-foreground">
              Owner: <span className="text-foreground">{r.owner}</span> · Preparer:{" "}
              <span className="text-foreground">{r.preparer}</span> · Reviewer:{" "}
              <span className="text-foreground">{r.reviewer}</span> · Due: {r.dueDate}
            </div>
            {r.description && <p className="text-[14px] text-muted-foreground">{r.description}</p>}
            {r.versions.length > 0 && (
              <div className="text-[13px] text-muted-foreground pt-1 border-t border-border/60">
                Versions ({r.versions.length}):
                {r.versions.map((v) => (
                  <span key={v.version} className="ml-2">
                    v{v.version} ({v.uploadedAt})
                  </span>
                ))}
                {r.auditorNotifiedOfChange && (
                  <span className="ml-2 text-amber-600 font-semibold">
                    · Auditor notified of change
                  </span>
                )}
              </div>
            )}
            {!isAuditor && (
              <div className="flex flex-wrap gap-2 pt-1">
                {r.status === "Requested" && (
                  <SecondaryButton onClick={() => advance(r.id, "Assigned")}>
                    Assign
                  </SecondaryButton>
                )}
                {r.status === "Assigned" && (
                  <SecondaryButton onClick={() => advance(r.id, "Prepared")}>
                    Mark Prepared
                  </SecondaryButton>
                )}
                {r.status === "Prepared" && (
                  <SecondaryButton onClick={() => advance(r.id, "Reviewed")}>
                    Mark Reviewed
                  </SecondaryButton>
                )}
                {r.status === "Reviewed" && (
                  <SecondaryButton onClick={() => advance(r.id, "Submitted")}>
                    Submit to Auditor
                  </SecondaryButton>
                )}
                {(r.status === "Submitted" || r.status === "Queried") && (
                  <SecondaryButton onClick={() => acceptWithConfirmation(r.id)}>
                    Accept (with confirmation)
                  </SecondaryButton>
                )}
                <SecondaryButton onClick={() => uploadVersion(r.id)}>
                  Upload New Version
                </SecondaryButton>
              </div>
            )}
          </div>
        ))
      )}
    </SectionCard>
  );
}

export function AuditorAccessPanel() {
  const [accounts] = usePersistedState<AuditorAccount[]>(
    "auditorAccounts",
    INITIAL_AUDITOR_ACCOUNTS,
  );
  const [qa, setQa] = usePersistedState<AuditorQandA[]>("auditorQA", INITIAL_AUDITOR_QA);
  const [answer, setAnswer] = useState("");

  const answerQ = (id: string) => {
    if (!answer.trim()) return;
    setQa((prev) =>
      prev.map((q) =>
        q.id === id
          ? {
              ...q,
              answer,
              answeredBy: "Finance Admin",
              answeredAt: new Date().toISOString().substring(0, 10),
            }
          : q,
      ),
    );
    setAnswer("");
    toast.success("Answer recorded — visible to Board and coordinator.");
  };

  return (
    <>
      <SectionCard
        title="External Auditor Access"
        description="Read-only, time-limited accounts that see only a curated audit folder. Every view and download is logged."
        icon={Users}
        bodyClassName="space-y-3"
      >
        {accounts.map((a) => (
          <div key={a.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-foreground">{a.auditorName}</span>
                <span className="text-[14px] text-muted-foreground">· {a.organization}</span>
              </div>
              <StatusBadge status={a.status} />
            </div>
            <div className="text-[14px] text-muted-foreground">
              Email: {a.email} · Scope: <span className="text-foreground">{a.scopeFolder}</span> ·
              Valid: {a.validFrom} → {a.validUntil}
            </div>
            <div className="text-[13px] text-muted-foreground pt-1 border-t border-border/60">
              Access log:
              {a.accessLogs.map((l) => (
                <div key={l.id} className="ml-2">
                  {l.timestamp} — {l.action} · {l.recordRef}
                </div>
              ))}
            </div>
          </div>
        ))}
      </SectionCard>

      <SectionCard
        title="Auditor Questions & Answers"
        description="Board members and the coordinator can see all auditor questions and answers."
        icon={FileSearch}
        bodyClassName="space-y-3"
      >
        {qa.map((q) => (
          <div key={q.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
            <div className="text-[14px]">
              <span className="font-semibold text-foreground">Q:</span> {q.question}
              <span className="text-muted-foreground ml-2">
                ({q.askedBy}, {q.askedAt})
              </span>
            </div>
            {q.answer ? (
              <div className="text-[14px]">
                <span className="font-semibold text-foreground">A:</span> {q.answer}
                <span className="text-muted-foreground ml-2">
                  ({q.answeredBy}, {q.answeredAt})
                </span>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  className={inputCls}
                  placeholder="Type answer…"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                />
                <PrimaryButton onClick={() => answerQ(q.id)}>Answer</PrimaryButton>
              </div>
            )}
            {q.visibleToBoard && (
              <span className="text-[12px] text-emerald-600 font-semibold">Visible to Board ✓</span>
            )}
          </div>
        ))}
      </SectionCard>
    </>
  );
}

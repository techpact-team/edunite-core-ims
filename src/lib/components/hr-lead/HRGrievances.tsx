/**
 * HR Staff Grievances — confidential inbox. Staff submit grievances; HR
 * replies, requests clarification, resolves, or closes. Conversation stays
 * attached to the grievance record. Uses emis_grievances +
 * emis_grievance_messages tables with RLS (staff see only their own).
 */
import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { Send, CheckCircle2, AlertCircle, Paperclip } from "lucide-react";
import { SubTabs, PrimaryButton, SecondaryButton, StatusBadge, EmptyState } from "../ui-primitives";
import { hrGrievanceReplyFn, resolveGrievanceFn } from "@/lib/hr-dashboard.functions";
import type { HRWorkspaceData, HRGrievanceRow, HRGrievanceMessageRow } from "./hrShared";
import { fmtDate, fmtDateTime, inputCls, labelCls, HRHeader } from "./hrShared";
import type { HRViewId } from "../hr-apps";

const TABS = [
  { id: "open", label: "Open" },
  { id: "resolved", label: "Resolved" },
  { id: "all", label: "All" },
];

const STATUS_TONE: Record<string, string> = {
  submitted: "pending",
  under_review: "review",
  awaiting_employee: "warning",
  resolved: "positive",
  closed: "muted",
};

export function HRGrievances({
  data,
  onRefresh,
  refreshing,
}: {
  data: HRWorkspaceData;
  onNavigate: (v: HRViewId) => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [tab, setTab] = useState<string>("open");
  const [grievances, setGrievances] = useState<HRGrievanceRow[]>([]);
  const [loading, setL] = useState(true);
  const [error, setErr] = useState<string | null>(null);
  const [selected, setSelected] = useState<HRGrievanceRow | null>(null);

  const loadGrievances = useCallback(async () => {
    setL(true);
    setErr(null);
    try {
      const { data: rows, error: e } = await supabase
        .from("emis_grievances")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (e) throw e;
      setGrievances((rows ?? []) as HRGrievanceRow[]);
    } catch (err: any) {
      setErr(err?.message ?? "Could not load grievances.");
    } finally {
      setL(false);
    }
  }, []);

  useEffect(() => {
    void loadGrievances();
  }, [loadGrievances, onRefresh]);

  if (selected) {
    return (
      <GrievanceDetail
        grievance={selected}
        data={data}
        onBack={() => {
          setSelected(null);
          void loadGrievances();
          onRefresh();
        }}
      />
    );
  }

  const staffName = (id: string) => data.staff.find((s) => s.staff_id === id)?.full_name ?? id;

  const filtered =
    tab === "open"
      ? grievances.filter((g) => g.status !== "resolved" && g.status !== "closed")
      : tab === "resolved"
        ? grievances.filter((g) => g.status === "resolved" || g.status === "closed")
        : grievances;

  return (
    <div className="space-y-4">
      <HRHeader
        title="Staff Grievances"
        description="Confidential workplace concerns from staff. Reply, resolve, or close."
        onRefresh={() => {
          void loadGrievances();
          onRefresh();
        }}
        refreshing={loading}
      />
      {error && (
        <div className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-800 dark:text-rose-300">
          {error}
        </div>
      )}
      <SubTabs tabs={TABS} active={tab} onChange={setTab} />
      {filtered.length === 0 ? (
        <EmptyState message="No grievances" hint="Staff submissions will appear here." />
      ) : (
        <div className="border border-border rounded-xl bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="text-left font-semibold px-4 py-3">Reference</th>
                <th className="text-left font-semibold px-4 py-3">Subject</th>
                <th className="text-left font-semibold px-4 py-3">From</th>
                <th className="text-left font-semibold px-4 py-3">Submitted</th>
                <th className="text-left font-semibold px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((g) => (
                <tr
                  key={g.grievance_id}
                  onClick={() => setSelected(g)}
                  className="cursor-pointer hover:bg-muted/30"
                >
                  <td className="px-4 py-3 font-mono text-xs text-primary">{g.reference}</td>
                  <td className="px-4 py-3 font-medium text-foreground">{g.subject}</td>
                  <td className="px-4 py-3">{staffName(g.staff_id)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{fmtDate(g.created_at)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={g.status.replace(/_/g, " ")} />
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

function GrievanceDetail({
  grievance,
  data,
  onBack,
}: {
  grievance: HRGrievanceRow;
  data: HRWorkspaceData;
  onBack: () => void;
}) {
  const reply = useServerFn(hrGrievanceReplyFn);
  const resolve = useServerFn(resolveGrievanceFn);
  const [messages, setMessages] = useState<HRGrievanceMessageRow[]>([]);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setL] = useState(true);

  const loadMessages = useCallback(async () => {
    setL(true);
    const { data: rows } = await supabase
      .from("emis_grievance_messages")
      .select("*")
      .eq("grievance_id", grievance.grievance_id)
      .order("created_at", { ascending: true });
    setMessages((rows ?? []) as HRGrievanceMessageRow[]);
    setL(false);
  }, [grievance.grievance_id]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const staffName = (id: string) => data.staff.find((s) => s.staff_id === id)?.full_name ?? id;

  const sendReply = async () => {
    setErr(null);
    setMsg(null);
    if (!body.trim()) {
      setErr("Write a message first.");
      return;
    }
    setBusy(true);
    try {
      const res = await reply({
        data: { grievanceId: grievance.grievance_id, body, fromHr: true },
      });
      if (!res.ok) throw new Error(res.error);
      setBody("");
      setMsg("Reply sent. The staff member has been notified.");
      void loadMessages();
    } catch (e: any) {
      setErr(e?.message ?? "Could not send the reply.");
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (status: "resolved" | "closed" | "under_review") => {
    setErr(null);
    setMsg(null);
    setBusy(true);
    try {
      const res = await resolve({ data: { grievanceId: grievance.grievance_id, status } });
      if (!res.ok) throw new Error(res.error);
      setMsg(`Grievance marked ${status.replace(/_/g, " ")}.`);
    } catch (e: any) {
      setErr(e?.message ?? "Could not update the status.");
    } finally {
      setBusy(false);
    }
  };

  const isOpen = grievance.status !== "resolved" && grievance.status !== "closed";

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-sm text-muted-foreground hover:text-foreground">
        ← Back to grievances
      </button>
      <HRHeader
        title={grievance.subject}
        description={`Reference ${grievance.reference} · from ${staffName(grievance.staff_id)}`}
      />

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 bg-card border border-border rounded-xl p-4 space-y-3">
          <div>
            <p className={labelCls}>Category</p>
            <p className="text-sm text-foreground">{grievance.category}</p>
          </div>
          <div>
            <p className={labelCls}>Submitted</p>
            <p className="text-sm text-foreground">{fmtDate(grievance.created_at)}</p>
          </div>
          <div>
            <p className={labelCls}>Status</p>
            <StatusBadge status={grievance.status.replace(/_/g, " ")} />
          </div>
          <div>
            <p className={labelCls}>Description</p>
            <p className="text-sm text-foreground whitespace-pre-wrap">{grievance.description}</p>
          </div>
          <div>
            <p className={labelCls}>Attachments</p>
            {(grievance.attachments ?? []).length > 0 ? (
              <ul className="text-sm space-y-1">
                {(grievance.attachments ?? []).map((a: any, i: number) => (
                  <li key={i} className="flex items-center gap-1.5 text-foreground">
                    <Paperclip className="w-3.5 h-3.5 text-muted-foreground" />
                    {a.name ?? a.filename ?? "document"}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">None.</p>
            )}
          </div>
          {isOpen && (
            <div className="flex flex-col gap-2 pt-2 border-t border-border">
              <SecondaryButton onClick={() => changeStatus("under_review")} disabled={busy}>
                Request Clarification
              </SecondaryButton>
              <SecondaryButton onClick={() => changeStatus("resolved")} disabled={busy}>
                Mark Resolved
              </SecondaryButton>
              <SecondaryButton onClick={() => changeStatus("closed")} disabled={busy}>
                Close Grievance
              </SecondaryButton>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-4 flex flex-col">
          <h3 className="text-sm font-bold text-foreground mb-3">Conversation</h3>
          {err && (
            <p className="text-sm text-destructive flex items-start gap-1.5 mb-2">
              <AlertCircle className="w-4 h-4 mt-0.5" />
              {err}
            </p>
          )}
          {msg && (
            <p className="text-sm text-emerald-700 dark:text-emerald-400 flex items-start gap-1.5 mb-2">
              <CheckCircle2 className="w-4 h-4 mt-0.5" />
              {msg}
            </p>
          )}
          <div className="flex-1 overflow-y-auto space-y-2 max-h-[400px] pr-1">
            {loading ? (
              <p className="text-sm text-muted-foreground text-center py-4">Loading…</p>
            ) : messages.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No messages yet.</p>
            ) : (
              messages.map((m) => {
                const mine = m.from_hr;
                return (
                  <div
                    key={m.id}
                    className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${mine ? "bg-primary text-primary-foreground ml-auto" : "bg-muted text-foreground"}`}
                  >
                    <p className="whitespace-pre-wrap">{m.body}</p>
                    <p className="text-[10px] opacity-70 mt-1">{fmtDateTime(m.created_at)}</p>
                  </div>
                );
              })
            )}
          </div>
          {isOpen && (
            <div className="border-t border-border pt-3 mt-3 flex gap-2">
              <input
                className={inputCls + " flex-1"}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write a reply…"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !busy) void sendReply();
                }}
              />
              <PrimaryButton onClick={sendReply} disabled={busy}>
                <Send className="w-4 h-4" /> Send
              </PrimaryButton>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

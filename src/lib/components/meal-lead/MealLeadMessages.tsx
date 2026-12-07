/**
 * MealLeadMessages — Application 2.
 *
 * A dedicated messaging area for two-way communication between the MEAL Lead
 * and authorized Departmental Leads. The recipient dropdown retrieves active
 * Departmental Leads from the existing Staff Directory (no hard-coded names).
 *
 * Flow: MEAL selects a Lead → writes a request → sends → the Lead receives
 * the message in their existing Messages application → the Lead can reply →
 * the reply appears in the same conversation here.
 *
 * Messages persist in emis_messages (conversation_id, sender, recipient, body)
 * and trigger an in-app notification + an email dispatch through the
 * configured service. Read receipts are shown only when the transport records
 * them — never fabricated.
 */
import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { dispatchWorkflowNotificationFn } from "@/lib/staff-submission-notifications.functions";
import { MessageSquare, Send, Search, ArrowLeft, Paperclip, CheckCheck, Clock } from "lucide-react";
import type { MealWorkspaceData, MealStaffOption, MealMessageRow } from "./MealLeadShared";
import { convId, fmtDateTime, inputCls } from "./MealLeadShared";
import { SectionCard, PrimaryButton, SecondaryButton, EmptyState } from "../ui-primitives";
import { TaskDocumentUploader } from "../staff/TaskDocumentUploader";
import type { TaskAttachment } from "../staff/use-task-attachments";

function attachmentLine(atts: TaskAttachment[]): string {
  if (!atts.length) return "";
  return `\n\n— Attachments: ${atts.map((a) => a.name).join(", ")}`;
}

export function MealLeadMessages({
  data,
  onRefresh,
}: {
  data: MealWorkspaceData;
  onRefresh: () => void;
}) {
  const dispatch = useServerFn(dispatchWorkflowNotificationFn);
  const selfId = data.selfStaffId;
  const [selected, setSelected] = useState<MealStaffOption | null>(null);
  const [messages, setMessages] = useState<MealMessageRow[]>([]);
  const [draft, setDraft] = useState("");
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  const directory = data.directory;

  const filteredDirectory = directory.filter((d) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      d.full_name.toLowerCase().includes(q) ||
      (d.position ?? "").toLowerCase().includes(q) ||
      (d.department_name ?? "").toLowerCase().includes(q)
    );
  });

  const loadMessages = useCallback(async () => {
    if (!selfId || !selected) return;
    setLoadingMsgs(true);
    try {
      const cid = convId(selfId, selected.staff_id);
      const { data: rows } = await (supabase as any)
        .from("emis_messages")
        .select("*")
        .eq("conversation_id", cid)
        .order("created_at", { ascending: true })
        .limit(200);
      setMessages((rows ?? []) as MealMessageRow[]);
    } catch {
      setMessages([]);
    } finally {
      setLoadingMsgs(false);
    }
  }, [selfId, selected]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const send = async () => {
    if (!selfId || !selected || !draft.trim()) return;
    setBusy(true);
    setErr("");
    try {
      const cid = convId(selfId, selected.staff_id);
      const body = `${draft.trim()}${attachmentLine(attachments)}`;
      const { data: row, error } = await (supabase as any)
        .from("emis_messages")
        .insert({
          conversation_id: cid,
          sender_staff_id: selfId,
          recipient_staff_id: selected.staff_id,
          body,
        })
        .select("*")
        .maybeSingle();
      if (error) throw error;
      if (row) setMessages((prev) => [...prev, row as MealMessageRow]);

      // In-app notification + email dispatch for the recipient
      void (supabase as any)
        .from("emis_notifications")
        .insert({
          recipient_staff_id: selected.staff_id,
          notification_type: "new_message",
          message: `New message from MEAL regarding ${selected.full_name}`.slice(0, 500),
        })
        .then(() => {});
      void dispatch({
        data: {
          recipients: [selected.staff_id],
          type: "new_message",
          message: `MEAL sent you a message: "${draft.trim().slice(0, 160)}"`,
        },
      }).catch(() => {});

      setDraft("");
      setAttachments([]);
      onRefresh();
    } catch (e) {
      setErr((e as { message?: string })?.message ?? "Could not send the message.");
    } finally {
      setBusy(false);
    }
  };

  // Conversation status: sent → awaiting → responded
  const lastInbound = [...messages].reverse().find((m) => m.sender_staff_id === selected?.staff_id);
  const lastOutbound = [...messages].reverse().find((m) => m.sender_staff_id === selfId);
  const conversationStatus = !messages.length
    ? "—"
    : lastInbound
      ? "Responded"
      : lastOutbound
        ? "Awaiting Response"
        : "Sent";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-[22px] sm:text-[28px] font-bold text-foreground tracking-tight">
            Lead Messages
          </h1>
          <p className="text-[14px] text-muted-foreground mt-1">
            Request information and communicate with authorized Departmental Leads
          </p>
        </div>
      </div>

      {err && (
        <div className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200 px-4 py-2.5 text-sm">
          {err}
        </div>
      )}

      <div className="grid lg:grid-cols-[320px_1fr] gap-4">
        {/* Recipient list */}
        <SectionCard title="Select Departmental Lead" icon={MessageSquare}>
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search leads…"
                className="w-full pl-8 pr-3 py-2 text-sm rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
              />
            </div>
            {directory.length === 0 ? (
              <EmptyState
                message="No Departmental Leads available"
                hint="Active staff with lead positions appear here."
              />
            ) : (
              <div className="space-y-1.5 max-h-[50vh] overflow-y-auto pr-1">
                {filteredDirectory.map((d) => {
                  const isActive = selected?.staff_id === d.staff_id;
                  return (
                    <button
                      key={d.staff_id}
                      onClick={() => setSelected(d)}
                      className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                        isActive
                          ? "border-primary bg-primary/10"
                          : "border-border hover:bg-muted/50"
                      }`}
                    >
                      <p className="text-sm font-semibold text-foreground truncate">
                        {d.full_name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {d.position} · {d.department_name ?? d.department_code ?? "—"}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </SectionCard>

        {/* Conversation + composer */}
        <SectionCard
          title={selected ? `Conversation — ${selected.full_name}` : "Conversation"}
          description={selected ? `${selected.position} · ${selected.department_name ?? "—"}` : ""}
          icon={MessageSquare}
          actions={
            selected && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  conversationStatus === "Responded"
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : conversationStatus === "Awaiting Response"
                      ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {conversationStatus === "Responded" && <CheckCheck className="w-3 h-3" />}
                {conversationStatus === "Awaiting Response" && <Clock className="w-3 h-3" />}
                {conversationStatus}
              </span>
            )
          }
        >
          {!selected ? (
            <EmptyState
              message="Select a Departmental Lead"
              hint="Choose a Lead from the list to view and send messages."
            />
          ) : (
            <div className="space-y-4">
              <div className="space-y-2 max-h-[42vh] overflow-y-auto pr-1">
                {loadingMsgs ? (
                  <p className="text-sm text-muted-foreground text-center py-6">
                    Loading conversation…
                  </p>
                ) : messages.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">
                    No messages yet. Send the first request below.
                  </p>
                ) : (
                  messages.map((m) => {
                    const mine = m.sender_staff_id === selfId;
                    return (
                      <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[80%] rounded-lg px-3.5 py-2 text-sm ${
                            mine
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-foreground border border-border"
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{m.body}</p>
                          <p
                            className={`text-[10px] mt-1 ${
                              mine ? "text-primary-foreground/70" : "text-muted-foreground"
                            }`}
                          >
                            {fmtDateTime(m.created_at)}
                            {mine && m.read_at ? " · read" : ""}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="space-y-2 border-t border-border pt-3">
                <textarea
                  rows={3}
                  className={`${inputCls} resize-none`}
                  placeholder="Write the information you require — e.g. 'Please submit the VLC departmental work-performance report for this reporting period, including completed tasks, outstanding activities, and challenges.'"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <div className="rounded-lg border border-input bg-background p-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-1">
                    <Paperclip className="w-3.5 h-3.5" /> Optional attachment
                  </div>
                  <TaskDocumentUploader
                    attachments={attachments}
                    onAttachmentsChange={setAttachments}
                    folder="meal-lead-message"
                    compact
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <SecondaryButton
                    onClick={() => {
                      setSelected(null);
                      setMessages([]);
                      setDraft("");
                      setAttachments([]);
                    }}
                  >
                    <ArrowLeft className="w-4 h-4" /> Close
                  </SecondaryButton>
                  <PrimaryButton onClick={send} disabled={busy || !draft.trim()}>
                    <Send className="w-4 h-4" /> Send Message
                  </PrimaryButton>
                </div>
              </div>
            </div>
          )}
        </SectionCard>
      </div>

      <p className="text-xs text-muted-foreground px-1 flex items-center gap-1.5">
        <MessageSquare className="w-3.5 h-3.5" />
        When a Lead replies, the response and any attachments appear in this same conversation and
        become available for review under Data Collection.
      </p>
    </div>
  );
}

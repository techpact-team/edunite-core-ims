/**
 * Regional Field Trainer — Application 6: Messages.
 * Messaging channel with the National Coordinator using dedicated field
 * message tables (RLS-scoped to participants). The recipient is resolved
 * from the real EMIS Staff Directory. Until a coordinator is configured the
 * trainer may save a draft only — no false "sent/delivered" claim is made.
 */
import { useCallback, useEffect, useState } from "react";
import { MessageSquare, Send, Save, Info, Reply } from "lucide-react";
import {
  Field,
  inputCls,
  insertRecord,
  db,
  updateRecord,
  Modal,
  PageHeader,
  StatusBadge,
  TABLES,
  useRecords,
  formatDateTime,
  AttachmentsList,
  type FieldTrainerContextValue,
  type FieldMessage,
} from "./RftShared";
import { FileUploader } from "../FileUploader";
import { toast } from "sonner";
import type { FileAttachment } from "@/lib/ims-types";

const STATUS_MAP: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400",
};

export function RftMessages({ ctx }: { ctx: FieldTrainerContextValue }) {
  const { rows, loading, error, reload } = useRecords<FieldMessage>(TABLES.messages);
  const [composeOpen, setComposeOpen] = useState(false);
  const [replyTo, setReplyTo] = useState<FieldMessage | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const coordinatorAvailable = Boolean(ctx.coordinator);

  // Mark incoming sent messages as read when viewed.
  useEffect(() => {
    rows.forEach((m) => {
      if (m.status === "sent" && m.recipient_staff_id === ctx.staffId && !m.read_at) {
        updateRecord(TABLES.messages, m.message_id, { read_at: new Date().toISOString() }).catch(
          () => {},
        );
      }
    });
  }, [rows, ctx.staffId]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Messages"
        description="Communicate field concerns and guidance with the National Coordinator."
        icon={MessageSquare}
        actions={
          <button
            onClick={() => setComposeOpen(true)}
            disabled={!coordinatorAvailable}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            title={coordinatorAvailable ? "Send a message" : "No National Coordinator configured"}
          >
            <Send className="w-4 h-4" /> New Message
          </button>
        }
      />

      {!coordinatorAvailable && (
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 p-3 flex gap-2">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-[11px] text-amber-800 dark:text-amber-300">
            No National Coordinator is configured yet. You cannot send a message until an authorized
            coordinator is available. Drafts cannot be created without a recipient.
          </p>
        </div>
      )}

      {loading && <p className="text-sm text-muted-foreground">Loading messages…</p>}
      {error && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      )}
      {!loading && !error && rows.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center space-y-1">
          <MessageSquare className="w-8 h-8 mx-auto text-muted-foreground/60" />
          <p className="text-sm font-semibold text-foreground">No messages yet</p>
          <p className="text-xs text-muted-foreground">
            {coordinatorAvailable
              ? "Start a conversation with the National Coordinator."
              : "Messaging becomes available once a National Coordinator is configured."}
          </p>
        </div>
      )}

      {!loading && !error && rows.length > 0 && (
        <div className="space-y-2">
          {rows
            .filter((m) => !m.parent_message_id)
            .map((m) => {
              const outgoing =
                m.sender_staff_id === ctx.staffId || (m.status === "sent" && !m.recipient_staff_id);
              return (
                <div
                  key={m.message_id}
                  className={`rounded-xl border border-border bg-card p-3 ${outgoing ? "border-l-4 border-l-primary/50" : "border-l-4 border-l-sky-400/50"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      {outgoing
                        ? `To: ${ctx.coordinator?.name ?? "National Coordinator"}`
                        : `From: National Coordinator`}
                    </span>
                    <StatusBadge status={m.status} map={STATUS_MAP} />
                  </div>
                  {m.subject && (
                    <p className="text-sm font-semibold text-foreground mt-1">{m.subject}</p>
                  )}
                  <p className="text-sm text-foreground/80 mt-1 whitespace-pre-wrap">{m.body}</p>
                  {m.attachments?.length > 0 && (
                    <div className="mt-2">
                      <AttachmentsList attachments={m.attachments} />
                    </div>
                  )}
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-[10px] text-muted-foreground">
                      {formatDateTime(m.sent_at ?? m.created_at)}
                    </span>
                    {m.status === "sent" && (
                      <button
                        onClick={() => setReplyTo(m)}
                        className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                      >
                        <Reply className="w-3 h-3" /> View thread
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      <ComposeModal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        ctx={ctx}
        submitting={submitting}
        setSubmitting={setSubmitting}
        onSaved={() => {
          setComposeOpen(false);
          void reload();
        }}
      />
      <Modal open={Boolean(replyTo)} onClose={() => setReplyTo(null)} title="Message Thread" wide>
        {replyTo && <MessageThread m={replyTo} ctx={ctx} />}
      </Modal>
    </div>
  );
}

function ComposeModal({
  open,
  onClose,
  ctx,
  submitting,
  setSubmitting,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  ctx: FieldTrainerContextValue;
  submitting: boolean;
  setSubmitting: (b: boolean) => void;
  onSaved: () => void;
}) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);

  const reset = () => {
    setSubject("");
    setBody("");
    setAttachments([]);
  };

  const send = async () => {
    if (!ctx.coordinator) {
      toast.error("No National Coordinator is configured.");
      return;
    }
    if (!body.trim()) {
      toast.error("Message body is required.");
      return;
    }
    setSubmitting(true);
    try {
      await insertRecord(TABLES.messages, {
        sender_staff_id: ctx.staffId,
        recipient_staff_id: ctx.coordinator.staffId,
        subject: subject.trim(),
        body: body.trim(),
        attachments,
        status: "sent",
        sent_at: new Date().toISOString(),
      });
      toast.success("Message sent to the National Coordinator.");
      reset();
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send the message.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New Message">
      <div className="space-y-3">
        <Field label="Recipient">
          <input
            className={inputCls}
            value={ctx.coordinator?.name ?? "National Coordinator"}
            readOnly
          />
        </Field>
        <Field label="Subject">
          <input
            className={inputCls}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </Field>
        <Field label="Message" required>
          <textarea
            className={inputCls}
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </Field>
        <FileUploader
          category="field-message"
          attachments={attachments}
          onUploaded={(att) => setAttachments((prev) => [...prev, att])}
          onRemoved={(id) => setAttachments((prev) => prev.filter((a) => a.id !== id))}
          label="Optional Attachment"
        />
      </div>
      <div className="flex justify-end gap-2 pt-2 border-t border-border">
        <button
          onClick={send}
          disabled={submitting || !ctx.coordinator}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          <Send className="w-4 h-4" /> Send Message
        </button>
      </div>
    </Modal>
  );
}

function MessageThread({ m, ctx }: { m: FieldMessage; ctx: FieldTrainerContextValue }) {
  const rootId = m.parent_message_id ?? m.message_id;
  const [thread, setThread] = useState<FieldMessage[]>([]);
  const [loadingThread, setLoadingThread] = useState(true);
  const [threadError, setThreadError] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  const loadThread = useCallback(async () => {
    setLoadingThread(true);
    setThreadError(null);
    const { data, error } = await db
      .from(TABLES.messages)
      .select("*")
      .or(`message_id.eq.${rootId},parent_message_id.eq.${rootId}`)
      .order("created_at", { ascending: true });
    if (error) setThreadError(error.message);
    else setThread((data ?? []) as FieldMessage[]);
    setLoadingThread(false);
  }, [rootId]);

  useEffect(() => {
    void loadThread();
  }, [loadThread]);

  const sendReply = async () => {
    if (!ctx.coordinator) {
      toast.error("No National Coordinator is configured.");
      return;
    }
    if (!reply.trim()) {
      toast.error("Reply cannot be empty.");
      return;
    }
    setSending(true);
    try {
      await insertRecord(TABLES.messages, {
        sender_staff_id: ctx.staffId,
        recipient_staff_id: ctx.coordinator.staffId,
        parent_message_id: rootId,
        subject: m.subject ?? "",
        body: reply.trim(),
        attachments: [],
        status: "sent",
        sent_at: new Date().toISOString(),
      });
      setReply("");
      toast.success("Reply sent.");
      await loadThread();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send the reply.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-3 text-sm">
      <Row label="Subject" value={m.subject || "—"} />
      {loadingThread && <p className="text-xs text-muted-foreground">Loading conversation…</p>}
      {threadError && <p className="text-xs text-destructive">{threadError}</p>}
      {!loadingThread &&
        !threadError &&
        thread.map((t) => {
          const mine = t.sender_staff_id === ctx.staffId;
          return (
            <div
              key={t.message_id}
              className={`rounded-lg border border-border p-3 ${mine ? "bg-primary/5" : "bg-sky-50 dark:bg-sky-950/20"}`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {mine ? "You" : (ctx.coordinator?.name ?? "National Coordinator")}
                </span>
                <span>{formatDateTime(t.sent_at ?? t.created_at)}</span>
              </div>
              <p className="mt-1 text-foreground whitespace-pre-wrap">{t.body}</p>
              <div className="mt-1 flex flex-wrap gap-3 text-[10px] text-muted-foreground">
                <span>Status: {t.status}</span>
                <span>Read: {formatDateTime(t.read_at)}</span>
              </div>
              {t.attachments?.length > 0 && (
                <div className="mt-2">
                  <AttachmentsList attachments={t.attachments} />
                </div>
              )}
            </div>
          );
        })}
      {!loadingThread && !threadError && thread.length === 0 && (
        <p className="text-xs text-muted-foreground">No messages in this conversation.</p>
      )}
      <div className="space-y-2 border-t border-border pt-3">
        <Field label="Reply">
          <textarea
            className={inputCls}
            rows={3}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            disabled={!ctx.coordinator}
          />
        </Field>
        <div className="flex justify-end">
          <button
            onClick={sendReply}
            disabled={sending || !ctx.coordinator}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            <Send className="w-4 h-4" /> Send Reply
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-2 py-1 border-b border-border/60">
      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
        {label}
      </span>
      <span className="col-span-2 text-foreground">{value}</span>
    </div>
  );
}

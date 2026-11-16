import { useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Mail, Send, ScrollText, RotateCw, Trash2 } from "lucide-react";
import { useIMS } from "../../ims-context";
import { sendMailFn } from "../../send-mail.functions";
import {
  SectionCard,
  Field,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
  EmptyState,
  RefChip,
} from "../ui-primitives";
import { IconAction } from "./shared";
import type { EmailTemplate } from "../../ims-types";

export function EmailTemplatesPanel() {
  const { state, saveEmailTemplate, sendTestEmail } = useIMS();
  const sendMailRpc = useServerFn(sendMailFn);
  const [editing, setEditing] = useState<string | null>(null);
  const [testRecipient, setTestRecipient] = useState("");
  const [testTpl, setTestTpl] = useState<string>("");
  const [sending, setSending] = useState(false);

  return (
    <div className="space-y-5">
      <div className="p-4 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-[14px]">
        <div className="font-bold flex items-center gap-2 mb-1">
          <span>Hostinger Mail Configuration:</span>
        </div>
        <p>
          Outgoing emails (invitations, notifications, password resets) are sent through{" "}
          <strong>Hostinger SMTP</strong> (<code>smtp.hostinger.com</code>, SSL port 465 / TLS port
          587) using official account <code>info@edunite2serve.org</code>. The mailbox password is
          read securely from the <code>MAIL_API_KEY</code> secret.
        </p>
      </div>

      <SectionCard
        title="Email Templates"
        description="Branded notification templates. Enable/disable categories and send test emails."
        icon={Mail}
        bodyClassName="space-y-3"
      >
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full text-[15px]">
            <thead>
              <tr className="text-left text-[13px] text-muted-foreground uppercase tracking-wide border-b border-border">
                <th className="py-2.5 pr-4 font-semibold">Category</th>
                <th className="py-2.5 pr-4 font-semibold">Subject</th>
                <th className="py-2.5 pr-4 font-semibold">Enabled</th>
                <th className="py-2.5 pr-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.emailTemplates.map((t) => (
                <tr key={t.id} className="border-b border-border/60">
                  <td className="py-2.5 pr-4 font-medium text-foreground">{t.category}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground max-w-md truncate">
                    {t.subject}
                  </td>
                  <td className="py-2.5 pr-4">
                    <StatusBadge status={t.enabled ? "Active" : "Deactivated"} />
                  </td>
                  <td className="py-2.5 pr-4 text-right">
                    <SecondaryButton onClick={() => setEditing(editing === t.id ? null : t.id)}>
                      {editing === t.id ? "Close" : "Edit"}
                    </SecondaryButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {editing && (
          <EditTemplateForm
            templateId={editing}
            onSave={(t) => {
              saveEmailTemplate(t);
              setEditing(null);
            }}
            onCancel={() => setEditing(null)}
          />
        )}
      </SectionCard>

      <SectionCard
        title="Send Test Email"
        description="Queue a test message to verify delivery configuration."
        icon={Send}
        bodyClassName="flex flex-col sm:flex-row items-end gap-3"
      >
        <Field label="Recipient email" className="flex-1 w-full">
          <input
            className="ims-input"
            type="email"
            placeholder="recipient@example.org"
            value={testRecipient}
            onChange={(e) => setTestRecipient(e.target.value)}
          />
        </Field>
        <select
          className="ims-input sm:w-64"
          value={testTpl}
          onChange={(e) => setTestTpl(e.target.value)}
        >
          <option value="">Select template…</option>
          {state.emailTemplates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.category}
            </option>
          ))}
        </select>
        <PrimaryButton
          disabled={!testTpl || !testRecipient.trim() || sending}
          onClick={async () => {
            if (!testTpl || !testRecipient.trim()) return;
            const tpl = state.emailTemplates.find((t) => t.id === testTpl);
            if (!tpl) return;
            sendTestEmail(testTpl, testRecipient.trim());
            setSending(true);
            try {
              const res = await sendMailRpc({
                data: {
                  to: testRecipient.trim(),
                  subject: `[TEST] ${tpl.subject}`,
                  html: `<div style="font-family:'Mulish',Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:10px;">
                    <div style="text-align:center;padding-bottom:16px;border-bottom:2px solid #0f766e;">
                      <h2 style="color:#0f2b5c;margin:0;">Edunite2Serve IMS</h2>
                      <p style="color:#64748b;font-size:13px;margin:4px 0 0;">Test email — ${tpl.category}</p>
                    </div>
                    <div style="padding:20px 0;color:#1e293b;font-size:15px;line-height:1.6;">
                      <h3 style="color:#0f2b5c;">${tpl.subject}</h3>
                      <p>${tpl.body}</p>
                    </div>
                    <div style="border-top:1px solid #e2e8f0;padding-top:14px;text-align:center;font-size:12px;color:#94a3b8;">
                      Edunite2Serve — Enterprise for Wholeness
                    </div>
                  </div>`,
                  category: tpl.category,
                  relatedRef: "TEST",
                },
              });
              if (res.success) {
                toast.success(`Test email sent to ${testRecipient.trim()}.`);
              } else {
                toast.error(`Test email failed: ${res.error}`);
              }
            } catch (err) {
              console.error("[TestEmail SMTP error]", err);
              const errMsg = err instanceof Error ? err.message : String(err);
              toast.error(`Test email failed: ${errMsg}`);
            } finally {
              setSending(false);
            }
          }}
        >
          <Send className="w-4 h-4" /> {sending ? "Sending…" : "Send Test"}
        </PrimaryButton>
      </SectionCard>
    </div>
  );
}

function EditTemplateForm({
  templateId,
  onSave,
  onCancel,
}: {
  templateId: string;
  onSave: (t: EmailTemplate) => void;
  onCancel: () => void;
}) {
  const { state } = useIMS();
  const tpl = state.emailTemplates.find((t) => t.id === templateId)!;
  const [subject, setSubject] = useState(tpl.subject);
  const [body, setBody] = useState(tpl.body);
  const [enabled, setEnabled] = useState(tpl.enabled);

  return (
    <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-4">
      <h4 className="font-bold text-[16px] text-foreground">Edit template — {tpl.category}</h4>
      <Field label="Subject" required>
        <input className="ims-input" value={subject} onChange={(e) => setSubject(e.target.value)} />
      </Field>
      <Field
        label="Body"
        hint="Use {{name}}, {{ref}}, {{link}}, {{decision}}, {{title}}, {{body}} placeholders"
      >
        <textarea
          className="ims-input min-h-[140px]"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </Field>
      <label className="flex items-center gap-2.5">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          className="w-4 h-4"
        />
        <span className="text-[15px] text-foreground">Template enabled</span>
      </label>
      <div className="flex items-center gap-2">
        <PrimaryButton onClick={() => onSave({ ...tpl, subject, body, enabled })}>
          <CheckCircle2 className="w-4 h-4" /> Save Template
        </PrimaryButton>
        <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>
      </div>
    </div>
  );
}

export function EmailLogPanel() {
  const { state, retryEmail, clearEmailLogs } = useIMS();
  const hasFailedAuth = state.emailLogs.some(
    (e) =>
      e.status === "Failed" &&
      (e.failureReason?.includes("535") || e.failureReason?.includes("Authentication failed")),
  );

  return (
    <div className="space-y-4">
      {hasFailedAuth && (
        <div className="p-4 rounded-lg border border-destructive/40 bg-destructive/10 text-destructive text-[14px] space-y-2">
          <div className="font-bold flex items-center justify-between">
            <span>Action Required: Hostinger Mailbox Password Mismatch</span>
            <button
              type="button"
              onClick={clearEmailLogs}
              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" /> Dismiss / Clear Log
            </button>
          </div>
          <p className="text-[13px] leading-relaxed text-destructive/90">
            One or more emails failed. Outgoing email is configured for{" "}
            <strong>Hostinger SMTP</strong> (<code>smtp.hostinger.com</code>, SSL port 465 / TLS
            port 587) with username <code>info@edunite2serve.org</code>. Please verify that the
            password stored in the <code>MAIL_API_KEY</code> secret matches your active password for{" "}
            <code>info@edunite2serve.org</code> in Hostinger Webmail. Once verified, click{" "}
            <strong>Retry</strong> or send a test email.
          </p>
        </div>
      )}

      <SectionCard
        title="Email Delivery Log"
        description="Delivery status for system-generated notifications. 'Sent' is not the same as 'Delivered'."
        icon={ScrollText}
        actions={
          state.emailLogs.length > 0 ? (
            <button
              type="button"
              onClick={clearEmailLogs}
              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded border border-border text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Log
            </button>
          ) : undefined
        }
        bodyClassName="space-y-3"
      >
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full text-[15px]">
            <thead>
              <tr className="text-left text-[13px] text-muted-foreground uppercase tracking-wide border-b border-border">
                <th className="py-2.5 pr-4 font-semibold">Recipient</th>
                <th className="py-2.5 pr-4 font-semibold">Category</th>
                <th className="py-2.5 pr-4 font-semibold">Subject</th>
                <th className="py-2.5 pr-4 font-semibold">Sent</th>
                <th className="py-2.5 pr-4 font-semibold">Ref</th>
                <th className="py-2.5 pr-4 font-semibold">Status</th>
                <th className="py-2.5 pr-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.emailLogs.map((e) => (
                <tr key={e.id} className="border-b border-border/60">
                  <td className="py-2.5 pr-4 text-foreground">{e.recipient}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground">{e.category}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground max-w-xs truncate">
                    {e.subject}
                  </td>
                  <td className="py-2.5 pr-4 text-[13px] text-muted-foreground">{e.sentAt}</td>
                  <td className="py-2.5 pr-4">
                    <RefChip>{e.relatedRef}</RefChip>
                  </td>
                  <td className="py-2.5 pr-4">
                    <StatusBadge status={e.status} />
                    {e.failureReason && (
                      <div className="text-[12px] text-destructive mt-0.5">{e.failureReason}</div>
                    )}
                  </td>
                  <td className="py-2.5 pr-4 text-right">
                    {(e.status === "Failed" ||
                      e.status === "Bounced" ||
                      e.status === "Retrying") && (
                      <IconAction title="Retry" icon={RotateCw} onClick={() => retryEmail(e.id)} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {state.emailLogs.length === 0 && <EmptyState message="No email activity recorded yet." />}
      </SectionCard>
    </div>
  );
}

import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PrimaryButton, SecondaryButton } from "../ui-primitives";
import {
  type LeadInbox,
  type ReportingWorkspace,
  STATUS_COLORS,
  statusLabel,
} from "../../types/reporting-framework";

export function Badge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
        STATUS_COLORS[status] ?? "bg-muted text-muted-foreground"
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}

export function FieldRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="space-y-0.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="text-sm whitespace-pre-wrap">{value}</p>
    </div>
  );
}

export function errorMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e)
    return String((e as { message: string }).message);
  return "An error occurred.";
}

export async function loadInbox(category: "operational" | "executive"): Promise<LeadInbox> {
  const { data, error } = await (supabase.rpc as any)("emis_lead_inbox", {
    p_category: category,
  });
  if (error) throw error;
  return data as unknown as LeadInbox;
}

export async function loadWorkspace(): Promise<ReportingWorkspace> {
  const { data, error } = await (supabase.rpc as any)("emis_reporting_workspace");
  if (error) throw error;
  return data as unknown as ReportingWorkspace;
}

export async function saveAction(action: string, payload: Record<string, unknown>) {
  const { data, error } = await (supabase.rpc as any)("emis_reporting_save", {
    p_action: action,
    p_data: payload,
  });
  if (error) throw error;
  return data;
}

export function FeedbackModal({
  title,
  onConfirm,
  onCancel,
  requireFeedback,
}: {
  title: string;
  onConfirm: (feedback: string) => void;
  onCancel: () => void;
  requireFeedback: boolean;
}) {
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl p-5 space-y-4">
        <p className="text-sm font-semibold">{title}</p>
        <textarea
          rows={4}
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          placeholder={requireFeedback ? "Feedback is required..." : "Optional comments..."}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {err && <p className="text-xs text-destructive">{err}</p>}
        <div className="flex gap-2 justify-end">
          <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>
          <PrimaryButton
            onClick={() => {
              if (requireFeedback && !text.trim()) {
                setErr("Please provide feedback before continuing.");
                return;
              }
              onConfirm(text.trim());
            }}
          >
            Confirm
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

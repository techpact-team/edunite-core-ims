/**
 * Executive Assistant Dashboard — small shared presentational parts.
 */
import { Paperclip, Download, FileText } from "lucide-react";
import {
  STATUS_COLORS,
  statusLabel,
} from "../../types/reporting-framework";
import { type EaAttachment, openAttachment, parseAttachments } from "./EaShared";

export function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${
        STATUS_COLORS[status] ?? "bg-muted text-muted-foreground"
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}

export function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-1 sm:gap-3 py-1.5 border-b border-border/60 last:border-0">
      <span className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="text-sm text-foreground whitespace-pre-wrap break-words">
        {value || "—"}
      </span>
    </div>
  );
}

export function AttachmentList({ attachments }: { attachments: unknown }) {
  const list = parseAttachments(attachments);
  if (list.length === 0) {
    return <span className="text-sm text-muted-foreground">No attachments</span>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {list.map((a: EaAttachment) => (
        <button
          key={a.id}
          onClick={() => void openAttachment(a)}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-card text-sm text-foreground hover:bg-muted transition-colors"
          title={`Download ${a.name}`}
        >
          <FileText className="w-4 h-4 text-primary" />
          <span className="truncate max-w-[200px]">{a.name}</span>
          <Download className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      ))}
    </div>
  );
}

export function AttachmentsLabel() {
  return (
    <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
      <Paperclip className="w-3.5 h-3.5" /> Attachments
    </div>
  );
}

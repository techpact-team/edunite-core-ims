/**
 * TaskDocumentUploader — Cloud Storage-backed attachment area for tasks and
 * work plans. Accepts any file of any size (up to the bucket limit) and any
 * type except video. Files are stored in the private `emis-attachments`
 * bucket under the signed-in user's path; only metadata is persisted to the
 * record.
 */
import React, { useRef, useState } from "react";
import {
  Upload,
  X,
  FileText,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Download,
  Paperclip,
} from "lucide-react";
import {
  useTaskAttachments,
  humanFileSize,
  TaskAttachment,
  validateAttachment,
} from "./use-task-attachments";

interface TaskDocumentUploaderProps {
  attachments: TaskAttachment[];
  onAttachmentsChange: (next: TaskAttachment[]) => void;
  folder: string;
  label?: string;
  compact?: boolean;
}

export function TaskDocumentUploader({
  attachments: initialAttachments,
  onAttachmentsChange,
  folder,
  label = "Attach documents",
  compact = false,
}: TaskDocumentUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [pending, setPending] = useState<
    { name: string; size: number; status: "uploading" | "error"; error?: string }[]
  >([]);
  const [error, setError] = useState<string | null>(null);

  // The hook owns the live attachment list (it updates on upload/remove).
  // Destructure its `attachments` so the effect below syncs the HOOK's state
  // back to the parent — previously the effect watched the prop, so uploads
  // updated the hook internally but never reached the parent's submit payload.
  const { attachments, upload, remove, download, uploading } = useTaskAttachments({
    attachments: initialAttachments,
  });

  // Keep the parent state in sync whenever our hook state changes.
  React.useEffect(() => {
    onAttachmentsChange(attachments);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attachments]);

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    setError(null);
    for (const file of files) {
      const v = validateAttachment(file);
      if (!v.ok) {
        setError(v.error || "This file type is not allowed.");
        continue;
      }
      const pendingIdx = pending.length;
      setPending((p) => [...p, { name: file.name, size: file.size, status: "uploading" }]);
      const res = await upload(file, folder);
      if (!res.ok) {
        setPending((p) =>
          p.map((it, i) =>
            i === pendingIdx ? { ...it, status: "error", error: res.error || "Upload failed" } : it,
          ),
        );
        setError(res.error || "Upload failed.");
      } else {
        setPending((p) => p.filter((_, i) => i !== pendingIdx));
      }
    }
  };

  return (
    <div className="space-y-2">
      {!compact && (
        <label className="text-[11px] font-semibold text-foreground block flex items-center gap-1">
          <Paperclip className="h-3 w-3 text-muted-foreground" />
          {label}
        </label>
      )}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files?.length) void handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer border-2 border-dashed rounded-lg p-3 text-center transition-colors ${
          dragOver ? "border-primary bg-primary/10" : "border-border bg-muted/20 hover:bg-muted/40"
        } ${uploading ? "pointer-events-none opacity-70" : ""}`}
      >
        <Upload className="w-4 h-4 mx-auto text-muted-foreground mb-1" />
        <div className="text-[11px] text-muted-foreground">
          <span className="text-primary font-semibold">Click to browse</span> or drag &amp; drop
        </div>
        <div className="text-[10px] text-muted-foreground/70 mt-0.5">
          Any document type — PDF, DOC, XLS, images, archives… up to 100 MB. No video.
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {error && (
        <p className="text-[11px] text-destructive flex items-center gap-1">
          <AlertCircle className="h-3 w-3" /> {error}
        </p>
      )}

      {pending.length > 0 && (
        <div className="space-y-1.5">
          {pending.map((p, i) => (
            <div
              key={`${p.name}-${i}`}
              className="flex items-center gap-2 p-2 rounded border border-border bg-card text-[11px]"
            >
              {p.status === "uploading" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-destructive" />
              )}
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-foreground truncate">{p.name}</div>
                <div className="text-muted-foreground text-[10px]">
                  {humanFileSize(p.size)}
                  {p.status === "error" && p.error ? ` • ${p.error}` : " • uploading…"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPending((prev) => prev.filter((_, idx) => idx !== i))}
                className="text-muted-foreground hover:text-foreground"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {attachments.length > 0 && (
        <div className="space-y-1">
          {!compact && (
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">
              Attached ({attachments.length})
            </div>
          )}
          {attachments.map((att) => (
            <div
              key={att.id}
              className="flex items-center gap-2 p-2 rounded border border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20 text-[11px]"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-foreground truncate">{att.name}</div>
                <div className="text-muted-foreground text-[10px]">
                  {humanFileSize(att.size)} • {att.mimeType || "document"} •{" "}
                  {new Date(att.uploadedAt).toLocaleDateString("en-GB")}
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void download(att);
                }}
                className="text-muted-foreground hover:text-primary"
                title="Download"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  remove(att.id);
                }}
                className="text-muted-foreground hover:text-destructive"
                title="Remove attachment"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Inline attachment count badge for use on cards / list rows. */
export function AttachmentCountBadge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 font-medium">
      <CheckCircle2 className="h-2.5 w-2.5" />
      {count}
    </span>
  );
}

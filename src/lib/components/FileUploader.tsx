import React, { useRef, useState, useCallback } from "react";
import { Upload, X, FileText, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import {
  validateFile,
  readAsDataUrl,
  humanFileSize,
  makeAttachment,
} from "../file-utils";
import { FileAttachment } from "../ims-types";

interface PendingFile {
  name: string;
  size: number;
  status: "validating" | "ready" | "error";
  error?: string;
  attachment?: FileAttachment;
}

interface FileUploaderProps {
  category: string;
  onUploaded: (attachment: FileAttachment) => void;
  onRemoved?: (attachmentId: string) => void;
  attachments: FileAttachment[];
  label?: string;
  multiple?: boolean;
  compact?: boolean;
}

export function FileUploader({
  category,
  onUploaded,
  onRemoved,
  attachments,
  label = "Attach supporting documents",
  multiple = true,
  compact = false,
}: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [pending, setPending] = useState<PendingFile[]>([]);

  const handleFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (!multiple) {
        // keep only the first
        files.splice(1);
      }
      const staged: PendingFile[] = files.map((f) => ({
        name: f.name,
        size: f.size,
        status: "validating",
      }));
      setPending((prev) => [...prev, ...staged]);

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file) continue;
        const validation = validateFile(file);
        const idx = staged.length > 0 ? pending.length + i : i;
        if (!validation.ok) {
          const errMsg = validation.error ?? "Validation failed";
          setPending((prev) =>
            prev.map((p, pi) =>
              pi === idx ? { ...p, status: "error", error: errMsg } : p
            )
          );
          continue;
        }
        try {
          const dataUrl = await readAsDataUrl(file);
          const att = makeAttachment(file, dataUrl, category);
          onUploaded(att);
          setPending((prev) =>
            prev.map((p, pi) =>
              pi === idx ? { ...p, status: "ready", attachment: att } : p
            )
          );
        } catch (e: any) {
          const errMsg: string = e?.message ?? "Upload failed";
          setPending((prev) =>
            prev.map((p, pi) =>
              pi === idx ? { ...p, status: "error", error: errMsg } : p
            )
          );
        }
      }
    },
    [category, onUploaded, multiple, pending.length]
  );

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files);
  };

  const clearPending = () => setPending([]);
  const removeAtt = (id: string) => {
    onRemoved?.(id);
  };

  return (
    <div className="space-y-2">
      {!compact && (
        <label className="text-[11px] font-semibold text-foreground block">{label}</label>
      )}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer border-2 border-dashed rounded-lg p-3 text-center transition-colors ${
          dragOver
            ? "border-primary bg-primary/10"
            : "border-border bg-muted/20 hover:bg-muted/40"
        }`}
      >
        <Upload className="w-4 h-4 mx-auto text-muted-foreground mb-1" />
        <div className="text-[11px] text-muted-foreground">
          <span className="text-primary font-semibold">Click to browse</span> or drag &amp; drop
        </div>
        <div className="text-[10px] text-muted-foreground/70 mt-0.5">
          PDF, DOC, XLS, IMG up to 8 MB • restricted access enforced
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple={multiple}
          accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.zip"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {pending.length > 0 && (
        <div className="space-y-1.5">
          {pending.map((p, i) => (
            <div
              key={`${p.name}-${i}`}
              className="flex items-center gap-2 p-2 rounded border border-border bg-card text-[11px]"
            >
              {p.status === "validating" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
              ) : p.status === "error" ? (
                <AlertCircle className="w-3.5 h-3.5 text-destructive" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              )}
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-foreground truncate">{p.name}</div>
                <div className="text-muted-foreground text-[10px]">
                  {humanFileSize(p.size)}
                  {p.status === "error" && p.error ? ` • ${p.error}` : ""}
                </div>
              </div>
              <button
                type="button"
                onClick={clearPending}
                className="text-muted-foreground hover:text-foreground"
                title="Remove"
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
                  {humanFileSize(att.size)} • {att.category} • uploaded {att.uploadedAt}
                </div>
              </div>
              {onRemoved && (
                <button
                  type="button"
                  onClick={() => removeAtt(att.id)}
                  className="text-muted-foreground hover:text-destructive"
                  title="Remove attachment"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
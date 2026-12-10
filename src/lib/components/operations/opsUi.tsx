/**
 * Operations Management — shared presentation pieces (modal, notices, tables, documents).
 */
import { useCallback, useState, type ReactNode } from "react";
import { X, Paperclip, Loader2, FileText, Download, Trash2 } from "lucide-react";
import { EmptyState } from "../ui-primitives";
import type { OpsDoc } from "./opsTypes";
import { errText, openOpsDocument, uploadOpsDocument } from "./opsData";

export const inputCls =
  "w-full text-sm px-3 py-2 rounded-md border border-input bg-background text-foreground placeholder:text-muted-foreground focus:ring-1 focus:ring-ring focus:outline-none disabled:opacity-50";
export const labelCls = "text-xs font-semibold text-muted-foreground";
export const cardCls = "rounded-xl border border-border bg-card text-card-foreground";
export const btnPrimary =
  "inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors";
export const btnGhost =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors";
export const btnDanger =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive hover:bg-destructive/20 disabled:opacity-50 transition-colors";

export function Modal({
  title,
  description,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 overflow-y-auto">
      <button
        type="button"
        aria-label="Close dialog"
        className="fixed inset-0 bg-foreground/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative mt-10 w-full ${wide ? "max-w-3xl" : "max-w-xl"} rounded-xl border border-border bg-background shadow-xl`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-foreground">{title}</h3>
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function FormGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{children}</div>;
}

export function Labeled({
  label,
  required,
  span = false,
  children,
}: {
  label: string;
  required?: boolean;
  span?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={`flex flex-col gap-1 ${span ? "sm:col-span-2" : ""}`}>
      <span className={labelCls}>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </span>
      {children}
    </label>
  );
}

export type NoticeTone = "success" | "error" | "info";

export function Notice({ tone, text }: { tone: NoticeTone; text: string }) {
  const cls =
    tone === "error"
      ? "border-destructive/40 bg-destructive/10 text-destructive"
      : tone === "success"
        ? "border-primary/30 bg-primary/10 text-foreground"
        : "border-border bg-muted/40 text-foreground";
  return <div className={`rounded-lg border px-3 py-2 text-sm ${cls}`}>{text}</div>;
}

/** Runs a write with busy state and inline feedback. */
export function useOpsAction(reload: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<{ tone: NoticeTone; text: string } | null>(null);

  const run = useCallback(
    async (action: () => Promise<void>, ok: string) => {
      setBusy(true);
      setFlash(null);
      try {
        await action();
        setFlash({ tone: "success", text: ok });
        await reload();
      } catch (e) {
        setFlash({ tone: "error", text: errText(e) });
      } finally {
        setBusy(false);
      }
    },
    [reload],
  );

  return { busy, flash, setFlash, run };
}

export function OpsTable({
  headers,
  rows,
  empty,
}: {
  headers: string[];
  rows: ReactNode[][];
  empty: string;
}) {
  if (rows.length === 0) return <EmptyState message={empty} />;
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50">
          <tr>
            {headers.map((h) => (
              <th
                key={h}
                className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground whitespace-nowrap"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i} className="border-t border-border align-top hover:bg-muted/30">
              {cells.map((c, j) => (
                <td key={j} className="px-3 py-2 text-foreground">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Metric({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className={`${cardCls} p-4`}>
      <div className="text-xs font-semibold text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-bold text-foreground">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="flex items-center gap-2 min-w-[120px]">
      <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden">
        <div className="h-full rounded-full bg-primary" style={{ width: `${v}%` }} />
      </div>
      <span className="text-xs font-semibold text-foreground tabular-nums">{v}%</span>
    </div>
  );
}

/** Attached documents with open and remove actions. */
export function DocList({
  docs,
  onRemove,
}: {
  docs: OpsDoc[];
  onRemove?: (index: number) => void;
}) {
  if (docs.length === 0)
    return <p className="text-xs text-muted-foreground">No documents attached.</p>;
  return (
    <ul className="space-y-1.5">
      {docs.map((d, i) => (
        <li
          key={`${d.storagePath}-${i}`}
          className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-2.5 py-1.5 text-xs"
        >
          <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate text-foreground">{d.name}</span>
          <button
            type="button"
            className="inline-flex items-center gap-1 text-primary hover:underline"
            onClick={() => openOpsDocument(d).catch((e) => alert(errText(e)))}
          >
            <Download className="h-3 w-3" /> Open
          </button>
          {onRemove && (
            <button
              type="button"
              className="text-muted-foreground hover:text-destructive"
              aria-label={`Remove ${d.name}`}
              onClick={() => onRemove(i)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Uploads supporting documents and hands the updated list back to the caller. */
export function DocUploader({
  folder,
  docs,
  onChange,
  label = "Supporting documents",
}: {
  folder: string;
  docs: OpsDoc[];
  onChange: (next: OpsDoc[]) => void;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handle = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    setBusy(true);
    setErr(null);
    const added: OpsDoc[] = [];
    let failure: string | null = null;
    for (const f of Array.from(list)) {
      try {
        added.push(await uploadOpsDocument(f, folder));
      } catch (e) {
        failure = `${f.name}: ${errText(e)}`;
      }
    }
    if (added.length > 0) onChange([...docs, ...added]);
    setErr(failure);
    setBusy(false);
  };

  return (
    <div className="space-y-2">
      <span className={labelCls}>{label}</span>
      <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border bg-muted/20 p-3 text-sm text-muted-foreground hover:bg-muted/40">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
        <span>{busy ? "Uploading…" : "Attach files (PDF, Word, Excel, images)"}</span>
        <input
          type="file"
          multiple
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            void handle(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {err && <Notice tone="error" text={err} />}
      <DocList docs={docs} onRemove={(i) => onChange(docs.filter((_, idx) => idx !== i))} />
    </div>
  );
}

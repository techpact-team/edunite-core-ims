/**
 * Shared UI pieces for the VLC programme workspace.
 */
import { useCallback, useState, type ReactNode } from "react";
import { ExternalLink, Loader2, Paperclip } from "lucide-react";
import { EmptyState } from "../../ui-primitives";
import { inputCls, labelCls } from "../vlcShared";
import { errText, openVlcEvidence, uploadVlcEvidence, type EvidenceFile } from "./vlcProgrammeData";

export { inputCls, labelCls };

export type Flash = { tone: "error" | "success" | "info"; text: string } | null;

/** Runs a mutation, shows the outcome, and reloads the workspace on success. */
export function useAction(reload: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<Flash>(null);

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

export function Notice({
  tone,
  children,
}: {
  tone: "error" | "success" | "info";
  children: ReactNode;
}) {
  const cls =
    tone === "error"
      ? "border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200"
      : tone === "success"
        ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200"
        : "border-border bg-muted/40 text-muted-foreground";
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-lg border px-3 py-2 text-sm ${cls}`}
    >
      {children}
    </div>
  );
}

export function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block space-y-1 ${className}`}>
      <span className={labelCls}>{label}</span>
      {children}
    </label>
  );
}

export function Detail({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <div className={labelCls}>{label}</div>
      <p className="text-sm text-foreground whitespace-pre-line break-words">
        {value && value.trim() ? value : "—"}
      </p>
    </div>
  );
}

export function HistoryList({
  title,
  items,
}: {
  title: string;
  items: { ref: string; text: string; meta: string }[];
}) {
  return (
    <div className="rounded-lg border border-border p-3">
      <div className={`${labelCls} mb-2`}>
        {title} ({items.length})
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">None linked yet.</p>
      ) : (
        <ul className="space-y-1.5">
          {items.map((i) => (
            <li key={i.ref} className="text-xs text-foreground">
              <span className="font-mono">{i.ref}</span> · {i.text}{" "}
              <span className="text-muted-foreground">({i.meta})</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function DataTable({
  headers,
  rows,
  empty,
}: {
  headers: string[];
  rows: ReactNode[][];
  empty: string;
}) {
  if (rows.length === 0) {
    return <EmptyState message={empty} />;
  }
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted text-muted-foreground uppercase text-[11px]">
          <tr>
            {headers.map((h, idx) => (
              <th key={`${h}-${idx}`} className="p-2.5 font-semibold whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r, i) => (
            <tr key={i} className="hover:bg-muted/40">
              {r.map((c, j) => (
                <td key={j} className="p-2.5 align-top">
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

export function ProgressBar({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
        <div className="h-full bg-primary" style={{ width: `${v}%` }} />
      </div>
      <span className="text-xs font-semibold tabular-nums w-10 text-right">{v}%</span>
    </div>
  );
}

export function EvidenceList({
  files,
  empty = "No evidence attached yet.",
}: {
  files: EvidenceFile[];
  empty?: string;
}) {
  const [err, setErr] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);

  const open = async (f: EvidenceFile) => {
    setErr(null);
    setOpening(f.storagePath);
    try {
      await openVlcEvidence(f);
    } catch (e) {
      setErr(errText(e));
    } finally {
      setOpening(null);
    }
  };

  if (files.length === 0) {
    return <p className="text-xs text-muted-foreground">{empty}</p>;
  }
  return (
    <div className="space-y-1.5">
      <ul className="space-y-1.5">
        {files.map((f) => (
          <li
            key={f.storagePath}
            className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm"
          >
            <span className="truncate">{f.name}</span>
            <button
              type="button"
              onClick={() => void open(f)}
              disabled={opening === f.storagePath}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline disabled:opacity-50"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Open
            </button>
          </li>
        ))}
      </ul>
      {err && <Notice tone="error">{err}</Notice>}
    </div>
  );
}

export function EvidenceUploader({
  folder,
  files,
  onChange,
  label = "Evidence",
}: {
  folder: string;
  files: EvidenceFile[];
  onChange: (next: EvidenceFile[]) => Promise<void> | void;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handle = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    setBusy(true);
    setErr(null);
    const added: EvidenceFile[] = [];
    let failure: string | null = null;
    for (const f of Array.from(list)) {
      try {
        added.push(await uploadVlcEvidence(f, folder));
      } catch (e) {
        failure = `${f.name}: ${errText(e)}`;
      }
    }
    try {
      if (added.length > 0) await onChange([...files, ...added]);
    } catch (e) {
      failure = errText(e);
    }
    setErr(failure);
    setBusy(false);
  };

  return (
    <div className="space-y-2">
      <span className={labelCls}>{label}</span>
      <label className="flex items-center gap-2 cursor-pointer rounded-lg border border-dashed border-border bg-muted/20 hover:bg-muted/40 p-3 text-sm text-muted-foreground">
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
        <span>{busy ? "Uploading…" : "Attach files (PDF, Office documents, images, ZIP)"}</span>
        <input
          type="file"
          multiple
          className="hidden"
          disabled={busy}
          onChange={(e) => {
            void handle(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {err && <Notice tone="error">{err}</Notice>}
      <EvidenceList files={files} />
    </div>
  );
}

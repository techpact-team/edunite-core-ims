// Shared UI helpers for the Unified Workflow module (badges, modal, formatters).
import React from "react";
import { XCircle } from "lucide-react";

export const inputCls =
  "w-full px-3 py-2 text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30";

export function formatDate(d: string | null): string {
  return d ? new Date(d).toLocaleDateString() : "—";
}

export function formatDateTime(d: string | null): string {
  return d ? new Date(d).toLocaleString() : "—";
}

export function deptName(code: string | null, list: { code: string; name: string }[]): string {
  if (!code) return "—";
  return list.find((d) => d.code === code)?.name ?? code;
}

export function PriorityBadge({ priority }: { priority: string }) {
  const cls =
    priority === "Urgent"
      ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
      : priority === "High"
        ? "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300"
        : priority === "Low"
          ? "bg-muted text-muted-foreground"
          : "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300";
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${cls}`}>
      {priority}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  wide,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 overflow-y-auto">
      <div
        className={`w-full ${wide ? "max-w-3xl" : "max-w-md"} bg-card border border-border rounded-2xl shadow-2xl my-8`}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
          <h3 className="text-sm font-bold text-foreground">{title}</h3>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
            aria-label="Close"
          >
            <XCircle className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

import { ArrowLeft } from "lucide-react";

export interface BackButtonProps {
  onClick: () => void;
  label?: string;
  className?: string;
}

/**
 * Shared back-arrow control used to return from a card or feature view
 * to the dashboard (or previous view) it was opened from.
 */
export function BackButton({ onClick, label = "Back", className = "" }: BackButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`inline-flex items-center gap-1.5 self-start px-3 py-1.5 rounded-lg border border-border bg-card text-sm font-semibold text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${className}`}
    >
      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

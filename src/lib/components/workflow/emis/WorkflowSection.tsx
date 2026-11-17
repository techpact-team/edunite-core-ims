import type { ReactNode } from "react";

interface WorkflowSectionProps {
  tag: string;
  tagClass: string;
  title: string;
  description: string;
  count: number;
  countLabel: string;
  columns: string[];
  children: ReactNode;
}

export function WorkflowSection({
  tag,
  tagClass,
  title,
  description,
  count,
  countLabel,
  columns,
  children,
}: WorkflowSectionProps) {
  return (
    <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${tagClass}`}>
              {tag}
            </span>
            <h3 className="font-extrabold text-lg text-foreground">{title}</h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        </div>
        <span className="text-xs font-bold text-muted-foreground">
          {count} {countLabel}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="border-b bg-muted/30 text-xs uppercase font-extrabold text-muted-foreground">
              {columns.map((col, i) => (
                <th
                  key={col}
                  className={`py-2.5 px-3 ${i === columns.length - 1 ? "text-right" : ""}`}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">{children}</tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Shared helpers for the MEAL Programme Management capability components.
 */
import React from "react";
import { EmptyState } from "../ui-primitives";
import {
  type MealResultsItem,
  type MealEvaluationType,
  type MealFeedbackStatus,
  type MealLessonStatus,
  type MealReportStatus,
} from "./MealProgrammeData";

export const inputCls =
  "w-full text-sm p-2.5 rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary focus:border-transparent focus:outline-none";

export const LEVEL_LABELS: Record<MealResultsItem["level"], string> = {
  goal: "Organisational Goal",
  objective: "Programme Objective",
  outcome: "Project Outcome",
  output: "Expected Output",
  activity: "Activity",
};

export const EVAL_TYPES: { value: MealEvaluationType; label: string }[] = [
  { value: "baseline", label: "Baseline" },
  { value: "midline", label: "Midline" },
  { value: "endline", label: "Endline" },
];

export const FEEDBACK_STATUSES: MealFeedbackStatus[] = [
  "open",
  "in_progress",
  "resolved",
  "closed",
  "escalated",
];

export const LESSON_STATUSES: MealLessonStatus[] = ["draft", "approved", "implemented", "closed"];
export const REPORT_STATUSES: MealReportStatus[] = ["draft", "submitted", "approved", "published"];

export function nextRef(prefix: string): string {
  return `${prefix}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
}

/** Post-mutation callback: toast the error or success then reload. */
export type AfterFn = (res: { error: string | null }, ok: string) => void | Promise<void>;

export function DataTable({
  headers,
  rows,
  empty,
}: {
  headers: string[];
  rows: React.ReactNode[][];
  empty: string;
}) {
  if (rows.length === 0) {
    return <EmptyState message={empty} hint="Create one using the form above." />;
  }
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted text-muted-foreground uppercase text-[11px]">
          <tr>
            {headers.map((h) => (
              <th key={h} className="p-2.5 font-semibold whitespace-nowrap">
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

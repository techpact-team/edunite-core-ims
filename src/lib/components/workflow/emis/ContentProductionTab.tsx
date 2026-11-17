import { CheckCircle2, Clock } from "lucide-react";
import type { W03ContentRecord } from "../../../data/emis-workflows";
import type { EMISStaffRosterEntry } from "../../../data/emis-roster";
import { WorkflowSection } from "./WorkflowSection";

export function ContentProductionTab({
  content,
  activeStaff,
  onApprove,
}: {
  content: W03ContentRecord[];
  activeStaff: EMISStaffRosterEntry;
  onApprove: (id: string, staff: EMISStaffRosterEntry) => void;
}) {
  return (
    <WorkflowSection
      tag="W03"
      tagClass="bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300"
      title="Content Production Pipeline"
      description="Emmanuel (D18) brief → Anton (D32) design task & Aubrey (D29) translation task → John (D30) & Lusungu (D31) campaign work → approved release"
      count={content.length}
      countLabel="Content Records"
      columns={[
        "Reference",
        "Title",
        "Type",
        "Languages",
        "Publication Status",
        "Assignee",
        "Action",
      ]}
    >
      {content.map((c) => (
        <tr key={c.id} className="hover:bg-muted/20 transition-colors">
          <td className="py-3 px-3 font-mono font-bold text-xs text-primary">{c.reference}</td>
          <td className="py-3 px-3">
            <div className="font-bold text-foreground">{c.title}</div>
            {c.episodeNumber && (
              <div className="text-xs text-muted-foreground">Episode {c.episodeNumber}</div>
            )}
          </td>
          <td className="py-3 px-3 text-xs font-semibold">{c.contentType}</td>
          <td className="py-3 px-3 text-xs">{c.targetLanguages?.join(", ") || "—"}</td>
          <td className="py-3 px-3">
            <span className="px-2 py-0.5 rounded text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300">
              {c.publicationStatus}
            </span>
          </td>
          <td className="py-3 px-3 text-xs">{c.currentAssigneeName || "Unassigned"}</td>
          <td className="py-3 px-3 text-right">
            {c.publicationStatus !== "Approved For Release" &&
              c.publicationStatus !== "Published with Evidence" && (
                <button
                  onClick={() => onApprove(c.id, activeStaff)}
                  className="px-2.5 py-1 text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 rounded transition-colors"
                >
                  Approve Release
                </button>
              )}
          </td>
        </tr>
      ))}
    </WorkflowSection>
  );
}

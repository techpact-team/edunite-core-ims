import { type W03ContentRecord } from "../../../data/emis-workflows";
import { type EMISStaffRosterEntry } from "../../../data/emis-roster";

interface Props {
  content: W03ContentRecord[];
  activeStaff: EMISStaffRosterEntry;
  onApprove: (id: string) => void;
}

export function EmisW03ContentTab({ content, onApprove }: Props) {
  return (
    <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/40 dark:text-fuchsia-300">
              W03
            </span>
            <h3 className="font-extrabold text-lg text-foreground">
              Content Production & Linked Creative Work
            </h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Emmanuel (D18) briefs → Anton (D32) design + Aubrey (D29) translation → John (D30) &amp;
            Lusungu (D31) campaign release
          </p>
        </div>
        <span className="text-xs font-bold text-muted-foreground">{content.length} Items</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="border-b bg-muted/30 text-xs uppercase font-extrabold text-muted-foreground">
              <th className="py-2.5 px-3">Reference</th>
              <th className="py-2.5 px-3">Title</th>
              <th className="py-2.5 px-3">Type</th>
              <th className="py-2.5 px-3">Linked Tasks</th>
              <th className="py-2.5 px-3">Languages</th>
              <th className="py-2.5 px-3">Publication Status</th>
              <th className="py-2.5 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {content.map((c) => (
              <tr key={c.id} className="hover:bg-muted/20 transition-colors">
                <td className="py-3 px-3 font-mono font-bold text-xs text-primary">
                  {c.reference}
                </td>
                <td className="py-3 px-3">
                  <div className="font-bold text-foreground">{c.title}</div>
                  {c.episodeNumber && (
                    <div className="text-xs text-muted-foreground">Episode {c.episodeNumber}</div>
                  )}
                </td>
                <td className="py-3 px-3 text-xs font-semibold">{c.contentType}</td>
                <td className="py-3 px-3 text-xs">
                  {c.linkedDesignTicketId && <div>Design: {c.linkedDesignTicketId}</div>}
                  {c.linkedTranslationTicketId && (
                    <div>Translation: {c.linkedTranslationTicketId}</div>
                  )}
                </td>
                <td className="py-3 px-3 text-xs text-muted-foreground">
                  {c.targetLanguages?.join(", ") || "—"}
                </td>
                <td className="py-3 px-3">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-bold ${
                      c.publicationStatus === "Approved For Release"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
                        : c.publicationStatus === "Published with Evidence"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                    }`}
                  >
                    {c.publicationStatus}
                  </span>
                </td>
                <td className="py-3 px-3 text-right">
                  {c.publicationStatus !== "Approved For Release" &&
                    c.publicationStatus !== "Published with Evidence" && (
                      <button
                        onClick={() => onApprove(c.id)}
                        className="px-2.5 py-1 text-xs font-bold bg-fuchsia-600 text-white hover:bg-fuchsia-700 rounded transition-colors"
                      >
                        Approve for Release
                      </button>
                    )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

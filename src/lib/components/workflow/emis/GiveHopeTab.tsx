import { useState } from "react";
import { CheckCircle2, Clock } from "lucide-react";
import type { W07GiveHopeRecord } from "../../../data/emis-workflows";
import type { EMISStaffRosterEntry } from "../../../data/emis-roster";
import { WorkflowSection } from "./WorkflowSection";

export function GiveHopeTab({
  giveHope,
  activeStaff,
  onRecordResults,
}: {
  giveHope: W07GiveHopeRecord[];
  activeStaff: EMISStaffRosterEntry;
  onRecordResults: (id: string, reached: number, staff: EMISStaffRosterEntry) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [reached, setReached] = useState<string>("");

  return (
    <WorkflowSection
      tag="W07"
      tagClass="bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300"
      title="Give-Hope Programme Work"
      description="Moses Chikopa (D33) records approved programme work & follow-ups → relevant requests reach Operations/Finance → agreed results reach MEAL"
      count={giveHope.length}
      countLabel="Give-Hope Activities"
      columns={[
        "Reference",
        "Community & Activity",
        "Scheduled",
        "Beneficiaries",
        "Resource Needs",
        "MEAL Status",
        "Action",
      ]}
    >
      {giveHope.map((g) => (
        <tr key={g.id} className="hover:bg-muted/20 transition-colors">
          <td className="py-3 px-3 font-mono font-bold text-xs text-primary">{g.reference}</td>
          <td className="py-3 px-3">
            <div className="font-bold text-foreground">{g.activityTitle}</div>
            <div className="text-xs text-muted-foreground">{g.communityLocation}</div>
          </td>
          <td className="py-3 px-3 text-xs">{g.scheduledDate}</td>
          <td className="py-3 px-3 text-xs">
            <div>Target: {g.beneficiariesTargeted}</div>
            <div className="text-muted-foreground">Reached: {g.beneficiariesReached ?? "—"}</div>
          </td>
          <td className="py-3 px-3 text-xs">{g.resourceNeedsSummary || "—"}</td>
          <td className="py-3 px-3">
            {g.mealVerified ? (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
                <Clock className="w-3.5 h-3.5" /> Pending
              </span>
            )}
          </td>
          <td className="py-3 px-3 text-right">
            {!g.mealVerified && (
              <div className="flex items-center justify-end gap-1">
                {editingId === g.id ? (
                  <>
                    <input
                      type="number"
                      value={reached}
                      onChange={(e) => setReached(e.target.value)}
                      placeholder="Reached"
                      className="w-20 px-2 py-1 text-xs border rounded bg-background"
                    />
                    <button
                      onClick={() => {
                        const n = parseInt(reached, 10);
                        if (!isNaN(n)) {
                          onRecordResults(g.id, n, activeStaff);
                          setEditingId(null);
                          setReached("");
                        }
                      }}
                      className="px-2 py-1 text-xs font-bold bg-teal-600 text-white hover:bg-teal-700 rounded"
                    >
                      Save
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setEditingId(g.id)}
                    className="px-2.5 py-1 text-xs font-bold bg-teal-600 text-white hover:bg-teal-700 rounded transition-colors"
                  >
                    Record Results
                  </button>
                )}
              </div>
            )}
          </td>
        </tr>
      ))}
    </WorkflowSection>
  );
}

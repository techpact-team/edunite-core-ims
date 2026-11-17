import { type W07GiveHopeRecord } from "../../../data/emis-workflows";
import { type EMISStaffRosterEntry } from "../../../data/emis-roster";

interface Props {
  giveHope: W07GiveHopeRecord[];
  activeStaff: EMISStaffRosterEntry;
  onRecordResults: (id: string, reached: number) => void;
}

export function EmisW07GiveHopeTab({ giveHope, onRecordResults }: Props) {
  return (
    <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
              W07
            </span>
            <h3 className="font-extrabold text-lg text-foreground">Give-Hope Programme Work</h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Moses Chikopa (D33) records activities → Operations/Finance → verified results to MEAL
          </p>
        </div>
        <span className="text-xs font-bold text-muted-foreground">
          {giveHope.length} Activities
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {giveHope.map((g) => (
          <div key={g.id} className="border rounded-lg p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono font-bold text-xs text-primary">{g.reference}</div>
                <div className="font-bold text-foreground mt-0.5">{g.activityTitle}</div>
                <div className="text-xs text-muted-foreground">{g.communityLocation}</div>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-xs font-bold ${
                  g.mealVerified
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                }`}
              >
                {g.status}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-muted/40 rounded p-2">
                <div className="text-muted-foreground uppercase font-bold tracking-wider">
                  Targeted
                </div>
                <div className="font-bold text-foreground">{g.beneficiariesTargeted}</div>
              </div>
              <div className="bg-muted/40 rounded p-2">
                <div className="text-muted-foreground uppercase font-bold tracking-wider">
                  Reached
                </div>
                <div className="font-bold text-foreground">{g.beneficiariesReached ?? "—"}</div>
              </div>
            </div>
            {g.resourceNeedsSummary && (
              <p className="text-xs text-muted-foreground">{g.resourceNeedsSummary}</p>
            )}
            {!g.mealVerified && (
              <button
                onClick={() => onRecordResults(g.id, g.beneficiariesTargeted)}
                className="w-full px-3 py-1.5 text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 rounded transition-colors"
              >
                Record Results &amp; Submit to MEAL
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

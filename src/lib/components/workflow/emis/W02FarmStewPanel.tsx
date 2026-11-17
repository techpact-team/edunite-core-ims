import { CheckCircle2, Clock } from "lucide-react";
import type { W02FarmStewActivityRecord } from "../../../data/emis-workflows";
import type { PanelSharedProps } from "./panelTypes";

export function W02FarmStewPanel({
  activities,
  activeStaff,
  isSaving,
  onSave,
  onNotice,
}: PanelSharedProps & { activities: W02FarmStewActivityRecord[] }) {
  const handleVerify = async (record: W02FarmStewActivityRecord) => {
    const updated: W02FarmStewActivityRecord = {
      ...record,
      mealVerified: true,
      dataQueryStatus: "Clean",
      status: "Verified Complete",
      updatedAt: new Date().toISOString(),
      history: [
        ...record.history,
        {
          timestamp: new Date().toISOString(),
          staffId: activeStaff.staffId,
          staffName: activeStaff.name,
          action: `MEAL Verified & approved for national reporting by ${activeStaff.name}`,
        },
      ],
    };
    await onSave(updated);
    onNotice(`FARM STEW activity ${record.reference} signed off for MEAL reporting.`);
  };

  return (
    <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
              W02
            </span>
            <h3 className="font-extrabold text-lg text-foreground">
              FARM STEW Community Delivery & Tier 3
            </h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Peter (D12) / Dr. Mwale (D13) Regional delivery → Grey (D14) & Cecilia (D17) Capacity
            Building → Bertha (D11) National → Mollen (D15) Data Validation → Harry (D19) MEAL →
            Trina (D02) Operations
          </p>
        </div>
        <span className="text-xs font-bold text-muted-foreground">
          {activities.length} Recorded Activities
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="border-b bg-muted/30 text-xs uppercase font-extrabold text-muted-foreground">
              <th className="py-2.5 px-3">Reference</th>
              <th className="py-2.5 px-3">Region & Location</th>
              <th className="py-2.5 px-3">Activity Type</th>
              <th className="py-2.5 px-3">Trainer</th>
              <th className="py-2.5 px-3">Data Validation</th>
              <th className="py-2.5 px-3">MEAL Status</th>
              <th className="py-2.5 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {activities.map((act) => (
              <tr key={act.id} className="hover:bg-muted/20 transition-colors">
                <td className="py-3 px-3 font-mono font-bold text-xs text-primary">
                  {act.reference}
                </td>
                <td className="py-3 px-3">
                  <div className="font-bold text-foreground">{act.communityName}</div>
                  <div className="text-xs text-muted-foreground">{act.region}</div>
                </td>
                <td className="py-3 px-3 text-xs font-semibold">{act.activityType}</td>
                <td className="py-3 px-3 text-xs">{act.trainerName}</td>
                <td className="py-3 px-3">
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                    {act.dataQueryStatus}
                  </span>
                </td>
                <td className="py-3 px-3">
                  {act.mealVerified ? (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Sign-off Complete
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
                      <Clock className="w-3.5 h-3.5" /> Pending Sign-off
                    </span>
                  )}
                </td>
                <td className="py-3 px-3 text-right">
                  {!act.mealVerified && (
                    <button
                      onClick={() => handleVerify(act)}
                      disabled={isSaving}
                      className="px-2.5 py-1 text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 rounded transition-colors disabled:opacity-50"
                    >
                      Sign-off MEAL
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

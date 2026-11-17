import { CheckCircle2, Clock } from "lucide-react";
import type { W02FarmStewActivityRecord } from "../../../data/emis-workflows";
import type { EMISStaffRosterEntry } from "../../../data/emis-roster";
import { WorkflowSection } from "./WorkflowSection";

export function FarmStewDeliveryTab({
  activities,
  activeStaff,
  onVerify,
}: {
  activities: W02FarmStewActivityRecord[];
  activeStaff: EMISStaffRosterEntry;
  onVerify: (id: string, staff: EMISStaffRosterEntry) => void;
}) {
  return (
    <WorkflowSection
      tag="W02"
      tagClass="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
      title="FARM STEW Community Delivery & Tier 3"
      description="Peter (D12) / Dr. Mwale (D13) Regional delivery → Grey (D14) & Cecilia (D17) Capacity Building → Bertha (D11) National → Mollen (D15) Data Validation → Harry (D19) MEAL → Trina (D02) Operations"
      count={activities.length}
      countLabel="Recorded Activities"
      columns={[
        "Reference",
        "Region & Location",
        "Activity Type",
        "Trainer",
        "Data Validation",
        "MEAL Status",
        "Action",
      ]}
    >
      {activities.map((act) => (
        <tr key={act.id} className="hover:bg-muted/20 transition-colors">
          <td className="py-3 px-3 font-mono font-bold text-xs text-primary">{act.reference}</td>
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
                onClick={() => onVerify(act.id, activeStaff)}
                className="px-2.5 py-1 text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 rounded transition-colors"
              >
                Sign-off MEAL
              </button>
            )}
          </td>
        </tr>
      ))}
    </WorkflowSection>
  );
}

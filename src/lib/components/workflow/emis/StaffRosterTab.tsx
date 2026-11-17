import { EMIS_STAFF_ROSTER } from "../../../data/emis-roster";

export function StaffRosterTab({
  selectedStaffId,
  onSelect,
}: {
  selectedStaffId: string;
  onSelect: (staffId: string) => void;
}) {
  return (
    <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
        <div>
          <h3 className="font-extrabold text-lg text-foreground">
            EMIS Staff & Dashboard Register (All 33 Entries)
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Exact roster mapping across Executive & Admin (3), Finance (3), Enterprise (4), FARM
            STEW (8), MEAL (3), VLC (8), Edunite (3), and Give-Hope (1)
          </p>
        </div>
        <span className="text-xs font-bold text-primary px-2.5 py-1 rounded-full bg-primary/10">
          33 Verified Entries
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {EMIS_STAFF_ROSTER.map((staff) => (
          <div
            key={staff.staffId}
            onClick={() => onSelect(staff.staffId)}
            className={`p-3.5 border rounded-xl cursor-pointer transition-all hover:border-primary/50 ${
              selectedStaffId === staff.staffId
                ? "bg-primary/5 border-primary shadow-sm"
                : "bg-card"
            }`}
          >
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-muted text-foreground">
                {staff.staffId}
              </span>
              <span className="text-[11px] font-semibold text-muted-foreground">
                {staff.department}
              </span>
            </div>
            <div className="font-extrabold text-sm text-foreground">{staff.name}</div>
            <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium mb-2">
              {staff.position}
            </div>
            <div className="text-[11px] text-muted-foreground line-clamp-2">
              <strong>Dashboard:</strong> {staff.dashboardTitle}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

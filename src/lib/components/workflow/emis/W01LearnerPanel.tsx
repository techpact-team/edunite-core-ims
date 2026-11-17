import { CheckCircle2, Clock } from "lucide-react";
import type { W01LearnerRecord } from "../../../data/emis-workflows";
import type { PanelSharedProps } from "./panelTypes";

export function W01LearnerPanel({
  learners,
  activeStaff,
  isSaving,
  onSave,
  onNotice,
}: PanelSharedProps & { learners: W01LearnerRecord[] }) {
  const handleVerify = async (record: W01LearnerRecord) => {
    const updated: W01LearnerRecord = {
      ...record,
      mealVerified: true,
      status: "Verified Complete",
      updatedAt: new Date().toISOString(),
      history: [
        ...record.history,
        {
          timestamp: new Date().toISOString(),
          staffId: activeStaff.staffId,
          staffName: activeStaff.name,
          action: `Verified by ${activeStaff.name} (${activeStaff.position})`,
        },
      ],
    };
    await onSave(updated);
    onNotice(`Learner record ${record.reference} verified and persisted.`);
  };

  return (
    <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300">
              W01
            </span>
            <h3 className="font-extrabold text-lg text-foreground">
              Learner Journey & Enrollment Work
            </h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Bridget (D28) captures enquiries → John (D30) recruitment review → Jane (D26) & Moses S.
            (D27) engagement → Tonneck (D23) technical support → Joyce (D22) overview → MEAL
          </p>
        </div>
        <span className="text-xs font-bold text-muted-foreground">
          {learners.length} Active Records
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="border-b bg-muted/30 text-xs uppercase font-extrabold text-muted-foreground">
              <th className="py-2.5 px-3">Reference</th>
              <th className="py-2.5 px-3">Applicant Name</th>
              <th className="py-2.5 px-3">Course & Cohort</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Assigned Mentor</th>
              <th className="py-2.5 px-3">MEAL Verified</th>
              <th className="py-2.5 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {learners.map((learner) => (
              <tr key={learner.id} className="hover:bg-muted/20 transition-colors">
                <td className="py-3 px-3 font-mono font-bold text-xs text-primary">
                  {learner.reference}
                </td>
                <td className="py-3 px-3">
                  <div className="font-bold text-foreground">{learner.applicantName}</div>
                  <div className="text-xs text-muted-foreground">{learner.applicantPhone}</div>
                </td>
                <td className="py-3 px-3 text-xs">
                  <div className="font-semibold">{learner.courseRequested}</div>
                  <div className="text-muted-foreground">{learner.intakeCohort}</div>
                </td>
                <td className="py-3 px-3">
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                    {learner.enrollmentStatus}
                  </span>
                </td>
                <td className="py-3 px-3 text-xs">{learner.currentAssigneeName || "Unassigned"}</td>
                <td className="py-3 px-3">
                  {learner.mealVerified ? (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
                      <Clock className="w-3.5 h-3.5" /> Pending MEAL
                    </span>
                  )}
                </td>
                <td className="py-3 px-3 text-right">
                  {!learner.mealVerified && (
                    <button
                      onClick={() => handleVerify(learner)}
                      disabled={isSaving}
                      className="px-2.5 py-1 text-xs font-bold bg-primary/10 text-primary hover:bg-primary/20 rounded transition-colors disabled:opacity-50"
                    >
                      Verify Record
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

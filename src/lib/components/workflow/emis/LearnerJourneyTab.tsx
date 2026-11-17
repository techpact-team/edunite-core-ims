import { CheckCircle2, Clock } from "lucide-react";
import type { W01LearnerRecord } from "../../../data/emis-workflows";
import type { EMISStaffRosterEntry } from "../../../data/emis-roster";
import { WorkflowSection } from "./WorkflowSection";

export function LearnerJourneyTab({
  learners,
  activeStaff,
  onVerify,
}: {
  learners: W01LearnerRecord[];
  activeStaff: EMISStaffRosterEntry;
  onVerify: (id: string, staff: EMISStaffRosterEntry) => void;
}) {
  return (
    <WorkflowSection
      tag="W01"
      tagClass="bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300"
      title="Learner Journey & Enrollment Work"
      description="Bridget (D28) captures enquiries → John (D30) recruitment review → Jane (D26) & Moses S. (D27) engagement → Tonneck (D23) technical support → Joyce (D22) overview → MEAL"
      count={learners.length}
      countLabel="Active Records"
      columns={[
        "Reference",
        "Applicant Name",
        "Course & Cohort",
        "Status",
        "Assigned Mentor",
        "MEAL Verified",
        "Action",
      ]}
    >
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
                onClick={() => onVerify(learner.id, activeStaff)}
                className="px-2.5 py-1 text-xs font-bold bg-primary/10 text-primary hover:bg-primary/20 rounded transition-colors"
              >
                Verify Record
              </button>
            )}
          </td>
        </tr>
      ))}
    </WorkflowSection>
  );
}

import type { W05FinancialRecord } from "../../../data/emis-workflows";
import { WorkflowSection } from "./WorkflowSection";

export function FinancialRequestsTab({ finRequests }: { finRequests: W05FinancialRecord[] }) {
  return (
    <WorkflowSection
      tag="W05"
      tagClass="bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300"
      title="Financial Request & Review Pipeline (F01 → F02)"
      description="Staff requester → Dept Lead endorsement → Alex (D05) completeness & F02 prep → Sharon (D06) document support → Yankho (D04) Finance review → Executive Director approval"
      count={finRequests.length}
      countLabel="Financial Records"
      columns={[
        "Reference",
        "Requester & Dept",
        "Purpose & Budget Line",
        "Amount (MWK)",
        "Finance Review",
        "Payment Voucher",
        "Status",
      ]}
    >
      {finRequests.map((req) => (
        <tr key={req.id} className="hover:bg-muted/20 transition-colors">
          <td className="py-3 px-3 font-mono font-bold text-xs text-primary">{req.reference}</td>
          <td className="py-3 px-3">
            <div className="font-bold text-foreground">{req.requesterName}</div>
            <div className="text-xs text-muted-foreground capitalize">{req.departmentCode}</div>
          </td>
          <td className="py-3 px-3 text-xs">
            <div className="font-semibold">{req.purpose}</div>
            <div className="text-muted-foreground">{req.budgetLine}</div>
          </td>
          <td className="py-3 px-3 font-mono font-bold text-xs">
            {req.currency} {req.amount.toLocaleString()}
          </td>
          <td className="py-3 px-3">
            <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
              {req.financeReviewStatus}
            </span>
          </td>
          <td className="py-3 px-3 text-xs font-medium">{req.paymentExecutionStatus}</td>
          <td className="py-3 px-3 text-right">
            <span className="px-2.5 py-1 rounded text-xs font-bold bg-primary/10 text-primary">
              {req.status}
            </span>
          </td>
        </tr>
      ))}
    </WorkflowSection>
  );
}

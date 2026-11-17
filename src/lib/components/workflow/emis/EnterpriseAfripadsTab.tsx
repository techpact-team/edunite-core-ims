import { ArrowRight } from "lucide-react";
import type { W04EnterpriseOrderRecord } from "../../../data/emis-workflows";
import type { EMISStaffRosterEntry } from "../../../data/emis-roster";
import { WorkflowSection } from "./WorkflowSection";

export function EnterpriseAfripadsTab({
  orders,
  activeStaff,
  onAdvance,
}: {
  orders: W04EnterpriseOrderRecord[];
  activeStaff: EMISStaffRosterEntry;
  onAdvance: (id: string, staff: EMISStaffRosterEntry) => void;
}) {
  return (
    <WorkflowSection
      tag="W04"
      tagClass="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
      title="Enterprise Orders & Afripads Fulfilment"
      description="Chrissy (D10) captures intake → Arnold (D09) Afripads lead verification → Wezie (D08) fulfilment coordination → Zinenani (D07) Enterprise overview & finance link"
      count={orders.length}
      countLabel="Enterprise Orders"
      columns={[
        "Reference",
        "Customer / School",
        "Product & Qty",
        "Fulfilment Status",
        "Financial Status",
        "Assigned Lead",
        "Advance Handoff",
      ]}
    >
      {orders.map((order) => (
        <tr key={order.id} className="hover:bg-muted/20 transition-colors">
          <td className="py-3 px-3 font-mono font-bold text-xs text-primary">{order.reference}</td>
          <td className="py-3 px-3">
            <div className="font-bold text-foreground">{order.customerName}</div>
            <div className="text-xs text-muted-foreground">{order.deliveryLocation}</div>
          </td>
          <td className="py-3 px-3 text-xs">
            <div className="font-semibold">{order.productType}</div>
            <div className="text-muted-foreground">{order.quantity} units</div>
          </td>
          <td className="py-3 px-3">
            <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
              {order.fulfilmentStatus}
            </span>
          </td>
          <td className="py-3 px-3 text-xs font-semibold">{order.financialStatus}</td>
          <td className="py-3 px-3 text-xs">{order.currentAssigneeName}</td>
          <td className="py-3 px-3 text-right">
            {order.fulfilmentStatus !== "Delivered & Signed" && (
              <button
                onClick={() => onAdvance(order.id, activeStaff)}
                className="px-2.5 py-1 text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 rounded transition-colors inline-flex items-center gap-1"
              >
                Next Step <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </td>
        </tr>
      ))}
    </WorkflowSection>
  );
}

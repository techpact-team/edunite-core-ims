import { ArrowRight } from "lucide-react";
import type { W04EnterpriseOrderRecord } from "../../../data/emis-workflows";
import type { PanelSharedProps } from "./panelTypes";

export function W04EnterprisePanel({
  orders,
  activeStaff,
  isSaving,
  onSave,
  onNotice,
}: PanelSharedProps & { orders: W04EnterpriseOrderRecord[] }) {
  const handleAdvance = async (record: W04EnterpriseOrderRecord) => {
    const nextStatus =
      record.fulfilmentStatus === "Stock Verified"
        ? "Dispatched"
        : record.fulfilmentStatus === "Dispatched"
          ? "Delivered & Signed"
          : record.fulfilmentStatus;
    const updated: W04EnterpriseOrderRecord = {
      ...record,
      fulfilmentStatus: nextStatus,
      status: nextStatus === "Delivered & Signed" ? "Verified Complete" : "In Progress",
      updatedAt: new Date().toISOString(),
      history: [
        ...record.history,
        {
          timestamp: new Date().toISOString(),
          staffId: activeStaff.staffId,
          staffName: activeStaff.name,
          action: `Fulfilment status updated to ${nextStatus}`,
        },
      ],
    };
    await onSave(updated);
    onNotice(`Order ${record.reference} advanced to ${nextStatus}.`);
  };

  return (
    <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
              W04
            </span>
            <h3 className="font-extrabold text-lg text-foreground">
              Enterprise Orders & Afripads Fulfilment
            </h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Chrissy (D10) captures intake → Arnold (D09) Afripads lead verification → Wezie (D08)
            fulfilment coordination → Zinenani (D07) Enterprise overview & finance link
          </p>
        </div>
        <span className="text-xs font-bold text-muted-foreground">
          {orders.length} Enterprise Orders
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="border-b bg-muted/30 text-xs uppercase font-extrabold text-muted-foreground">
              <th className="py-2.5 px-3">Reference</th>
              <th className="py-2.5 px-3">Customer / School</th>
              <th className="py-2.5 px-3">Product & Qty</th>
              <th className="py-2.5 px-3">Fulfilment Status</th>
              <th className="py-2.5 px-3">Financial Status</th>
              <th className="py-2.5 px-3">Assigned Lead</th>
              <th className="py-2.5 px-3 text-right">Advance Handoff</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {orders.map((order) => (
              <tr key={order.id} className="hover:bg-muted/20 transition-colors">
                <td className="py-3 px-3 font-mono font-bold text-xs text-primary">
                  {order.reference}
                </td>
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
                      onClick={() => handleAdvance(order)}
                      disabled={isSaving}
                      className="px-2.5 py-1 text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 rounded transition-colors inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      Next Step <ArrowRight className="w-3 h-3" />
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

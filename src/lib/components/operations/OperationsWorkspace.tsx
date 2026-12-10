/**
 * Operations workspace shell: one place for assets, inventory, procurement, suppliers,
 * transport, meetings, policies and contracts. Each area loads from the same workspace snapshot.
 */
import { useState } from "react";
import { Loader2, AlertTriangle } from "lucide-react";
import { useOpsWorkspace } from "./opsData";
import { OpsAssets } from "./OpsAssets";
import { OpsInventory } from "./OpsInventory";
import { OpsProcurement } from "./OpsProcurement";
import { OpsSuppliers } from "./OpsSuppliers";
import { OpsTransport } from "./OpsTransport";
import { OpsMeetings } from "./OpsMeetings";
import { OpsPolicies } from "./OpsPolicies";
import { OpsContracts } from "./OpsContracts";
import { cardCls } from "./opsUi";

type Area =
  | "assets"
  | "inventory"
  | "procurement"
  | "suppliers"
  | "transport"
  | "meetings"
  | "policies"
  | "contracts";

const AREAS: { id: Area; label: string }[] = [
  { id: "assets", label: "Assets" },
  { id: "inventory", label: "Inventory" },
  { id: "procurement", label: "Procurement" },
  { id: "suppliers", label: "Suppliers" },
  { id: "transport", label: "Vehicles & transport" },
  { id: "meetings", label: "Meetings" },
  { id: "policies", label: "Policies" },
  { id: "contracts", label: "Contracts" },
];

export function OperationsWorkspace() {
  const [area, setArea] = useState<Area>("assets");
  const { ws, error, loading, reload } = useOpsWorkspace();

  if (loading && !ws) {
    return (
      <div
        className={`${cardCls} flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground`}
      >
        <Loader2 className="h-4 w-4 animate-spin" /> Loading operations records…
      </div>
    );
  }

  if (error && !ws) {
    return (
      <div className={`${cardCls} space-y-2 p-6`}>
        <p className="flex items-center gap-2 text-sm font-semibold text-destructive">
          <AlertTriangle className="h-4 w-4" /> Operations records could not be loaded.
        </p>
        <p className="text-xs text-muted-foreground">{error}</p>
        <button
          type="button"
          onClick={() => void reload()}
          className="text-xs font-semibold text-primary hover:underline"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!ws) return null;

  return (
    <div className="space-y-4">
      {ws.warnings.length > 0 && (
        <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          Some records could not be refreshed: {ws.warnings.join("; ")}
        </div>
      )}

      <nav
        className="flex gap-1 overflow-x-auto border-b border-border pb-2"
        aria-label="Operations areas"
      >
        {AREAS.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setArea(a.id)}
            className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${area === a.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
          >
            {a.label}
          </button>
        ))}
      </nav>

      {area === "assets" && <OpsAssets ws={ws} reload={reload} />}
      {area === "inventory" && <OpsInventory ws={ws} reload={reload} />}
      {area === "procurement" && <OpsProcurement ws={ws} reload={reload} />}
      {area === "suppliers" && <OpsSuppliers ws={ws} reload={reload} />}
      {area === "transport" && <OpsTransport ws={ws} reload={reload} />}
      {area === "meetings" && <OpsMeetings ws={ws} reload={reload} />}
      {area === "policies" && <OpsPolicies ws={ws} reload={reload} />}
      {area === "contracts" && <OpsContracts ws={ws} reload={reload} />}
    </div>
  );
}

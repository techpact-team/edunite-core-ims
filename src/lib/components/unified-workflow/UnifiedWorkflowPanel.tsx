// Unified Organisational Workflow panel. Mounted alongside the existing
// CrossDepartmentCoordination module (which is left unchanged). Provides the
// consolidated request lifecycle, approval inbox, tasks, central history,
// organisational reporting and workflow connections in one place.
import { useState } from "react";
import { Workflow } from "lucide-react";
import { SectionCard } from "../ui-primitives";
import { useUnifiedWorkflow } from "./useUnifiedWorkflow";
import { UnifiedWorkflowTabs, RequestDetail } from "./UnifiedWorkflowTabs";
import type { WorkflowRequest } from "./unifiedWorkflowTypes";

const TABS: { key: string; label: string }[] = [
  { key: "requests", label: "Requests" },
  { key: "inbox", label: "Approval Inbox" },
  { key: "tasks", label: "Tasks & Actions" },
  { key: "history", label: "Activity History" },
  { key: "reports", label: "Organisational Reports" },
  { key: "connections", label: "Workflow Connections" },
];

export function UnifiedWorkflowPanel() {
  const wf = useUnifiedWorkflow();
  const [tab, setTab] = useState("requests");
  const [selected, setSelected] = useState<WorkflowRequest | null>(null);

  // Keep the open detail in sync with live data after reloads.
  const liveSelected = selected
    ? (wf.requests.find((r) => r.id === selected.id) ?? selected)
    : null;

  return (
    <SectionCard
      title="Unified Organisational Workflow"
      description="One integrated request, approval, task and reporting layer across departments"
      icon={Workflow}
    >
      <div className="space-y-4">
        {wf.error && (
          <p className="text-sm text-destructive">Unable to load workflow data: {wf.error}</p>
        )}
        <div className="flex flex-wrap gap-1.5 border-b border-border pb-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                tab === t.key
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {wf.loading ? (
          <p className="text-sm text-muted-foreground">Loading workflow…</p>
        ) : liveSelected ? (
          <RequestDetail
            wf={wf}
            request={liveSelected}
            onClose={() => setSelected(null)}
          />
        ) : (
          <UnifiedWorkflowTabs wf={wf} tab={tab} onOpen={(r) => setSelected(r)} />
        )}
      </div>
    </SectionCard>
  );
}

/**
 * Regional Field Trainer Dashboard root — resolves the trainer's verified
 * context once, then routes between the six launcher applications.
 * Failed context loads show an error with retry; never fabricated zeros.
 */
import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useFieldTrainerContext } from "./RftShared";
import { RftOverview } from "./RftOverview";
import { RftTraining } from "./RftTraining";
import { RftStories } from "./RftStories";
import { RftIssues } from "./RftIssues";
import { RftReports } from "./RftReports";
import { RftMessages } from "./RftMessages";
import type { RftViewId } from "../field-trainer-apps";

interface Props {
  activeSection?: RftViewId;
  onSectionChange?: (view: RftViewId) => void;
}

export function RegionalFieldTrainerDashboard({ activeSection, onSectionChange }: Props = {}) {
  const [internalView, setInternalView] = useState<RftViewId>("overview");
  const view = activeSection ?? internalView;
  const setView = useCallback(
    (v: RftViewId) => {
      setInternalView(v);
      onSectionChange?.(v);
    },
    [onSectionChange],
  );

  const { data, loading, error, reload } = useFieldTrainerContext();

  useEffect(() => {
    // no-op: keep context fresh on mount
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-sm text-muted-foreground">
        Loading Regional Field Trainer workspace…
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-5 space-y-3">
        <p className="text-sm font-semibold text-destructive">
          Field Trainer workspace could not be loaded.
        </p>
        <p className="text-sm text-muted-foreground break-words">
          {error ?? "Your staff binding or coordinator could not be resolved."}
        </p>
        <button
          onClick={reload}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <RefreshCw className="w-4 h-4" /> Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {view === "overview" && <RftOverview ctx={data} onNavigate={setView} />}
      {view === "training" && <RftTraining ctx={data} />}
      {view === "stories" && <RftStories ctx={data} />}
      {view === "issues" && <RftIssues ctx={data} />}
      {view === "reports" && <RftReports ctx={data} />}
      {view === "messages" && <RftMessages ctx={data} />}
    </div>
  );
}

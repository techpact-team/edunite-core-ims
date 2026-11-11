import React from "react";
import { useIMS } from "../../ims-context";
import {
  ClipboardList,
  CalendarClock,
  Wrench,
  Megaphone,
} from "lucide-react";
import {
  SupplierContract,
  ProjectMilestone,
  AssetMaintenance,
  Announcement,
} from "../../ims-types";
import { SectionCard, StatusBadge, RefChip, EmptyState } from "../ui-primitives";

export function OperationsGovernance({ canManage }: { canManage: boolean }) {
  const { state, currentUser } = useIMS();

  return (
    <div className="space-y-5">
      <SectionCard
        title="Supplier Contract Register"
        description="Supplier contracts, performance assessments, compliance and renewal status"
        icon={ClipboardList}
        bodyClassName="space-y-2"
      >
        {state.supplierContracts.length === 0 ? (
          <EmptyState message="No supplier contracts recorded." />
        ) : (
          state.supplierContracts.map((s: SupplierContract) => (
            <div
              key={s.id}
              className="p-4 rounded-lg border border-border bg-card space-y-1.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <RefChip>{s.reference}</RefChip>
                <StatusBadge status={s.status} />
              </div>
              <div className="font-semibold text-foreground">{s.supplierName}</div>
              <div className="text-[11px] text-muted-foreground">
                {s.contractTitle} · {s.category}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {s.startDate} → {s.endDate} · Value: {s.currency} {s.value.toLocaleString()}
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground border-t border-border pt-1.5">
                <div>
                  Performance:{" "}
                  <span className="text-foreground font-medium">{s.performanceRating}</span>
                </div>
                <div>
                  Compliance:{" "}
                  <span className="text-foreground font-medium">{s.complianceStatus}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="Project Milestones & Reporting Cadence"
        description="Project implementation milestones, target dates and achievement status"
        icon={CalendarClock}
        bodyClassName="space-y-2"
      >
        {state.projectMilestones.map((m: ProjectMilestone, i: number) => (
          <div
            key={m.id ?? i}
            className="p-3 rounded-lg border border-border bg-card space-y-1 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">
                Project: {m.projectGrantId}
              </span>
              <StatusBadge status={m.status} />
            </div>
            <div className="font-semibold text-foreground">{m.milestone}</div>
            <div className="text-[11px] text-muted-foreground">
              Target: {m.targetDate}
              {m.achievedDate ? ` · Achieved: ${m.achievedDate}` : " · Not yet achieved"}
            </div>
            {m.notes && <div className="text-[11px] text-muted-foreground italic">{m.notes}</div>}
          </div>
        ))}
      </SectionCard>

      <SectionCard
        title="Asset Maintenance Schedule"
        description="Scheduled inspections, repairs, servicing and completion status"
        icon={Wrench}
        bodyClassName="space-y-2"
      >
        {state.assetMaintenance.map((a: AssetMaintenance) => (
          <div
            key={a.id}
            className="p-3 rounded-lg border border-border bg-card space-y-1 text-xs"
          >
            <div className="flex items-center justify-between">
              <RefChip>{a.assetTag}</RefChip>
              <StatusBadge status={a.status} />
            </div>
            <div className="font-semibold text-foreground">
              {a.type} · {a.notes}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Scheduled: {a.scheduledDate}
              {a.completedDate ? ` · Completed: ${a.completedDate}` : " · Pending"}
              {a.cost > 0 && ` · Cost: ${a.currency} ${a.cost.toLocaleString()}`}
            </div>
            <div className="text-[11px] text-muted-foreground">Performed by: {a.performedBy}</div>
          </div>
        ))}
      </SectionCard>

      <SectionCard
        title="Organisational Announcements"
        description="Organisation-wide, departmental and management notices"
        icon={Megaphone}
        bodyClassName="space-y-2"
      >
        {state.announcements
          .slice()
          .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0))
          .map((a: Announcement) => {
            const deptMatch =
              !a.audienceDepartmentId || a.audienceDepartmentId === currentUser.departmentId;
            const visibleToUser =
              a.scope === "Organisation-wide" ||
              (a.scope === "Departmental" && deptMatch) ||
              a.scope === "Management" ||
              canManage;
            if (!visibleToUser) return null;
            return (
              <div
                key={a.id}
                className={`p-4 rounded-lg border bg-card space-y-1.5 text-xs ${
                  a.pinned ? "border-primary/40 bg-primary/5" : "border-border"
                }`}
              >
                <div className="flex items-center justify-between">
                  <RefChip>{a.reference}</RefChip>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-bold uppercase">
                    {a.scope}
                  </span>
                </div>
                <div className="font-bold text-foreground text-sm flex items-center gap-1.5">
                  {a.pinned && <Megaphone className="w-3.5 h-3.5 text-primary" />}
                  {a.title}
                </div>
                <p className="text-foreground text-[11px] leading-snug">{a.body}</p>
                <div className="text-[11px] text-muted-foreground">
                  Posted by {a.postedBy} · {a.postedAt}
                </div>
              </div>
            );
          })}
      </SectionCard>
    </div>
  );
}
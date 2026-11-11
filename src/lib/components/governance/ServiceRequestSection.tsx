import React, { useState } from "react";
import { useIMS } from "../../ims-context";
import { Wrench, ClipboardList } from "lucide-react";
import { ServiceRequest } from "../../ims-types";
import {
  SectionCard,
  StatusBadge,
  RefChip,
  EmptyState,
  Field,
  PrimaryButton,
} from "../ui-primitives";

export function ServiceRequestSection({ canManage }: { canManage: boolean }) {
  const { state, currentUser, submitServiceRequest } = useIMS();
  const [srTitle, setSrTitle] = useState("");
  const [srCategory, setSrCategory] = useState<ServiceRequest["category"]>("IT Support");
  const [srDescription, setSrDescription] = useState("");
  const [srPriority, setSrPriority] = useState<ServiceRequest["priority"]>("Normal");

  const inputCls =
    "w-full text-xs p-2 rounded border border-input bg-background focus:ring-1 focus:ring-ring focus:outline-none";

  const handle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!srTitle.trim() || !srDescription.trim()) return;
    submitServiceRequest({
      category: srCategory,
      title: srTitle,
      description: srDescription,
      requestedBy: currentUser.name,
      requestedByEmployeeId: currentUser.employeeId,
      priority: srPriority,
    });
    setSrTitle("");
    setSrDescription("");
    setSrPriority("Normal");
  };

  const myRequests = state.serviceRequests.filter(
    (s: ServiceRequest) =>
      s.requestedByEmployeeId === currentUser.employeeId ||
      (canManage && s.status !== "Closed"),
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <SectionCard
        title="Raise Service / Support Request"
        description="IT, facilities and internal support requests"
        icon={Wrench}
        bodyClassName="space-y-3"
      >
        <form onSubmit={handle} className="space-y-3">
          <Field label="Request Title" required>
            <input
              type="text"
              value={srTitle}
              onChange={(e) => setSrTitle(e.target.value)}
              placeholder="e.g. Laptop screen flickering"
              className={inputCls}
              required
            />
          </Field>
          <Field label="Category" required>
            <select
              value={srCategory}
              onChange={(e) => setSrCategory(e.target.value as ServiceRequest["category"])}
              className={inputCls}
            >
              <option>IT Support</option>
              <option>Facilities</option>
              <option>Maintenance</option>
              <option>General Request</option>
            </select>
          </Field>
          <Field label="Description" required>
            <textarea
              value={srDescription}
              onChange={(e) => setSrDescription(e.target.value)}
              rows={3}
              placeholder="Describe the issue or request…"
              className={inputCls}
              required
            />
          </Field>
          <Field label="Priority" required>
            <select
              value={srPriority}
              onChange={(e) => setSrPriority(e.target.value as ServiceRequest["priority"])}
              className={inputCls}
            >
              <option>Low</option>
              <option>Normal</option>
              <option>High</option>
              <option>Urgent</option>
            </select>
          </Field>
          <PrimaryButton type="submit" className="w-full">
            Submit Request
          </PrimaryButton>
        </form>
      </SectionCard>

      <div className="lg:col-span-2">
        <SectionCard
          title="Service Request Tracker"
          description="Your requests and (for managers) assigned items"
          icon={ClipboardList}
          bodyClassName="space-y-2"
        >
          {myRequests.length === 0 ? (
            <EmptyState message="No service requests." hint="Submit one using the form." />
          ) : (
            myRequests.map((s: ServiceRequest) => (
              <div
                key={s.id}
                className="p-3 rounded-lg border border-border bg-card space-y-1 text-xs"
              >
                <div className="flex items-center justify-between">
                  <RefChip>{s.reference}</RefChip>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge status={s.priority} />
                    <StatusBadge status={s.status} />
                  </div>
                </div>
                <div className="font-semibold text-foreground">{s.title}</div>
                <div className="text-[11px] text-muted-foreground">
                  {s.category} · Requested by {s.requestedBy} · {s.createdAt}
                </div>
                <p className="text-foreground text-[11px] leading-snug">{s.description}</p>
                {s.resolutionNotes && (
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-300 border-t border-border pt-1.5">
                    Resolution: {s.resolutionNotes}
                  </div>
                )}
              </div>
            ))
          )}
        </SectionCard>
      </div>
    </div>
  );
}
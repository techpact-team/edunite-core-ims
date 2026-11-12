import React, { useState } from "react";
import {
  SectionCard,
  StatusBadge,
  EmptyState,
  RefChip,
  Field,
  PrimaryButton,
  InfoCallout,
} from "../../ui-primitives";
import type {
  PerformanceReviewHR12,
  PerformanceImprovementPlanHR13,
  PIPStatus,
} from "../../../types/hr-extended-records";
import { INITIAL_PERFORMANCE_REVIEWS, INITIAL_PIPS } from "../../../data/hr-extended-records";
import { Target, TrendingUp } from "lucide-react";
import { useIMS } from "../../../ims-context";

const inputCls =
  "w-full text-[15px] p-2.5 rounded-md border border-input bg-background focus:ring-2 focus:ring-ring focus:outline-none";

export function PerformanceTab() {
  const { currentUser } = useIMS();
  const [reviews, setReviews] = useState<PerformanceReviewHR12[]>(INITIAL_PERFORMANCE_REVIEWS);
  const [pips, setPips] = useState<PerformanceImprovementPlanHR13[]>(INITIAL_PIPS);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [showPipForm, setShowPipForm] = useState(false);

  const [revForm, setRevForm] = useState({
    employeeId: "",
    employeeName: "",
    department: "",
    reviewCycle: "",
    reviewDate: "",
    employeeSection: "",
    supervisorSection: "",
    coachingNotes: "",
  });
  const [pipForm, setPipForm] = useState({
    employeeId: "",
    employeeName: "",
    sourceReviewRef: "",
    performanceGaps: "",
    improvementGoals: "",
    supportProvided: "",
    reviewStartDate: "",
    reviewEndDate: "",
  });

  const now = () => new Date().toISOString().replace("T", " ").substring(0, 16);

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revForm.employeeId.trim() || !revForm.reviewDate) return;
    const newRec: PerformanceReviewHR12 = {
      id: `pr12-${Date.now()}`,
      reference: `E2S-MW-HR12-2025-${Math.floor(1200 + Math.random() * 800)}`,
      entityId: "E2S-MW",
      employeeId: revForm.employeeId,
      employeeName: revForm.employeeName,
      department: revForm.department,
      reviewerId: currentUser.id,
      reviewerName: currentUser.name,
      reviewCycle: revForm.reviewCycle || "Annual",
      reviewDate: revForm.reviewDate,
      employeeSection: revForm.employeeSection,
      supervisorSection: revForm.supervisorSection,
      coachingNotes: revForm.coachingNotes,
      nextManagerSignedOff: false,
      status: "Submitted",
      signOff: {
        preparedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          signedAt: now(),
        },
      },
      createdAt: new Date().toISOString().replace("T", " ").substring(0, 10),
    };
    setReviews([newRec, ...reviews]);
    setShowReviewForm(false);
    setRevForm({
      employeeId: "",
      employeeName: "",
      department: "",
      reviewCycle: "",
      reviewDate: "",
      employeeSection: "",
      supervisorSection: "",
      coachingNotes: "",
    });
  };

  const handleNextManagerSignOff = (id: string) => {
    setReviews((prev) =>
      prev.map((r): PerformanceReviewHR12 =>
        r.id === id
          ? {
              ...r,
              nextManagerSignedOff: true,
              nextManagerSignedBy: currentUser.name,
              status: "Approved",
              signOff: {
                ...r.signOff,
                reviewedBy: {
                  name: currentUser.name,
                  role: currentUser.role,
                  userId: currentUser.id,
                  signedAt: now(),
                  comments: "Next-manager sign-off confirmed.",
                },
              },
            }
          : r,
      ),
    );
  };

  const handleAddPip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pipForm.employeeId.trim() || !pipForm.reviewStartDate) return;
    const newRec: PerformanceImprovementPlanHR13 = {
      id: `pip13-${Date.now()}`,
      reference: `E2S-MW-HR13-2025-${Math.floor(1300 + Math.random() * 700)}`,
      entityId: "E2S-MW",
      employeeId: pipForm.employeeId,
      employeeName: pipForm.employeeName,
      sourceReviewRef: pipForm.sourceReviewRef,
      performanceGaps: pipForm.performanceGaps,
      improvementGoals: pipForm.improvementGoals,
      supportProvided: pipForm.supportProvided,
      reviewStartDate: pipForm.reviewStartDate,
      reviewEndDate: pipForm.reviewEndDate,
      milestones: [],
      outcome: "Draft" as PIPStatus,
      status: "Submitted",
      signOff: {
        preparedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          signedAt: now(),
        },
      },
      createdAt: new Date().toISOString().replace("T", " ").substring(0, 10),
    };
    setPips([newRec, ...pips]);
    setShowPipForm(false);
    setPipForm({
      employeeId: "",
      employeeName: "",
      sourceReviewRef: "",
      performanceGaps: "",
      improvementGoals: "",
      supportProvided: "",
      reviewStartDate: "",
      reviewEndDate: "",
    });
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="HR 12 — Performance Review & Coaching Record"
        description="Scheduled review cycles with employee and supervisor sections, coaching notes during the year, and next-manager sign-off."
        icon={Target}
        actions={
          <PrimaryButton onClick={() => setShowReviewForm(!showReviewForm)}>
            <Target className="w-4 h-4" /> New Review
          </PrimaryButton>
        }
        bodyClassName="space-y-3"
      >
        {showReviewForm && (
          <form
            onSubmit={handleAddReview}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
          >
            <Field label="Employee ID" required>
              <input
                className={inputCls}
                value={revForm.employeeId}
                onChange={(e) => setRevForm({ ...revForm, employeeId: e.target.value })}
                required
              />
            </Field>
            <Field label="Employee Name">
              <input
                className={inputCls}
                value={revForm.employeeName}
                onChange={(e) => setRevForm({ ...revForm, employeeName: e.target.value })}
              />
            </Field>
            <Field label="Department">
              <input
                className={inputCls}
                value={revForm.department}
                onChange={(e) => setRevForm({ ...revForm, department: e.target.value })}
              />
            </Field>
            <Field label="Review Cycle" required>
              <input
                className={inputCls}
                placeholder="e.g. 2025 Annual"
                value={revForm.reviewCycle}
                onChange={(e) => setRevForm({ ...revForm, reviewCycle: e.target.value })}
                required
              />
            </Field>
            <Field label="Review Date" required>
              <input
                type="date"
                className={inputCls}
                value={revForm.reviewDate}
                onChange={(e) => setRevForm({ ...revForm, reviewDate: e.target.value })}
                required
              />
            </Field>
            <div className="col-span-full">
              <Field label="Employee Self-Assessment">
                <textarea
                  className={inputCls}
                  rows={2}
                  value={revForm.employeeSection}
                  onChange={(e) => setRevForm({ ...revForm, employeeSection: e.target.value })}
                />
              </Field>
            </div>
            <div className="col-span-full">
              <Field label="Supervisor Assessment">
                <textarea
                  className={inputCls}
                  rows={2}
                  value={revForm.supervisorSection}
                  onChange={(e) => setRevForm({ ...revForm, supervisorSection: e.target.value })}
                />
              </Field>
            </div>
            <div className="col-span-full">
              <Field label="Coaching Notes (accumulated during the year)">
                <textarea
                  className={inputCls}
                  rows={2}
                  value={revForm.coachingNotes}
                  onChange={(e) => setRevForm({ ...revForm, coachingNotes: e.target.value })}
                />
              </Field>
            </div>
            <div className="col-span-full">
              <PrimaryButton type="submit">
                <Target className="w-4 h-4" /> Submit Review
              </PrimaryButton>
            </div>
          </form>
        )}
        {reviews.length === 0 ? (
          <EmptyState message="No performance reviews." />
        ) : (
          reviews.map((r) => (
            <div key={r.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RefChip>{r.reference}</RefChip>
                  <span className="font-bold text-foreground">{r.employeeName}</span>
                  <span className="text-muted-foreground">({r.employeeId})</span>
                  <span className="text-muted-foreground">· {r.reviewCycle}</span>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <div className="text-[14px] text-muted-foreground">
                Review date: <span className="text-foreground">{r.reviewDate}</span> · Reviewer:{" "}
                <span className="text-foreground">{r.reviewerName}</span>
              </div>
              {r.employeeSection && (
                <div className="text-[13px] text-muted-foreground pt-1 border-t border-border/60">
                  <span className="font-semibold text-foreground">Self:</span> {r.employeeSection}
                </div>
              )}
              {r.supervisorSection && (
                <div className="text-[13px] text-muted-foreground">
                  <span className="font-semibold text-foreground">Supervisor:</span>{" "}
                  {r.supervisorSection}
                </div>
              )}
              {r.coachingNotes && (
                <div className="text-[13px] text-muted-foreground">
                  <span className="font-semibold text-foreground">Coaching notes:</span>{" "}
                  {r.coachingNotes}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {r.nextManagerSignedOff ? (
                  <span className="text-emerald-600 font-semibold text-[13px]">
                    ✓ Next-manager sign-off by {r.nextManagerSignedBy}
                  </span>
                ) : (
                  <PrimaryButton onClick={() => handleNextManagerSignOff(r.id)}>
                    Next-Manager Sign-Off
                  </PrimaryButton>
                )}
              </div>
            </div>
          ))
        )}
      </SectionCard>

      <SectionCard
        title="HR 13 — Performance Improvement Plan"
        description="Created from a review, with milestone dates, reminders and an outcome."
        icon={TrendingUp}
        actions={
          <PrimaryButton onClick={() => setShowPipForm(!showPipForm)}>
            <TrendingUp className="w-4 h-4" /> New PIP
          </PrimaryButton>
        }
        bodyClassName="space-y-3"
      >
        <InfoCallout tone="info">
          A PIP is created from a performance review, carries milestone dates with reminders, and is
          closed with an outcome (Achieved, Extended, or Not Achieved).
        </InfoCallout>
        {showPipForm && (
          <form
            onSubmit={handleAddPip}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-lg border border-border bg-muted/20"
          >
            <Field label="Employee ID" required>
              <input
                className={inputCls}
                value={pipForm.employeeId}
                onChange={(e) => setPipForm({ ...pipForm, employeeId: e.target.value })}
                required
              />
            </Field>
            <Field label="Employee Name">
              <input
                className={inputCls}
                value={pipForm.employeeName}
                onChange={(e) => setPipForm({ ...pipForm, employeeName: e.target.value })}
              />
            </Field>
            <Field label="Source Review Reference">
              <input
                className={inputCls}
                value={pipForm.sourceReviewRef}
                onChange={(e) => setPipForm({ ...pipForm, sourceReviewRef: e.target.value })}
              />
            </Field>
            <Field label="Review Start Date" required>
              <input
                type="date"
                className={inputCls}
                value={pipForm.reviewStartDate}
                onChange={(e) => setPipForm({ ...pipForm, reviewStartDate: e.target.value })}
                required
              />
            </Field>
            <Field label="Review End Date">
              <input
                type="date"
                className={inputCls}
                value={pipForm.reviewEndDate}
                onChange={(e) => setPipForm({ ...pipForm, reviewEndDate: e.target.value })}
              />
            </Field>
            <div className="col-span-full">
              <Field label="Performance Gaps">
                <textarea
                  className={inputCls}
                  rows={2}
                  value={pipForm.performanceGaps}
                  onChange={(e) => setPipForm({ ...pipForm, performanceGaps: e.target.value })}
                />
              </Field>
            </div>
            <div className="col-span-full">
              <Field label="Improvement Goals">
                <textarea
                  className={inputCls}
                  rows={2}
                  value={pipForm.improvementGoals}
                  onChange={(e) => setPipForm({ ...pipForm, improvementGoals: e.target.value })}
                />
              </Field>
            </div>
            <div className="col-span-full">
              <Field label="Support Provided">
                <textarea
                  className={inputCls}
                  rows={2}
                  value={pipForm.supportProvided}
                  onChange={(e) => setPipForm({ ...pipForm, supportProvided: e.target.value })}
                />
              </Field>
            </div>
            <div className="col-span-full">
              <PrimaryButton type="submit">
                <TrendingUp className="w-4 h-4" /> Create PIP
              </PrimaryButton>
            </div>
          </form>
        )}
        {pips.length === 0 ? (
          <EmptyState message="No performance improvement plans." />
        ) : (
          pips.map((p) => (
            <div key={p.id} className="p-4 rounded-lg border border-border bg-card space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <RefChip>{p.reference}</RefChip>
                  <span className="font-bold text-foreground">{p.employeeName}</span>
                  <span className="text-muted-foreground">({p.employeeId})</span>
                </div>
                <StatusBadge status={p.status} />
              </div>
              <div className="text-[14px] text-muted-foreground">
                Period:{" "}
                <span className="text-foreground">
                  {p.reviewStartDate} → {p.reviewEndDate || "open"}
                </span>
                {" · "}Outcome: <span className="text-foreground font-semibold">{p.outcome}</span>
              </div>
              {p.performanceGaps && (
                <div className="text-[13px] text-muted-foreground pt-1 border-t border-border/60">
                  <span className="font-semibold text-foreground">Gaps:</span> {p.performanceGaps}
                </div>
              )}
              {p.improvementGoals && (
                <div className="text-[13px] text-muted-foreground">
                  <span className="font-semibold text-foreground">Goals:</span> {p.improvementGoals}
                </div>
              )}
              {p.milestones.length > 0 && (
                <div className="text-[13px] text-muted-foreground">
                  <span className="font-semibold text-foreground">Milestones:</span>{" "}
                  {p.milestones.map((m, i) => (
                    <span key={m.id}>
                      {i > 0 && " · "}
                      {m.label} ({m.dueDate}) {m.achieved ? "✓" : "○"}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </SectionCard>
    </div>
  );
}

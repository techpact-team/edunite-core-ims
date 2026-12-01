/**
 * ExecutiveDecisionPanels — cross-organisational decision panels shown on the
 * Executive Lead dashboard.
 *
 * The Executive Lead oversees the whole organisation. These panels surface the
 * decisions that must rest with the ED (under the approved authority matrix)
 * from three adjacent operational domains, each driven by the live IMS state
 * so no fictional records are introduced:
 *
 *  1. Financial approvals — requests that have reached the
 *     "Awaiting Executive Director Approval" stage, plus ED-level payment
 *     sign-off. Reuses the existing `advanceFinancialRequest` action
 *     (`ED Approved` / `Returned`).
 *  2. Procurement & supplier quotes — requisitions awaiting executive
 *     direction and the quotations received against them. Reuses the existing
 *     `submitProcurement` action and `procurementRequisitions` state.
 *  3. Personnel & HR — organisation-wide staffing totals, leave awaiting the
 *     final executive sign-off, grievances flagged for ED oversight, and the
 *     current roster of staff with their job descriptions. All read from
 *     existing IMS state.
 */
import { useState } from "react";
import {
  Wallet,
  ShoppingCart,
  Users,
  CheckCircle2,
  RotateCcw,
  AlertTriangle,
  Clock,
  ShieldAlert,
  FileText,
  Building2,
  Download,
} from "lucide-react";
import { useIMS } from "../../ims-context";
import {
  SectionHeader,
  EmptyCard,
  Badge,
  Field,
  MiniStat,
  PrimaryButton,
  SecondaryButton,
  downloadCSV,
} from "./execHelpers";
import { StatusBadge, RefChip, SectionCard } from "../ui-primitives";

/* ------------------------------------------------------------------ */
/* 1. Financial approvals                                              */
/* ------------------------------------------------------------------ */

export function ExecutiveFinancialPanel() {
  const { state, advanceFinancialRequest } = useIMS();
  const [busyId, setBusyId] = useState<string | null>(null);

  const awaiting = state.financialRequests.filter(
    (r) => r.status === "Awaiting Executive Director Approval",
  );
  const edApproved = state.financialRequests.filter(
    (r) => r.status === "Approved by Executive Director",
  );
  const pendingPayments = edApproved.filter((r) => !r.paymentDetails);

  const act = (id: string, action: "ED Approved" | "Returned", comments: string) => {
    setBusyId(id);
    try {
      advanceFinancialRequest(id, action, comments);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Financial Approvals & Executive Sign-Off"
        count={awaiting.length}
        hint="Requests that have reached the Executive Director approval stage under the authority matrix"
      />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <MiniStat label="Awaiting ED Approval" value={awaiting.length} />
        <MiniStat label="Approved by ED" value={edApproved.length} />
        <MiniStat label="Awaiting Disbursement" value={pendingPayments.length} />
        <MiniStat
          label="Total Outstanding Value"
          value={
            awaiting.reduce((s, r) => s + (r.amount || 0), 0).toLocaleString() +
            " " +
            (awaiting[0]?.currency ?? "")
          }
        />
      </div>

      {awaiting.length === 0 ? (
        <EmptyCard text="No financial requests awaiting your executive approval at this time." />
      ) : (
        <div className="space-y-3">
          {awaiting.map((r) => {
            const currency = r.currency;
            return (
              <div
                key={r.id}
                className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-3 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-primary/10 text-primary">
                      {r.reference}
                    </span>
                    <span className="font-bold text-foreground">
                      {r.formCode} · {r.formName}
                    </span>
                    <Badge status={r.status} />
                  </div>
                  <span className="text-lg font-bold text-foreground">
                    {r.amount.toLocaleString()} {currency}
                  </span>
                </div>
                <Field label="Payee" value={r.payee} />
                <Field label="Purpose" value={r.purpose} />
                <Field label="Budget Line" value={r.budgetLine} />
                {r.projectOrGrantId && <Field label="Project / Grant" value={r.projectOrGrantId} />}
                <Field label="Requested By" value={`${r.requesterName} · Dept ${r.departmentId}`} />
                {r.signOff?.reviewedBy && (
                  <Field
                    label="Management Review"
                    value={`${r.signOff.reviewedBy.name ?? "—"} — ${r.signOff.reviewedBy.comments ?? ""}`}
                  />
                )}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-border justify-end">
                  <SecondaryButton
                    onClick={() =>
                      act(r.id, "Returned", "Returned by Executive Director for correction.")
                    }
                    disabled={busyId === r.id}
                  >
                    <RotateCcw className="w-4 h-4" /> Return for Correction
                  </SecondaryButton>
                  <PrimaryButton
                    onClick={() => act(r.id, "ED Approved", "Approved by Executive Director.")}
                    disabled={busyId === r.id}
                  >
                    <CheckCircle2 className="w-4 h-4" /> Approve & Sign-Off
                  </PrimaryButton>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pendingPayments.length > 0 && (
        <SectionCard
          title="Approved — Awaiting Disbursement"
          description="Requests you have approved that Finance is processing for payment"
          icon={Wallet}
          bodyClassName="space-y-2"
        >
          {pendingPayments.map((r) => (
            <div
              key={r.id}
              className="p-3 rounded-lg border border-border bg-muted/30 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <span className="font-mono font-bold text-foreground">{r.reference}</span>
                <span className="text-muted-foreground"> · {r.payee}</span>
              </div>
              <span className="font-bold text-foreground">
                {r.amount.toLocaleString()} {r.currency}
              </span>
            </div>
          ))}
        </SectionCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Procurement & quotations                                         */
/* ------------------------------------------------------------------ */

export function ExecutiveProcurementPanel() {
  const { state } = useIMS();

  const reqs = state.procurementRequisitions;
  const active = reqs.filter(
    (r) =>
      r.status === "In Review" || r.status === "Comparison & Selection" || r.status === "PO Issued",
  );
  const flaggedCOI = reqs.filter((r) => r.conflictOfInterestDeclared);
  const totalEstimated = reqs.reduce((s, r) => s + (r.estimatedCost || 0), 0);

  const exportQuotes = () => {
    const header = [
      "Reference",
      "Title",
      "Department",
      "Status",
      "Quotations",
      "Vendor Selected",
      "Est. Cost",
      "COI Declared",
    ];
    const rows = reqs.map((r) => [
      r.reference,
      r.title,
      r.department,
      r.status,
      String(r.quotationsReceived),
      r.vendorSelected ?? "—",
      String(r.estimatedCost),
      r.conflictOfInterestDeclared ? "Yes" : "No",
    ]);
    downloadCSV(`emis-exec-procurement_${new Date().toISOString().split("T")[0]}.csv`, [
      header,
      ...rows,
    ]);
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Procurement, Quotations & Supplier Decisions"
        count={active.length}
        hint="Organisation-wide requisitions, sourcing, comparison & selection, and conflict-of-interest oversight"
      />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <MiniStat label="Active Requisitions" value={active.length} />
        <MiniStat label="Total Requisitions" value={reqs.length} />
        <MiniStat label="COI Flagged" value={flaggedCOI.length} />
        <MiniStat label="Est. Total Value" value={totalEstimated.toLocaleString()} />
      </div>

      {flaggedCOI.length > 0 && (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-50/60 dark:bg-amber-900/10 space-y-2 text-sm">
          <div className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300">
            <ShieldAlert className="w-4 h-4" /> Conflict-of-Interest Oversight
          </div>
          <p className="text-amber-900 dark:text-amber-100 text-xs">
            {flaggedCOI.length} requisition(s) declared a conflict of interest and require executive
            direction on the alternative sourcing route.
          </p>
        </div>
      )}

      <div className="flex justify-end">
        <SecondaryButton onClick={exportQuotes} disabled={reqs.length === 0}>
          <Download className="w-4 h-4" /> Export Procurement Register (CSV)
        </SecondaryButton>
      </div>

      {reqs.length === 0 ? (
        <EmptyCard text="No procurement requisitions on record yet." />
      ) : (
        <div className="space-y-3">
          {reqs.map((r) => (
            <div
              key={r.id}
              className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-2 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-muted text-foreground">
                    {r.reference}
                  </span>
                  <span className="font-bold text-foreground">{r.title}</span>
                  {r.conflictOfInterestDeclared && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                      COI
                    </span>
                  )}
                </div>
                <Badge status={r.status} />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-muted-foreground">
                <div>
                  <span className="block">Department</span>
                  <span className="font-semibold text-foreground">{r.department}</span>
                </div>
                <div>
                  <span className="block">Quotations Received</span>
                  <span className="font-semibold text-foreground">{r.quotationsReceived}</span>
                </div>
                <div>
                  <span className="block">Vendor Selected</span>
                  <span className="font-semibold text-foreground">{r.vendorSelected ?? "—"}</span>
                </div>
                <div>
                  <span className="block">Estimated Cost</span>
                  <span className="font-semibold text-foreground">
                    {r.estimatedCost.toLocaleString()} {r.currency}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Personnel & HR organisation-wide                                 */
/* ------------------------------------------------------------------ */

export function ExecutivePersonnelPanel() {
  const { state } = useIMS();

  const users = state.users;
  const awaitingLeaveFinal = state.leaveRequests.filter((l) => l.status === "HR Validated");
  const grievancesForOversight = state.grievances.filter(
    (g) => g.isConflictOfInterestFlagged || g.status === "Under Appeal",
  );
  const pendingProfile = state.profileChangeRequests.filter(
    (p) => p.status === "Pending HR Review",
  );

  const activeStatuses = users.filter(
    (u) => u.employmentStatus === "Full-Time Active" || u.employmentStatus === "Probation",
  ).length;

  const byDepartment = (deptId: string) => users.filter((u) => u.departmentId === deptId).length;

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Personnel & HR Overview"
        count={users.length}
        hint="Organisation-wide staffing, leave awaiting final executive sign-off, grievances under ED oversight, and the staff roster with job descriptions"
      />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <MiniStat label="Total Staff" value={users.length} />
        <MiniStat label="Active / Probation" value={activeStatuses} />
        <MiniStat label="Leave Awaiting ED" value={awaitingLeaveFinal.length} />
        <MiniStat label="Grievances for ED Oversight" value={grievancesForOversight.length} />
      </div>

      {awaitingLeaveFinal.length > 0 && (
        <SectionCard
          title="Leave Awaiting Final Executive Sign-Off"
          description="HR-validated leave requests requiring the Executive Director's final approval"
          icon={Clock}
          bodyClassName="space-y-2"
        >
          {awaitingLeaveFinal.map((l) => (
            <div
              key={l.id}
              className="p-3 rounded-lg border border-border bg-muted/30 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2 flex-wrap">
                <RefChip>{l.reference}</RefChip>
                <span className="font-semibold text-foreground">{l.employeeName}</span>
                <span className="text-muted-foreground">
                  {l.leaveType} · {l.daysRequested} days
                </span>
              </div>
              <StatusBadge status={l.status} />
            </div>
          ))}
        </SectionCard>
      )}

      {grievancesForOversight.length > 0 && (
        <SectionCard
          title="Grievances & Investigations Under Executive Oversight"
          description="Conflict-of-interest flags and appeals routed to the Executive Director"
          icon={ShieldAlert}
          bodyClassName="space-y-2"
        >
          {grievancesForOversight.map((g) => (
            <div
              key={g.id}
              className="p-3 rounded-lg border border-destructive/20 bg-destructive/5 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2 flex-wrap">
                <RefChip>{g.reference}</RefChip>
                <span className="font-semibold text-foreground">{g.category}</span>
                {g.isConflictOfInterestFlagged && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                    COI
                  </span>
                )}
              </div>
              <StatusBadge status={g.status} />
            </div>
          ))}
        </SectionCard>
      )}

      {pendingProfile.length > 0 && (
        <div className="p-3 rounded-lg border border-border bg-muted/30 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">{pendingProfile.length}</span> profile
          change request(s) pending HR review are visible to HR administration.
        </div>
      )}

      <SectionCard
        title="Staff Roster & Job Descriptions"
        description="Organisation-wide personnel with their roles and positions"
        icon={Users}
        bodyClassName="space-y-2"
      >
        {users.length === 0 ? (
          <EmptyCard text="No staff on record." />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-xs">
              <thead className="bg-muted/40 text-muted-foreground uppercase tracking-wider">
                <tr>
                  <th className="text-left font-bold px-3 py-2">Employee</th>
                  <th className="text-left font-bold px-3 py-2">Job Title</th>
                  <th className="text-left font-bold px-3 py-2">Position</th>
                  <th className="text-left font-bold px-3 py-2">Department</th>
                  <th className="text-left font-bold px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-muted/20">
                    <td className="px-3 py-2">
                      <div className="font-semibold text-foreground">{u.name}</div>
                      <div className="text-muted-foreground font-mono">{u.employeeId}</div>
                    </td>
                    <td className="px-3 py-2 text-foreground">{u.jobTitle}</td>
                    <td className="px-3 py-2 text-muted-foreground">{u.position ?? "—"}</td>
                    <td className="px-3 py-2 text-muted-foreground">{u.departmentId}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={u.employmentStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

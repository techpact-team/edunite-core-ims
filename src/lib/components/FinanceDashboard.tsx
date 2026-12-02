import React, { useState, useEffect } from "react";
import { useIMS } from "../ims-context";
import {
  Plus,
  CreditCard,
  FileText,
  Wallet,
  Clock,
  CheckCircle2,
  Ban,
  RefreshCw,
  Search,
  Filter,
  Download,
  Upload,
  Eye,
  AlertTriangle,
  Info,
  Landmark,
  Banknote,
  Building2,
  PieChart,
  X,
  ArrowLeft,
} from "lucide-react";
import { FinancialRequest, UserRole } from "../ims-types";
import {
  PageHeader,
  SectionCard,
  SubTabs,
  StatCard,
  StatusBadge,
  PrimaryButton,
  SecondaryButton,
  EmptyState,
  InfoCallout,
  RefChip,
  Field,
  ProgressSteps,
} from "./ui-primitives";
import { FileUploader } from "./FileUploader";
import { toast } from "sonner";
import { StatusBarChart } from "./ui/DataCharts";

export type DashboardTab =
  "overview" | "requests" | "approvals" | "payments" | "records" | "create";

type StatusFilterValue =
  "all" | "Submitted" | "Review" | "Approved" | "Paid" | "Rejected" | "Returned";
type PaymentMethod = "Bank Wire / EFT" | "Cheque" | "Mobile Money" | "Petty Cash";
type PaymentOutcome = "confirmed" | "failed" | "investigating";
type FormCode = "F01" | "F04" | "F05" | "F06" | "F07";

/* ------------------------------------------------------------------ */
/* Role / designation helpers                                         */
/* ------------------------------------------------------------------ */

function isFinanceStaff(userRole: UserRole | string): boolean {
  return (
    userRole === "staff_finance" ||
    userRole === "management_finance" ||
    userRole === "finance_admin" ||
    userRole === "finance_lead" ||
    userRole === "finance_processing" ||
    userRole === "finance_overview_review" ||
    userRole === "finance_support" ||
    userRole === "executive_director" ||
    userRole === "executive_lead" ||
    userRole === "admin_finance" ||
    userRole === "system_admin"
  );
}

function designationLabel(d: string | undefined): string {
  if (!d) return "No Finance Designation";
  const map: Record<string, string> = {
    lead: "Finance Lead",
    assistant: "Finance Assistant",
    volunteer: "Finance Volunteer",
    approver: "Authorised Approver",
  };
  return map[d] ?? "No Finance Designation";
}

/* ------------------------------------------------------------------ */
/* FinanceDashboard                                                   */
/* ------------------------------------------------------------------ */

export function FinanceDashboard({
  selectedEntity = "ALL",
  activeSubTab,
  onSubTabChange,
}: {
  selectedEntity?: string | "ALL";
  activeSubTab?: DashboardTab;
  onSubTabChange?: (tab: DashboardTab) => void;
}) {
  const {
    currentUser,
    state,
    submitFinancialRequest,
    advanceFinancialRequest,
    disbursePayment,
    recordPaymentOutcome,
    attachFile,
    removeAttachment,
    attachmentsForCategory,
  } = useIMS();

  const [activeTab, setActiveTabState] = useState<DashboardTab>(() => activeSubTab || "overview");

  useEffect(() => {
    if (activeSubTab && activeSubTab !== activeTab) {
      setActiveTabState(activeSubTab);
    }
  }, [activeSubTab]);

  const handleNavigateTab = (tab: DashboardTab) => {
    setActiveTabState(tab);
    onSubTabChange?.(tab);
  };

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    formCode: "F01" as FormCode,
    formName: "Financial Request and Approval",
    amount: 0,
    currency: "MWK" as FinancialRequest["currency"],
    payee: "",
    purpose: "",
    budgetLine: "",
    projectOrGrantId: "",
  });
  const [disburseOpen, setDisburseOpen] = useState<string | null>(null);
  const [disburseForm, setDisburseForm] = useState({
    paymentMethod: "Bank Wire / EFT" as PaymentMethod,
    voucherNo: "",
    evidenceRef: "",
  });
  const [outcomeOpen, setOutcomeOpen] = useState<string | null>(null);
  const [outcomeForm, setOutcomeForm] = useState({
    outcome: "confirmed" as PaymentOutcome,
    confirmationRef: "",
    notes: "",
  });
  const [reqSearch, setReqSearch] = useState("");
  const [reqStatusFilter, setReqStatusFilter] = useState<StatusFilterValue>("all");

  const isSuperAdmin = currentUser.role === "system_admin";
  const isFinanceLead =
    isFinanceStaff(currentUser.role) && currentUser.financeDesignation === "lead";
  const isFinanceAssistant =
    isFinanceStaff(currentUser.role) && currentUser.financeDesignation === "assistant";
  const isFinanceVolunteer =
    isFinanceStaff(currentUser.role) && currentUser.financeDesignation === "volunteer";
  const isAuthorisedApprover =
    isFinanceStaff(currentUser.role) && currentUser.financeDesignation === "approver";
  const canApprovePayments = isAuthorisedApprover || currentUser.role === "executive_director";

  const requests = state.financialRequests;

  const outstanding = requests.filter(
    (r) =>
      !r.status.includes("Paid") &&
      !r.status.includes("Rejected") &&
      !r.status.includes("Returned"),
  ).length;
  const pendingApproval = requests.filter(
    (r) =>
      r.status === "Submitted to Staff Finance" ||
      r.status === "Admin Finance Review" ||
      r.status === "Management Finance Review" ||
      r.status === "Awaiting Executive Director Approval",
  ).length;
  const paymentsToProcess = requests.filter(
    (r) => r.status === "Approved by Executive Director" && !r.paymentDetails,
  ).length;
  const recordsNeedingAttention = requests.filter(
    (r) => r.status === "Returned for Correction" || r.supportingDocsCount === 0,
  ).length;

  const tabs: {
    id: DashboardTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "overview", label: "Overview", icon: PieChart },
    { id: "requests", label: "Requests", icon: FileText },
    { id: "approvals", label: "Approvals", icon: CreditCard },
    { id: "payments", label: "Payments", icon: Wallet },
    { id: "records", label: "Records", icon: Banknote },
  ];

  /* ------------------------------------------------------------------ */
  /* Helper: can this user act on this request at its current stage?    */
  /* ------------------------------------------------------------------ */
  function canAct(req: FinancialRequest): boolean {
    if (isSuperAdmin) return false; // Super Admin does not act on finance transactions
    if (isFinanceVolunteer) return false; // Volunteer: documentation only
    const isOwn = req.requesterId === currentUser.employeeId;
    if (isOwn) return false; // Segregation of duties
    if (req.requesterId === currentUser.employeeId) return false;

    switch (req.status) {
      case "Submitted to Staff Finance":
        return isFinanceAssistant || isFinanceLead;
      case "Admin Finance Review":
        return isFinanceAssistant || isFinanceLead;
      case "Management Finance Review":
        return isFinanceLead || canApprovePayments;
      case "Awaiting Executive Director Approval":
        return canApprovePayments;
      case "Approved by Executive Director":
        return isFinanceAssistant || isFinanceLead;
      default:
        return false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Overview                                                           */
  /* ------------------------------------------------------------------ */
  const renderOverview = () => (
    <div className="space-y-6">
      <PageHeader
        title="Finance Overview"
        description="Outstanding requests, pending approvals, payments to process, and records requiring attention."
        icon={Landmark}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Outstanding Requests"
          value={outstanding}
          hint="Awaiting review or action"
          icon={Clock}
          tone="pending"
        />
        <StatCard
          label="Pending Approvals"
          value={pendingApproval}
          hint="Awaiting authorised decision"
          icon={CreditCard}
          tone="review"
        />
        <StatCard
          label="Payments to Process"
          value={paymentsToProcess}
          hint="Approved, awaiting disbursement"
          icon={Wallet}
          tone="info"
        />
        <StatCard
          label="Records Needing Attention"
          value={recordsNeedingAttention}
          hint="Returned or missing documents"
          icon={AlertTriangle}
          tone="warning"
        />
      </div>

      <SectionCard
        title="Quick Actions"
        description="Common finance operations based on your role and designation."
        icon={Plus}
        actions={
          <div className="flex gap-2 flex-wrap">
            {!isFinanceVolunteer && (
              <PrimaryButton
                onClick={() => handleNavigateTab("create")}
                icon={<Plus className="w-4 h-4" />}
              >
                New Financial Request
              </PrimaryButton>
            )}
            {paymentsToProcess > 0 && canApprovePayments && (
              <SecondaryButton
                onClick={() => handleNavigateTab("payments")}
                icon={<Wallet className="w-4 h-4" />}
              >
                Process Payments
              </SecondaryButton>
            )}
            {pendingApproval > 0 &&
              canAct(
                requests.find((r) => r.status === "Submitted to Staff Finance")! ?? requests[0]!,
              ) && (
                <SecondaryButton
                  onClick={() => handleNavigateTab("approvals")}
                  icon={<CreditCard className="w-4 h-4" />}
                >
                  Review Approvals
                </SecondaryButton>
              )}
          </div>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-base">
          <div className="bg-muted/30 rounded-lg p-5 border border-border">
            <div className="text-muted-foreground text-sm uppercase tracking-wide mb-2">
              Your Role
            </div>
            <div className="font-semibold text-foreground text-base">
              {currentUser.role.replace(/_/g, " ")}
            </div>
            <div className="text-sm text-muted-foreground mt-2">
              Designation: {designationLabel(currentUser.financeDesignation)}
            </div>
            <div className="text-sm text-muted-foreground mt-2">
              Department:{" "}
              {state.departments.find(
                (d) => d.id === currentUser.departmentId || d.code === currentUser.departmentId,
              )?.name ??
                (currentUser.departmentId || "—")}
            </div>
          </div>
          <div className="bg-muted/30 rounded-lg p-5 border border-border">
            <div className="text-muted-foreground text-sm uppercase tracking-wide mb-2">
              Can Create Requests
            </div>
            <div
              className={`font-semibold ${isFinanceVolunteer ? "text-destructive" : "text-emerald-600"} text-base`}
            >
              {isFinanceVolunteer ? "No — Documentation Only" : "Yes"}
            </div>
          </div>
          <div className="bg-muted/30 rounded-lg p-5 border border-border">
            <div className="text-muted-foreground text-sm uppercase tracking-wide mb-2">
              Can Approve Payments
            </div>
            <div
              className={`font-semibold ${canApprovePayments ? "text-emerald-600" : "text-destructive"} text-base`}
            >
              {canApprovePayments ? "Yes — Authorised Approver" : "No — Restricted"}
            </div>
          </div>
        </div>

        <StatusBarChart
          title="Requests by Processing Stage"
          subtitle="Verified requests across active finance review stages"
          emptyMessage="No financial requests recorded yet."
          data={[
            {
              name: "Submitted",
              value: requests.filter((r) => r.status === "Submitted to Staff Finance").length,
              color: "#2696C2",
            },
            {
              name: "Staff Review",
              value: requests.filter(
                (r) =>
                  r.status === "Admin Finance Review" || r.status === "Management Finance Review",
              ).length,
              color: "#6366F1",
            },
            {
              name: "Executive",
              value: requests.filter(
                (r) =>
                  r.status === "Awaiting Executive Director Approval" ||
                  r.status === "Approved by Executive Director" ||
                  r.status === "Payment Processing by Staff Finance",
              ).length,
              color: "#EA751B",
            },
            {
              name: "Paid",
              value: requests.filter(
                (r) => r.status === "Paid & Reconciled" || r.status === "Executed",
              ).length,
              color: "#008A65",
            },
            {
              name: "Returned",
              value: requests.filter(
                (r) =>
                  r.status === "Returned" ||
                  r.status === "Returned for Correction" ||
                  r.status === "Rejected" ||
                  r.status === "Declined",
              ).length,
              color: "#E11D48",
            },
          ]}
        />

        <InfoCallout tone="info" icon={Info}>
          Submitted requests must be reviewed and approved by an authorized reviewer other than the
          creator.
        </InfoCallout>
      </SectionCard>
    </div>
  );

  /* ------------------------------------------------------------------ */
  /* Requests                                                           */
  /* ------------------------------------------------------------------ */
  const renderRequests = () => {
    const filtered = requests.filter((r) => {
      if (
        reqSearch &&
        !r.reference.toLowerCase().includes(reqSearch.toLowerCase()) &&
        !r.payee.toLowerCase().includes(reqSearch.toLowerCase())
      )
        return false;
      if (reqStatusFilter !== "all" && !r.status.includes(reqStatusFilter)) return false;
      return true;
    });

    const statusOptions: { id: string; label: string }[] = [
      { id: "all", label: "All Statuses" },
      { id: "Submitted", label: "Submitted" },
      { id: "Review", label: "In Review" },
      { id: "Approved", label: "Approved" },
      { id: "Paid", label: "Paid" },
      { id: "Rejected", label: "Rejected" },
      { id: "Returned", label: "Returned" },
    ];

    return (
      <div className="space-y-5">
        <PageHeader
          title="Financial Requests"
          description="Create, view, and track financial requests from authorised departments. One reference per request for the full lifecycle."
          icon={FileText}
          actions={
            <PrimaryButton
              onClick={() => handleNavigateTab("create")}
              icon={<Plus className="w-4 h-4" />}
            >
              New Request
            </PrimaryButton>
          }
        />

        <div className="flex flex-wrap items-center gap-4">
          <Field label="Search" hint="Search by reference or payee">
            <input
              value={reqSearch}
              onChange={(e) => setReqSearch(e.target.value)}
              className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
              placeholder="Reference or payee..."
            />
          </Field>
          <Field label="Status">
            <select
              value={reqStatusFilter}
              onChange={(e) => setReqStatusFilter(e.target.value as StatusFilterValue)}
              className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              {statusOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
          <SecondaryButton
            onClick={() => {
              setReqSearch("");
              setReqStatusFilter("all");
            }}
            icon={<RefreshCw className="w-5 h-5" />}
          >
            Reset
          </SecondaryButton>
        </div>

        {filtered.length === 0 ? (
          <EmptyState message="No financial requests match your filters." />
        ) : (
          <div className="space-y-3">
            {filtered.map((req) => {
              const canActOnReq = canAct(req);
              const isOwn = req.requesterId === currentUser.employeeId;
              return (
                <div
                  key={req.id}
                  className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4 text-base"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/40 pb-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="px-3 py-1 rounded-lg font-semibold bg-primary/10 text-primary">
                        {req.formCode}
                      </span>
                      <RefChip>{req.reference}</RefChip>
                      <span className="font-bold text-foreground">{req.formName}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-base font-extrabold text-foreground">
                        {req.currency} {req.amount.toLocaleString()}
                      </span>
                      <StatusBadge status={req.status} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <span className="text-muted-foreground block text-sm">Requester</span>
                      <span className="font-semibold text-foreground text-base">
                        {req.requesterName}
                      </span>
                      <span className="text-sm text-muted-foreground block mt-2">
                        {req.departmentId} • {req.budgetLine}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-sm">Payee</span>
                      <span className="font-semibold text-foreground text-base">{req.payee}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-sm">Created</span>
                      <span className="font-semibold text-foreground text-base">
                        {req.createdAt}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 bg-muted/50 rounded-lg">
                    <span className="font-semibold text-foreground block mb-2 text-sm">
                      Purpose:
                    </span>
                    <p className="text-base text-foreground">{req.purpose}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-border">
                    <div className="flex items-center gap-3 flex-wrap">
                      {canActOnReq && !isOwn && (
                        <SecondaryButton
                          onClick={() =>
                            advanceFinancialRequest(req.id, "Returned", "Returned for correction.")
                          }
                          className="text-base px-4 py-2"
                        >
                          Return
                        </SecondaryButton>
                      )}
                      {canActOnReq && !isOwn && req.status !== "Approved by Executive Director" && (
                        <SecondaryButton
                          onClick={() => advanceFinancialRequest(req.id, "Rejected", "Declined.")}
                          className="text-destructive text-base px-4 py-2 hover:bg-destructive/10"
                        >
                          <Ban className="w-4 h-4" /> Reject
                        </SecondaryButton>
                      )}
                      {!canActOnReq && !isOwn && (
                        <span className="text-base text-muted-foreground italic">
                          Awaiting assigned stage
                        </span>
                      )}
                      {isOwn && (
                        <span className="text-base text-amber-700 font-semibold bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 px-3 py-1 rounded-lg">
                          Awaiting separate reviewer
                        </span>
                      )}
                    </div>
                    <div className="text-base text-muted-foreground">
                      History: {req.approvalHistory.length} steps
                    </div>
                  </div>

                  <div className="pt-1">
                    <FileUploader
                      category={`fin-req:${req.id}`}
                      attachments={attachmentsForCategory(`fin-req:${req.id}`)}
                      onUploaded={attachFile}
                      onRemoved={removeAttachment}
                      label="Supporting documents"
                      compact
                    />
                  </div>

                  <div className="p-3 bg-muted/40 rounded-lg space-y-2">
                    <span className="font-bold text-foreground flex items-center gap-2 text-sm">
                      <Eye className="w-4 h-4" /> Audit Trail
                    </span>
                    {req.approvalHistory.map((step, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 text-muted-foreground text-base"
                      >
                        <span className="font-mono text-primary font-semibold text-base">
                          {step.date}
                        </span>
                        <span className="w-0.5 h-0.5 rounded-full bg-muted-foreground" />
                        <span className="font-semibold text-foreground">{step.actorName}</span>
                        <span className="text-muted-foreground">({step.role}):</span>
                        <span>{step.comments}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  /* ------------------------------------------------------------------ */
  /* Approvals                                                          */
  /* ------------------------------------------------------------------ */
  const renderApprovals = () => {
    const approvable = requests.filter(
      (r) => canAct(r) && r.requesterId !== currentUser.employeeId,
    );

    return (
      <div className="space-y-5">
        <PageHeader
          title="Approvals"
          description="Review requests, approve, reject, or return them according to your assigned financial authority."
          icon={CreditCard}
        />

        {approvable.length === 0 ? (
          <EmptyState
            message="No requests awaiting your action."
            hint="Requests appear here when they reach a stage you are authorised to review."
          />
        ) : (
          <div className="space-y-3">
            {approvable.map((req) => {
              const isOwn = req.requesterId === currentUser.employeeId;
              return (
                <div
                  key={req.id}
                  className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4 text-base"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/40 pb-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="px-3 py-1 rounded-lg font-semibold bg-emerald-50 text-emerald-800">
                        {req.formCode}
                      </span>
                      <RefChip>{req.reference}</RefChip>
                      <span className="font-bold text-foreground">{req.formName}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-base font-extrabold text-foreground">
                        {req.currency} {req.amount.toLocaleString()}
                      </span>
                      <StatusBadge status={req.status} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <span className="text-muted-foreground block text-sm">Requester</span>
                      <span className="font-semibold text-foreground text-base">
                        {req.requesterName}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-sm">Payee</span>
                      <span className="font-semibold text-foreground text-base">{req.payee}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-sm">Budget Line</span>
                      <span className="font-mono text-foreground text-base">{req.budgetLine}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-sm">Current Stage</span>
                      <span className="font-semibold text-foreground text-base">{req.status}</span>
                    </div>
                  </div>

                  <div className="p-4 bg-muted/50 rounded-lg">
                    <span className="font-semibold text-foreground block mb-2 text-sm">
                      Purpose:
                    </span>
                    <p className="text-base text-foreground">{req.purpose}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-border">
                    <div className="flex items-center gap-3 flex-wrap">
                      {req.status === "Submitted to Staff Finance" && canAct(req) && (
                        <PrimaryButton
                          onClick={() =>
                            advanceFinancialRequest(
                              req.id,
                              "Staff Recommended",
                              "Documents verified. Forwarding to Admin Finance.",
                            )
                          }
                          className="text-base px-4 py-2"
                        >
                          Staff Verify → Admin Finance
                        </PrimaryButton>
                      )}
                      {req.status === "Admin Finance Review" && canAct(req) && (
                        <PrimaryButton
                          onClick={() =>
                            advanceFinancialRequest(
                              req.id,
                              "Admin Recommended",
                              "Budget available, quotes verified. Forwarding to Management.",
                            )
                          }
                          className="text-base px-4 py-2"
                        >
                          Admin Endorse → Management
                        </PrimaryButton>
                      )}
                      {req.status === "Management Finance Review" && canAct(req) && (
                        <PrimaryButton
                          onClick={() =>
                            advanceFinancialRequest(
                              req.id,
                              "Management Recommended",
                              "Recommendation to Executive Director submitted.",
                            )
                          }
                          className="text-base px-4 py-2"
                        >
                          Management Recommend → ED
                        </PrimaryButton>
                      )}
                      {req.status === "Awaiting Executive Director Approval" &&
                        canApprovePayments &&
                        !isOwn && (
                          <PrimaryButton
                            onClick={() =>
                              advanceFinancialRequest(
                                req.id,
                                "ED Approved",
                                "Approved under authority matrix.",
                              )
                            }
                            className="bg-emerald-600 hover:bg-emerald-700 text-base px-4 py-2"
                          >
                            <CheckCircle2 className="w-4 h-4" /> Executive Director Approve
                          </PrimaryButton>
                        )}
                      {canAct(req) && !isOwn && req.status !== "Approved by Executive Director" && (
                        <SecondaryButton
                          onClick={() =>
                            advanceFinancialRequest(
                              req.id,
                              "Rejected",
                              "Declined by authorised approver.",
                            )
                          }
                          className="text-destructive text-base px-4 py-2 hover:bg-destructive/10"
                        >
                          <Ban className="w-4 h-4" /> Reject
                        </SecondaryButton>
                      )}
                      {canAct(req) && !isOwn && (
                        <SecondaryButton
                          onClick={() =>
                            advanceFinancialRequest(
                              req.id,
                              "Returned",
                              "Returned for correction or additional information.",
                            )
                          }
                          className="text-base px-4 py-2"
                        >
                          Return for Correction
                        </SecondaryButton>
                      )}
                      {isOwn && (
                        <span className="text-base text-amber-700 font-semibold bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 px-3 py-1 rounded-lg">
                          Awaiting separate reviewer
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-1">
                    <FileUploader
                      category={`fin-req:${req.id}`}
                      attachments={attachmentsForCategory(`fin-req:${req.id}`)}
                      onUploaded={attachFile}
                      onRemoved={removeAttachment}
                      label="Add review evidence"
                      compact
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <InfoCallout tone="info" icon={Info}>
          Approval and payment confirmation are separate steps. Approving a request does not confirm
          payment — payment must be separately disbursed and its outcome recorded in the Payments
          section.
        </InfoCallout>
      </div>
    );
  };

  /* ------------------------------------------------------------------ */
  /* Payments                                                           */
  /* ------------------------------------------------------------------ */
  const renderPayments = () => {
    const readyForPayment = requests.filter(
      (r) => r.status === "Approved by Executive Director" && !r.paymentDetails,
    );
    const paid = requests.filter((r) => r.status === "Paid & Reconciled" && r.paymentDetails);

    return (
      <div className="space-y-5">
        <PageHeader
          title="Payments"
          description="Prepare approved payments, track payment progress, and record confirmed payment outcomes."
          icon={Wallet}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SectionCard
            title="Ready for Disbursement"
            icon={CreditCard}
            description={`${readyForPayment.length} approved request(s) awaiting payment preparation.`}
          >
            {readyForPayment.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground ">
                No payments ready for disbursement.
              </div>
            ) : (
              <div className="space-y-3">
                {readyForPayment.map((req) => (
                  <div key={req.id} className="bg-muted/30 rounded-lg p-3 border border-border ">
                    <div className="flex items-center justify-between mb-2">
                      <RefChip>{req.reference}</RefChip>
                      <span className="font-bold text-foreground">
                        {req.currency} {req.amount.toLocaleString()}
                      </span>
                    </div>
                    <div className="text-muted-foreground text-sm mb-1">
                      Payee: {req.payee} • Method: {req.paymentDetails?.paymentMethod ?? "Pending"}
                    </div>
                    {disburseOpen === req.id ? (
                      <div className="space-y-3">
                        <Field label="Voucher Number">
                          <input
                            value={disburseForm.voucherNo}
                            onChange={(e) =>
                              setDisburseForm({ ...disburseForm, voucherNo: e.target.value })
                            }
                            className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                            placeholder="e.g. PV-2025-001"
                          />
                        </Field>
                        <Field label="Payment Evidence Ref">
                          <input
                            value={disburseForm.evidenceRef}
                            onChange={(e) =>
                              setDisburseForm({ ...disburseForm, evidenceRef: e.target.value })
                            }
                            className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                            placeholder="e.g. EFT-REF-12345"
                          />
                        </Field>
                        <Field label="Payment Method">
                          <select
                            value={disburseForm.paymentMethod}
                            onChange={(e) =>
                              setDisburseForm({
                                ...disburseForm,
                                paymentMethod: e.target.value as PaymentMethod,
                              })
                            }
                            className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                          >
                            <option value="Bank Wire / EFT">Bank Wire / EFT</option>
                            <option value="Cheque">Cheque</option>
                            <option value="Mobile Money">Mobile Money</option>
                            <option value="Petty Cash">Petty Cash</option>
                          </select>
                        </Field>
                        <div className="flex gap-3">
                          <PrimaryButton
                            onClick={() => {
                              disbursePayment(
                                req.id,
                                disburseForm.paymentMethod,
                                disburseForm.voucherNo,
                                disburseForm.evidenceRef,
                              );
                              setDisburseOpen(null);
                              setDisburseForm({
                                paymentMethod: "Bank Wire / EFT",
                                voucherNo: "",
                                evidenceRef: "",
                              });
                            }}
                            className="flex-1 text-base px-5 py-2.5"
                          >
                            Release Payment
                          </PrimaryButton>
                          <SecondaryButton
                            onClick={() => setDisburseOpen(null)}
                            className="text-base px-5 py-2.5"
                          >
                            Cancel
                          </SecondaryButton>
                        </div>
                      </div>
                    ) : (
                      <PrimaryButton
                        onClick={() => {
                          setDisburseOpen(req.id);
                          setDisburseForm({
                            paymentMethod: "Bank Wire / EFT",
                            voucherNo: "",
                            evidenceRef: "",
                          });
                        }}
                        className="w-full text-base px-5 py-2.5"
                        icon={<CreditCard className="w-4 h-4" />}
                      >
                        Prepare Payment
                      </PrimaryButton>
                    )}
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Record Payment Outcome"
            icon={CheckCircle2}
            description="Confirm whether a disbursed payment was received, failed, or requires investigation."
          >
            {paid.length === 0 && readyForPayment.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground ">
                No payments to record outcomes for.
              </div>
            ) : (
              <div className="space-y-3">
                {[...readyForPayment, ...paid].map((req) => {
                  const alreadyRecorded = Boolean(
                    req.paymentDetails && req.status === "Paid & Reconciled",
                  );
                  return (
                    <div key={req.id} className="bg-muted/30 rounded-lg p-3 border border-border ">
                      <div className="flex items-center justify-between mb-2">
                        <RefChip>{req.reference}</RefChip>
                        <span className="font-bold text-foreground">
                          {req.currency} {req.amount.toLocaleString()}
                        </span>
                      </div>
                      <div className="text-muted-foreground text-sm mb-2">
                        {req.paymentDetails?.voucherNo
                          ? `Voucher: ${req.paymentDetails.voucherNo}`
                          : "Not yet disbursed"}
                      </div>
                      {alreadyRecorded ? (
                        <span className="text-sm text-emerald-600 font-semibold">
                          ✓ Payment outcome already recorded
                        </span>
                      ) : req.paymentDetails ? (
                        <div className="space-y-3">
                          <Field label="Outcome">
                            <select
                              value={outcomeForm.outcome}
                              onChange={(e) =>
                                setOutcomeForm({
                                  ...outcomeForm,
                                  outcome: e.target.value as PaymentOutcome,
                                })
                              }
                              className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                            >
                              <option value="confirmed">Confirmed (Paid & Reconciled)</option>
                              <option value="failed">Failed</option>
                              <option value="investigating">Under Investigation</option>
                            </select>
                          </Field>
                          <Field label="Confirmation Reference (optional)">
                            <input
                              value={outcomeForm.confirmationRef}
                              onChange={(e) =>
                                setOutcomeForm({ ...outcomeForm, confirmationRef: e.target.value })
                              }
                              className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                              placeholder="Bank confirmation / transaction ref"
                            />
                          </Field>
                          <Field label="Notes (optional)">
                            <textarea
                              value={outcomeForm.notes}
                              onChange={(e) =>
                                setOutcomeForm({ ...outcomeForm, notes: e.target.value })
                              }
                              rows={3}
                              className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                              placeholder="Any payment confirmation details..."
                            />
                          </Field>
                          <div className="flex gap-3">
                            <PrimaryButton
                              onClick={() => {
                                recordPaymentOutcome(
                                  req.id,
                                  outcomeForm.outcome,
                                  outcomeForm.confirmationRef || undefined,
                                  outcomeForm.notes || undefined,
                                );
                                setOutcomeOpen(null);
                                setOutcomeForm({
                                  outcome: "confirmed",
                                  confirmationRef: "",
                                  notes: "",
                                });
                              }}
                              className="flex-1 text-base px-5 py-2.5"
                              disabled={outcomeOpen !== req.id}
                            >
                              Record Outcome
                            </PrimaryButton>
                            <SecondaryButton
                              onClick={() => setOutcomeOpen(null)}
                              className="text-base px-5 py-2.5"
                            >
                              Cancel
                            </SecondaryButton>
                          </div>
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground italic">
                          Payment must be disbursed before outcome can be recorded.
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>

        <InfoCallout tone="info" icon={Info}>
          Duplicate payment recording is prevented — the same reference cannot be paid twice. Once a
          payment outcome is recorded, the request status is updated and the requester sees the
          updated status on their dashboard.
        </InfoCallout>
      </div>
    );
  };

  /* ------------------------------------------------------------------ */
  /* Records                                                            */
  /* ------------------------------------------------------------------ */
  const renderRecords = () => {
    const withPayments = requests.filter((r) => Boolean(r.paymentDetails));
    const allWithHistory = requests.filter((r) => r.approvalHistory.length > 0);

    return (
      <div className="space-y-5">
        <PageHeader
          title="Financial Records"
          description="Transaction history, supporting documents, payment references, and financial reports."
          icon={Banknote}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Total Transactions"
            value={requests.length}
            icon={FileText}
            tone="neutral"
          />
          <StatCard
            label="Paid & Reconciled"
            value={withPayments.length}
            icon={CheckCircle2}
            tone="positive"
          />
          <StatCard
            label="Total Disbursed"
            value={withPayments.reduce((sum, r) => sum + r.amount, 0).toLocaleString()}
            hint={requests.length > 0 ? `${requests[0]!.currency}` : ""}
            icon={Wallet}
            tone="positive"
          />
        </div>

        <SectionCard
          title="Transaction History"
          icon={Clock}
          description="All financial requests with payment details, voucher numbers, and evidence references."
        >
          {withPayments.length === 0 ? (
            <EmptyState message="No completed payment transactions yet." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-base">
                <thead className="bg-muted text-muted-foreground uppercase text-sm">
                  <tr>
                    <th className="p-4">Reference</th>
                    <th className="p-4">Payee</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Voucher No</th>
                    <th className="p-4">Method</th>
                    <th className="p-4">Processed By</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Evidence Ref</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {withPayments.map((r) => (
                    <tr key={r.id} className="hover:bg-muted/30">
                      <td className="p-4 font-mono font-bold">{r.reference}</td>
                      <td className="p-4 text-base">{r.payee}</td>
                      <td className="p-4 font-semibold text-base">
                        {r.currency} {r.amount.toLocaleString()}
                      </td>
                      <td className="p-4 font-mono text-base">{r.paymentDetails!.voucherNo}</td>
                      <td className="p-4 text-base">{r.paymentDetails!.paymentMethod}</td>
                      <td className="p-4 text-base">{r.paymentDetails!.processedBy}</td>
                      <td className="p-4 font-mono text-base">{r.paymentDetails!.processedDate}</td>
                      <td className="p-4 font-mono text-base">
                        {r.paymentDetails!.paymentEvidenceRef}
                      </td>
                      <td className="p-4">
                        <StatusBadge status={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="All Requests with Approval History"
          icon={FileText}
          description="Complete audit trail for every financial request, including returns, rejections, and approvals."
        >
          {allWithHistory.length === 0 ? (
            <EmptyState message="No requests with approval history yet." />
          ) : (
            <div className="space-y-3">
              {allWithHistory.map((r) => (
                <div key={r.id} className="bg-card border border-border rounded-xl p-4 text-base">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <RefChip>{r.reference}</RefChip>
                      <span className="font-bold text-foreground">{r.payee}</span>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                  <div className="text-sm text-muted-foreground mb-3">
                    {r.currency} {r.amount.toLocaleString()} • {r.requesterName} • {r.createdAt}
                  </div>
                  <div className="space-y-2">
                    {r.approvalHistory.map((step, idx) => (
                      <div key={idx} className="flex items-center gap-3 text-base">
                        <span className="font-mono text-primary font-semibold text-base">
                          {step.date}
                        </span>
                        <span className="w-0.5 h-0.5 rounded-full bg-muted-foreground" />
                        <span className="font-semibold text-sm">{step.actorName}</span>
                        <span className="text-muted-foreground text-sm">({step.role}):</span>
                        <span className="text-base">{step.comments}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    );
  };

  /* ------------------------------------------------------------------ */
  /* Create Request Page (Dedicated Full Page, Scrollable)              */
  /* ------------------------------------------------------------------ */
  const renderCreatePage = () => {
    return (
      <div className="space-y-6 pb-12 animate-in fade-in-50 duration-200">
        <div className="flex items-center gap-3 pb-2 border-b border-border">
          <button
            onClick={() => handleNavigateTab("requests")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Financial Requests
          </button>
          <div className="h-4 w-px bg-border" />
          <span className="text-sm text-muted-foreground">
            Finance Operations / New Financial Request
          </span>
        </div>

        <PageHeader
          title="New Financial Request"
          description="Complete and submit a new financial expenditure request. One persistent reference is assigned across review, approval, disbursement, and audit."
          icon={FileText}
        />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (
              !createForm.payee.trim() ||
              !createForm.purpose.trim() ||
              !createForm.budgetLine.trim() ||
              createForm.amount <= 0
            ) {
              toast.error(
                "Please fill in all required fields (Amount, Payee, Purpose, Budget Line).",
              );
              return;
            }
            submitFinancialRequest({
              formCode: createForm.formCode,
              formName: createForm.formName,
              amount: createForm.amount,
              currency: createForm.currency as "USD" | "KES" | "EUR" | "GBP" | "MWK",
              payee: createForm.payee,
              purpose: createForm.purpose,
              budgetLine: createForm.budgetLine,
              ...(createForm.projectOrGrantId
                ? { projectOrGrantId: createForm.projectOrGrantId }
                : {}),
            });
            toast.success("Financial request submitted successfully.");
            handleNavigateTab("requests");
            setCreateForm({
              formCode: "F01",
              formName: "Financial Request and Approval",
              amount: 0,
              currency: "MWK",
              payee: "",
              purpose: "",
              budgetLine: "",
              projectOrGrantId: "",
            });
          }}
          className="space-y-6 max-w-4xl"
        >
          <SectionCard
            title="1. Requisition Code & Classification"
            description="Select the official financial form code governing this requisition."
            icon={FileText}
          >
            <div className="space-y-4">
              <Field
                label="Form Code"
                required
                hint="Determines the workflow governance, limits, and documentation rules"
              >
                <select
                  value={createForm.formCode}
                  onChange={(e) => {
                    const code = e.target.value as FormCode;
                    const names: Record<FormCode, string> = {
                      F01: "Financial Request and Approval",
                      F04: "Budget Adjustment and Reallocation",
                      F05: "Staff/Volunteer Expense Reimbursement",
                      F06: "Cash Advance Request and Retirement",
                      F07: "Emergency Expenditure Authorization",
                    };
                    setCreateForm({
                      ...createForm,
                      formCode: code,
                      formName: names[code] || "Financial Request",
                    });
                  }}
                  className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                >
                  <option value="F01">
                    F01 — Financial Request and Approval (Standard Expenditure)
                  </option>
                  <option value="F04">F04 — Budget Adjustment and Reallocation</option>
                  <option value="F05">F05 — Staff/Volunteer Expense Reimbursement</option>
                  <option value="F06">F06 — Cash Advance Request and Retirement</option>
                  <option value="F07">F07 — Emergency Expenditure Authorization</option>
                </select>
              </Field>

              <div className="p-3.5 rounded-lg bg-muted/40 border border-border text-xs text-muted-foreground leading-relaxed">
                {createForm.formCode === "F01" && (
                  <span>
                    <strong>F01 Standard:</strong> Used for routine procurement, vendor invoices,
                    operational purchases, and contracted services.
                  </span>
                )}
                {createForm.formCode === "F04" && (
                  <span>
                    <strong>F04 Budget Adjustment:</strong> Used to request reallocations between
                    established budget lines within approved limits.
                  </span>
                )}
                {createForm.formCode === "F05" && (
                  <span>
                    <strong>F05 Expense Reimbursement:</strong> Claim for operational expenses
                    incurred on behalf of Edunite2Serve. Must attach all receipts.
                  </span>
                )}
                {createForm.formCode === "F06" && (
                  <span>
                    <strong>F06 Cash Advance:</strong> Advance for field activities, travel, or per
                    diem with requirement to retire unspent funds within 7 days.
                  </span>
                )}
                {createForm.formCode === "F07" && (
                  <span>
                    <strong>F07 Emergency:</strong> Expedited authorization for unforeseen critical
                    humanitarian or operational emergencies.
                  </span>
                )}
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="2. Financial Details & Allocation"
            description="Specify the transaction amount, currency, and accounting allocation."
            icon={CreditCard}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Amount" required hint="Numerical value only">
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  value={createForm.amount || ""}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, amount: Number(e.target.value) || 0 })
                  }
                  className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                  placeholder="0.00"
                  required
                />
              </Field>

              <Field label="Currency" required hint="Select operating currency">
                <select
                  value={createForm.currency}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      currency: e.target.value as FinancialRequest["currency"],
                    })
                  }
                  className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                >
                  <option value="MWK">MWK — Malawian Kwacha</option>
                  <option value="USD">USD — US Dollar</option>
                  <option value="KES">KES — Kenyan Shilling</option>
                  <option value="EUR">EUR — Euro</option>
                  <option value="GBP">GBP — British Pound</option>
                </select>
              </Field>

              <Field
                label="Payee / Beneficiary"
                required
                hint="Supplier, vendor, or staff recipient name"
              >
                <input
                  value={createForm.payee}
                  onChange={(e) => setCreateForm({ ...createForm, payee: e.target.value })}
                  className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                  placeholder="e.g. Acme Supplies Ltd or Staff Name"
                  required
                />
              </Field>

              <Field label="Budget Line" required hint="Grant code + ledger line (e.g. BL-ADM-101)">
                <input
                  value={createForm.budgetLine}
                  onChange={(e) => setCreateForm({ ...createForm, budgetLine: e.target.value })}
                  className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                  placeholder="e.g. BL-OPS-204"
                  required
                />
              </Field>

              <div className="sm:col-span-2">
                <Field
                  label="Project / Grant ID (optional)"
                  hint="Reference to designated fund or project grant"
                >
                  <input
                    value={createForm.projectOrGrantId}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, projectOrGrantId: e.target.value })
                    }
                    className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder="e.g. GRT-2025-001"
                  />
                </Field>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="3. Purpose & Justification"
            description="Detail the operational need, justification, and expected deliverables."
            icon={FileText}
          >
            <Field
              label="Purpose Description"
              required
              hint="Be specific about items, quantities, or activities being funded"
            >
              <textarea
                value={createForm.purpose}
                onChange={(e) => setCreateForm({ ...createForm, purpose: e.target.value })}
                rows={5}
                className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                placeholder="Provide a clear breakdown of the purpose, justification, and deliverables..."
                required
              />
            </Field>
          </SectionCard>

          <SectionCard
            title="4. Supporting Documentation"
            description="Attach relevant quotations, pro-forma invoices, receipts, or approval memos."
            icon={Upload}
          >
            <FileUploader
              category="FINANCIAL_REQUEST"
              attachments={attachmentsForCategory("FINANCIAL_REQUEST")}
              onUploaded={(att) => {
                attachFile(att);
                toast.success(`Attached "${att.name}".`);
              }}
              onRemoved={(id) => {
                removeAttachment(id);
                toast.info("Attachment removed.");
              }}
            />
          </SectionCard>

          <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-border">
            <SecondaryButton
              type="button"
              onClick={() => handleNavigateTab("requests")}
              className="w-full sm:w-auto text-base px-6 py-2.5"
            >
              Cancel & Return
            </SecondaryButton>
            <PrimaryButton
              type="submit"
              className="w-full sm:w-auto text-base px-6 py-2.5"
              icon={<Plus className="w-4 h-4" />}
            >
              Submit Financial Request
            </PrimaryButton>
          </div>
        </form>
      </div>
    );
  };

  /* ------------------------------------------------------------------ */
  /* Create Request Modal (Fallback Scrollable Dialog)                  */
  /* ------------------------------------------------------------------ */
  const renderCreateModal = () => {
    if (!createOpen) return null;

    return (
      <div className="fixed inset-0 bg-background/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 z-50 overflow-y-auto">
        <div className="bg-card border border-border rounded-2xl p-6 max-w-2xl w-full shadow-xl space-y-6 max-h-[90vh] overflow-y-auto my-auto relative">
          <div className="flex items-start gap-3">
            <Plus className="w-6 h-6 text-primary shrink-0" />
            <div>
              <h4 className="font-bold text-foreground text-xl tracking-tight">
                New Financial Request
              </h4>
              <p className="text-sm text-muted-foreground mt-1">
                One reference is assigned per request and retained throughout its lifecycle — from
                submission through approval, payment, and records.
              </p>
            </div>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitFinancialRequest({
                formCode: createForm.formCode,
                formName: createForm.formName,
                amount: createForm.amount,
                currency: createForm.currency as "USD" | "KES" | "EUR" | "GBP" | "MWK",
                payee: createForm.payee,
                purpose: createForm.purpose,
                budgetLine: createForm.budgetLine,
                ...(createForm.projectOrGrantId
                  ? { projectOrGrantId: createForm.projectOrGrantId }
                  : {}),
              });
              setCreateOpen(false);
              setCreateForm({
                formCode: "F01",
                formName: "Financial Request and Approval",
                amount: 0,
                currency: "MWK",
                payee: "",
                purpose: "",
                budgetLine: "",
                projectOrGrantId: "",
              });
            }}
            className="space-y-5"
          >
            <Field label="Form Code" required>
              <select
                value={createForm.formCode}
                onChange={(e) =>
                  setCreateForm({ ...createForm, formCode: e.target.value as FormCode })
                }
                className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="F01">F01 — Financial Request and Approval</option>
                <option value="F04">F04 — Budget Adjustment and Reallocation</option>
                <option value="F05">F05 — Staff/Volunteer Expense Reimbursement</option>
                <option value="F06">F06 — Cash Advance Request and Retirement</option>
                <option value="F07">F07 — Emergency Expenditure Authorization</option>
              </select>
            </Field>
            <Field label="Amount" required hint="Currency: MWK, USD, KES, EUR, or GBP">
              <input
                type="number"
                value={createForm.amount}
                onChange={(e) =>
                  setCreateForm({ ...createForm, amount: Number(e.target.value) || 0 })
                }
                className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                placeholder="0"
              />
            </Field>
            <Field label="Payee" required>
              <input
                value={createForm.payee}
                onChange={(e) => setCreateForm({ ...createForm, payee: e.target.value })}
                className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                placeholder="Supplier or staff member name"
              />
            </Field>
            <Field label="Purpose" required>
              <textarea
                value={createForm.purpose}
                onChange={(e) => setCreateForm({ ...createForm, purpose: e.target.value })}
                rows={4}
                className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </Field>
            <Field label="Budget Line" required hint="Grant code + ledger line">
              <input
                value={createForm.budgetLine}
                onChange={(e) => setCreateForm({ ...createForm, budgetLine: e.target.value })}
                className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                placeholder="e.g. BL-ADM-101"
              />
            </Field>
            <Field label="Project / Grant ID (optional)">
              <input
                value={createForm.projectOrGrantId}
                onChange={(e) => setCreateForm({ ...createForm, projectOrGrantId: e.target.value })}
                className="w-full text-base p-3 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary focus:border-transparent"
                placeholder="e.g. GRT-2025-001"
              />
            </Field>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <SecondaryButton
                onClick={() => setCreateOpen(false)}
                className="text-base px-5 py-2.5"
              >
                Cancel
              </SecondaryButton>
              <PrimaryButton type="submit" className="text-base px-5 py-2.5">
                Submit Request
              </PrimaryButton>
            </div>
          </form>
          <button
            onClick={() => setCreateOpen(false)}
            className="absolute top-6 right-6 p-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {activeTab !== "create" && (
        <div className="flex flex-wrap justify-center gap-2 border-b border-border pb-4">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => handleNavigateTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all font-medium text-base ${
                activeTab === t.id
                  ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`}
            >
              <t.icon className="w-4 h-4" />
              <span className="font-semibold">{t.label}</span>
            </button>
          ))}
        </div>
      )}

      {activeTab === "overview" && renderOverview()}
      {activeTab === "requests" && renderRequests()}
      {activeTab === "approvals" && renderApprovals()}
      {activeTab === "payments" && renderPayments()}
      {activeTab === "records" && renderRecords()}
      {activeTab === "create" && renderCreatePage()}

      {renderCreateModal()}
    </div>
  );
}

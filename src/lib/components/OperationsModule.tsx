import React, { useState } from "react";
import { useIMS } from "../ims-context";
import { ShoppingCart, FolderKanban, Server } from "lucide-react";
import { ProcurementRequisition, ProjectGrant, AssetRecord } from "../ims-types";
import {
  PageHeader,
  SectionCard,
  SubTabs,
  StatCard,
  StatusBadge,
  Field,
  PrimaryButton,
  EmptyState,
  InfoCallout,
  RefChip,
} from "./ui-primitives";
import type { LegalEntityId } from "../types/master-workflow";
import { Heart, FileCheck2, Send, ClipboardCheck, Scale } from "lucide-react";
import { RequisitionsF08Tab } from "./workflow/procurement/RequisitionsF08Tab";
import { SuppliersF09Tab } from "./workflow/procurement/SuppliersF09Tab";
import { SourcingAndCOITab } from "./workflow/procurement/SourcingAndCOITab";
import { InspectionAndInvoiceTab } from "./workflow/procurement/InspectionAndInvoiceTab";
import { DonationsF20F26Tab } from "./workflow/grants/DonationsF20F26Tab";
import { GrantSetupF21Tab } from "./workflow/grants/GrantSetupF21Tab";
import { DisbursementsAndPartnerPortalTab } from "./workflow/grants/DisbursementsAndPartnerPortalTab";
import { MonitoringAndTimesheetsTab } from "./workflow/grants/MonitoringAndTimesheetsTab";
import { ReconciliationsAndCloseoutTab } from "./workflow/grants/ReconciliationsAndCloseoutTab";

import { AssetsFlowView } from "./workflow/assets/AssetsFlowView";

import { Truck } from "lucide-react";
import { OperationsWorkspace } from "./operations/OperationsWorkspace";

type Section = "operations" | "procurement" | "grants-assets";
type ProcSubTab = "f08" | "f09" | "sourcing" | "f11-invoice" | "legacy";
type GrantsSubTab =
  | "assets-flow"
  | "donations"
  | "setup"
  | "disbursements"
  | "monitoring-timesheets"
  | "recons-closeout"
  | "projects-assets";

export function OperationsModule({
  defaultSection,
  selectedEntity = "ALL",
}: {
  defaultSection: Section;
  selectedEntity?: LegalEntityId | "ALL";
}) {
  const { state, submitProcurement } = useIMS();
  const [section, setSection] = useState<Section>(defaultSection);
  const [procSubTab, setProcSubTab] = useState<ProcSubTab>("f08");
  const [grantsSubTab, setGrantsSubTab] = useState<GrantsSubTab>("assets-flow");

  const [prcTitle, setPrcTitle] = useState("");
  const [prcCost, setPrcCost] = useState(500);
  const [prcQuotes, setPrcQuotes] = useState(3);
  const [prcVendor, setPrcVendor] = useState("");

  const inputCls =
    "w-full text-xs p-2 rounded border border-input bg-background focus:ring-1 focus:ring-ring focus:outline-none";

  const handlePrcSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prcTitle.trim()) return;
    submitProcurement({
      title: prcTitle,
      estimatedCost: Number(prcCost),
      currency: "USD",
      quotationsReceived: Number(prcQuotes),
      ...(prcVendor ? { vendorSelected: prcVendor } : {}),
    });
    setPrcTitle("");
    setPrcVendor("");
  };

  const openRequisitions = state.procurementRequisitions.filter(
    (p: ProcurementRequisition) => !p.status.includes("Archived"),
  ).length;
  const activeProjects = state.projects.length;
  const assets = state.assets.length;

  const tabs: { id: Section; label: string }[] = [
    { id: "operations", label: "Operations Workspace" },
    { id: "procurement", label: "Procurement & Tenders" },
    { id: "grants-assets", label: "Grants & Asset Register" },
  ];

  if (section === "operations") {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Operations Management"
          description="Assets, inventory, procurement, suppliers, transport, meetings, policies and contracts."
          icon={Truck}
        />
        <SubTabs tabs={tabs} active={section} onChange={(t) => setSection(t as Section)} />
        <OperationsWorkspace />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={section === "procurement" ? "Procurement Management" : "Projects, Grants & Assets"}
        description={
          section === "procurement"
            ? "Manage requisitions, suppliers, and purchase orders."
            : "Manage grants, budgets, disbursements, and fixed assets."
        }
        icon={section === "procurement" ? ShoppingCart : FolderKanban}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {section === "procurement" ? (
          <>
            <StatCard
              label="Open Requisitions"
              value={openRequisitions}
              icon={ShoppingCart}
              tone="review"
            />
            <StatCard
              label="Pending Quotes"
              value={
                state.procurementRequisitions.filter((p) => p.status === "Budget Check").length
              }
              icon={ShoppingCart}
              tone="pending"
            />
            <StatCard
              label="Active Tenders"
              value={state.procurementRequisitions.length}
              icon={ShoppingCart}
              tone="neutral"
            />
          </>
        ) : (
          <>
            <StatCard
              label="Active Projects"
              value={activeProjects}
              icon={FolderKanban}
              tone="neutral"
            />
            <StatCard label="Registered Assets" value={assets} icon={Server} tone="neutral" />
            <StatCard
              label="Total Grant Value"
              value={`$${state.projects.reduce((a, p) => a + p.totalGrant, 0).toLocaleString()}`}
              icon={FolderKanban}
              tone="positive"
            />
          </>
        )}
      </div>

      <SubTabs tabs={tabs} active={section} onChange={(t) => setSection(t as Section)} />

      {section === "procurement" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 border-b border-border pb-2 text-xs font-semibold">
            {(
              [
                { id: "f08", label: "F08 Requisitions" },
                { id: "f09", label: "F09 Suppliers" },
                { id: "sourcing", label: "F10/F12/F13 Sourcing & COI" },
                { id: "f11-invoice", label: "F11 & Invoice Match" },
                { id: "legacy", label: "Legacy Register" },
              ] as { id: ProcSubTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setProcSubTab(t.id)}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  procSubTab === t.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:bg-muted"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {procSubTab === "f08" && <RequisitionsF08Tab selectedEntity={selectedEntity} />}
          {procSubTab === "f09" && <SuppliersF09Tab selectedEntity={selectedEntity} />}
          {procSubTab === "sourcing" && (
            <SourcingAndCOITab selectedEntity={selectedEntity} activeSubSection="f10" />
          )}
          {procSubTab === "f11-invoice" && (
            <InspectionAndInvoiceTab selectedEntity={selectedEntity} activeSubSection="f11" />
          )}

          {procSubTab === "legacy" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <SectionCard
                title="New Purchase Requisition"
                description="F08 / PRC-01 · procurement workflow entry"
                icon={ShoppingCart}
                bodyClassName="space-y-3"
              >
                <form onSubmit={handlePrcSubmit} className="space-y-3">
                  <Field label="Item / Service Description" required>
                    <input
                      type="text"
                      value={prcTitle}
                      onChange={(e) => setPrcTitle(e.target.value)}
                      placeholder="e.g. 500 Student Curriculum Workbooks"
                      className={inputCls}
                      required
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Estimated Cost (USD)" required>
                      <input
                        type="number"
                        min={1}
                        value={prcCost}
                        onChange={(e) => setPrcCost(Number(e.target.value))}
                        className={inputCls}
                        required
                      />
                    </Field>
                    <Field label="Quotes Collected" required>
                      <input
                        type="number"
                        min={1}
                        value={prcQuotes}
                        onChange={(e) => setPrcQuotes(Number(e.target.value))}
                        className={inputCls}
                        required
                      />
                    </Field>
                  </div>
                  <Field label="Recommended Vendor">
                    <input
                      type="text"
                      value={prcVendor}
                      onChange={(e) => setPrcVendor(e.target.value)}
                      placeholder="e.g. Amani Learning Supplies Ltd"
                      className={inputCls}
                    />
                  </Field>
                  <InfoCallout tone="warning" icon={ShoppingCart}>
                    Procurements over the configured threshold require independent supplier
                    quotations and a conflict-of-interest sign-off.
                  </InfoCallout>
                  <PrimaryButton type="submit" className="w-full">
                    Create Procurement Requisition
                  </PrimaryButton>
                </form>
              </SectionCard>

              <div className="lg:col-span-2">
                <SectionCard
                  title="Active Tenders & Sourcing Register"
                  description="All submitted requisitions and their stage"
                  bodyClassName="space-y-3"
                >
                  {state.procurementRequisitions.length === 0 ? (
                    <EmptyState message="No procurement requisitions." />
                  ) : (
                    state.procurementRequisitions.map((p: ProcurementRequisition) => (
                      <div
                        key={p.id}
                        className="p-4 rounded-lg border border-border bg-card space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <RefChip>{p.reference}</RefChip>
                          <StatusBadge status={p.status} />
                        </div>
                        <h4 className="font-bold text-foreground text-sm">{p.title}</h4>
                        <div className="text-muted-foreground">
                          Estimated cost:{" "}
                          <span className="font-semibold text-foreground">
                            {p.currency} {p.estimatedCost.toLocaleString()}
                          </span>{" "}
                          · Department: {p.department}
                        </div>
                        <div className="text-muted-foreground text-[11px]">
                          Quotes: {p.quotationsReceived} registered · Vendor:{" "}
                          {p.vendorSelected ?? "Under comparison"} · COI declared: Yes
                        </div>
                      </div>
                    ))
                  )}
                </SectionCard>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 border-b border-border pb-2 text-xs font-semibold">
            {(
              [
                { id: "assets-flow", label: "Assets (F27, F28, F29, F40)", icon: Server },
                { id: "donations", label: "Donations (F20, F26)", icon: Heart },
                { id: "setup", label: "Grant Setup (F21)", icon: FileCheck2 },
                { id: "disbursements", label: "Disbursements & Partner (F22, F23)", icon: Send },
                {
                  id: "monitoring-timesheets",
                  label: "Monitoring & Timesheets (F24, F44, F30)",
                  icon: ClipboardCheck,
                },
                {
                  id: "recons-closeout",
                  label: "Reconciliations & Closeout (F37, F48, F25)",
                  icon: Scale,
                },
                { id: "projects-assets", label: "Projects & Legacy Register", icon: FolderKanban },
              ] as { id: GrantsSubTab; label: string; icon: typeof Heart }[]
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setGrantsSubTab(t.id)}
                className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                  grantsSubTab === t.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:bg-muted"
                }`}
              >
                <t.icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            ))}
          </div>

          {grantsSubTab === "assets-flow" && <AssetsFlowView selectedEntity={selectedEntity} />}
          {grantsSubTab === "donations" && <DonationsF20F26Tab selectedEntity={selectedEntity} />}
          {grantsSubTab === "setup" && <GrantSetupF21Tab selectedEntity={selectedEntity} />}
          {grantsSubTab === "disbursements" && (
            <DisbursementsAndPartnerPortalTab selectedEntity={selectedEntity} />
          )}
          {grantsSubTab === "monitoring-timesheets" && (
            <MonitoringAndTimesheetsTab selectedEntity={selectedEntity} />
          )}
          {grantsSubTab === "recons-closeout" && (
            <ReconciliationsAndCloseoutTab selectedEntity={selectedEntity} />
          )}

          {grantsSubTab === "projects-assets" && (
            <div className="space-y-5">
              <SectionCard
                title="Active Projects & Restricted Donor Grants"
                description="Donor-restricted funds, budgets, disbursements and partner monitoring"
                icon={FolderKanban}
                bodyClassName="grid grid-cols-1 md:grid-cols-2 gap-3"
              >
                {state.projects.map((proj: ProjectGrant) => (
                  <div
                    key={proj.id}
                    className="p-4 rounded-lg border border-border bg-card space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <RefChip>{proj.code}</RefChip>
                      <StatusBadge status={proj.status} />
                    </div>
                    <h4 className="font-bold text-foreground text-sm">{proj.title}</h4>
                    <div className="text-muted-foreground">
                      Donor: {proj.donor} · Lead: {proj.managerName}
                    </div>
                    <div className="grid grid-cols-3 gap-2 py-2 border-y border-border text-center">
                      <div>
                        <div className="font-bold text-foreground">
                          ${proj.totalGrant.toLocaleString()}
                        </div>
                        <div className="text-[10px] text-muted-foreground">Award</div>
                      </div>
                      <div>
                        <div className="font-bold text-emerald-600">
                          ${proj.disbursedAmount.toLocaleString()}
                        </div>
                        <div className="text-[10px] text-muted-foreground">Disbursed</div>
                      </div>
                      <div>
                        <div className="font-bold text-primary">
                          ${proj.spentAmount.toLocaleString()}
                        </div>
                        <div className="text-[10px] text-muted-foreground">Accounted</div>
                      </div>
                    </div>
                    <div className="text-[11px] text-muted-foreground italic">
                      {proj.restrictedFundsNotes}
                    </div>
                  </div>
                ))}
              </SectionCard>

              <SectionCard
                title="Fixed Asset Register"
                description="F27–F29 · registration, assignment, condition and custodian"
                icon={Server}
                bodyClassName="grid grid-cols-1 md:grid-cols-3 gap-3"
              >
                {state.assets.map((ast: AssetRecord) => (
                  <div
                    key={ast.id}
                    className="p-4 rounded-lg border border-border bg-card space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <RefChip>{ast.assetTag}</RefChip>
                      <StatusBadge status={ast.condition} />
                    </div>
                    <h4 className="font-bold text-foreground">{ast.description}</h4>
                    <div className="text-muted-foreground">
                      Category: {ast.category} · Cost: ${ast.purchaseValue.toLocaleString()}
                    </div>
                    <div className="text-muted-foreground">
                      Custodian:{" "}
                      <span className="font-semibold text-foreground">
                        {ast.assignedEmployeeName}
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Location: {ast.location}
                    </div>
                  </div>
                ))}
              </SectionCard>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

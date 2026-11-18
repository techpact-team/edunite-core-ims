import React, { useState } from "react";
import {
  GitFork,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  FileCheck,
  AlertTriangle,
  Info,
} from "lucide-react";

export function SuperAdminWorkflowTab() {
  const [selectedWorkflow, setSelectedWorkflow] = useState<string>("W01");

  const workflows = [
    {
      id: "W01",
      title: "W01 — Learner Journey & Enrollment",
      category: "VLC & Recruitment",
      steps: [
        {
          role: "Bridget Chibambo (D28)",
          action: "Captures recruitment application",
          status: "Active",
        },
        {
          role: "John Chepe (D30)",
          action: "Reviews shared recruitment pipeline",
          status: "Active",
        },
        {
          role: "VLC Authority",
          action: "Records idempotent enrollment decision",
          status: "Active",
        },
        {
          role: "Jane Meja (D26)",
          action: "Coordinates learner onboarding case",
          status: "Active",
        },
        {
          role: "Technical Referral",
          action: "Routes issues to Tonneck Makhongo (D23)",
          status: "Active",
        },
        {
          role: "MEAL Handover",
          action: "Validated figures reach Harry Soko (D19)",
          status: "Active",
        },
      ],
      description:
        "Application capture to enrollment decision to engagement onboarding. Anti-duplicate learner logic enforced.",
    },
    {
      id: "W02",
      title: "W02 — FARM STEW Community Delivery",
      category: "FARM STEW & MEAL",
      steps: [
        {
          role: "Peter Kaniye / Dr. Mwale (D12/D13)",
          action: "Submits regional activity report",
          status: "Active",
        },
        { role: "Grey Sagawa (D14)", action: "Executes capacity building work", status: "Active" },
        {
          role: "Bertha Malonda (D11)",
          action: "Reviews national programme progress",
          status: "Active",
        },
        {
          role: "Mollen Sinthani (D15)",
          action: "Validates data completeness & queries",
          status: "Active",
        },
        {
          role: "Harry Soko (D19)",
          action: "Consolidates verified MEAL indicators",
          status: "Active",
        },
      ],
      description:
        "Community programme tracking from regional coordinators through technical review to MEAL reporting.",
    },
    {
      id: "W03",
      title: "W03 — Content Production & Localization",
      category: "FARM STEW & Edunite",
      steps: [
        {
          role: "Emmanuel Mkombezi (D18)",
          action: "Drafts podcast episode or content brief",
          status: "Active",
        },
        {
          role: "Anton Salijen (D32)",
          action: "Designs linked graphics & media assets",
          status: "Active",
        },
        {
          role: "Aubrey Misolo (D29)",
          action: "Translates & localizes into target languages",
          status: "Active",
        },
        {
          role: "John / Lusungu (D30/D31)",
          action: "Executes marketing & release pipeline",
          status: "Active",
        },
      ],
      description:
        "Multi-disciplinary content creation. Design and translation handoffs with version-locked source briefs.",
    },
    {
      id: "W04",
      title: "W04 — Enterprise & Afripads Orders",
      category: "Edunite2serve Enterprise",
      steps: [
        {
          role: "Chrissy Gondwe (D10)",
          action: "Captures customer order / request",
          status: "Active",
        },
        {
          role: "Arnold Banda (D09)",
          action: "Coordinates Afripads operations & stock",
          status: "Active",
        },
        {
          role: "Wezie Basikolo (D08)",
          action: "Manages delivery & fulfilment logistics",
          status: "Active",
        },
        {
          role: "Zinenani Chirwa (D07)",
          action: "Reviews enterprise overview & revenue",
          status: "Active",
        },
      ],
      description:
        "Enterprise order fulfillment with separate fulfillment and financial statuses to prevent premature revenue recognition.",
    },
    {
      id: "W05",
      title: "W05 — Financial Request & Payment",
      category: "Finance & Admin",
      steps: [
        {
          role: "Requesting Staff",
          action: "Submits request with linked work item",
          status: "Active",
        },
        {
          role: "Alex Kamwendo (D05)",
          action: "Performs completeness & document check",
          status: "Active",
        },
        { role: "Yankho Chimala (D04)", action: "Reviews and endorses request", status: "Active" },
        {
          role: "Authorized Approver",
          action: "Grants business approval per matrix",
          status: "Active",
        },
        {
          role: "Payment Releaser",
          action: "Records external payment evidence reference",
          status: "Active",
        },
      ],
      description:
        "Four-eye separation of duties. Preparer, reviewer, approver, and payment recorder must be distinct individuals.",
    },
    {
      id: "W06",
      title: "W06 — Leave Request & Approval",
      category: "Human Resources",
      steps: [
        { role: "Employee", action: "Submits leave dates and category note", status: "Active" },
        {
          role: "Configured Supervisor",
          action: "Reviews coverage and operational impact",
          status: "Active",
        },
        {
          role: "HR / Operations",
          action: "Verifies leave entitlement & balance rules",
          status: "Active",
        },
        { role: "Records Update", action: "Updates official leave register", status: "Active" },
      ],
      description:
        "Automated leave tracking with medical privacy safeguards. Absence does not disclose confidential health details.",
    },
  ];

  const currentWf = workflows.find((w) => w.id === selectedWorkflow) ?? workflows[0]!;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-foreground text-base flex items-center gap-2">
            <GitFork className="w-4 h-4 text-emerald-500" />
            EMIS Workflow Engine & Handoff Management
          </h3>
          <p className="text-sm text-muted-foreground mt-0.5">
            Supervision and monitoring of core organizational workflows (W01–W08).
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
          6 Core Workflows Active
        </span>
      </div>

      {/* Workflow Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {workflows.map((wf) => {
          const active = wf.id === selectedWorkflow;
          return (
            <button
              key={wf.id}
              onClick={() => setSelectedWorkflow(wf.id)}
              className={`p-4 rounded-xl border text-left transition-all ${
                active
                  ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 shadow-xs"
                  : "border-border bg-card hover:border-emerald-400"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {wf.id}
                </span>
                <span className="text-[11px] text-muted-foreground">{wf.category}</span>
              </div>
              <div className="mt-1 font-semibold text-sm text-foreground">{wf.title}</div>
              <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{wf.description}</p>
            </button>
          );
        })}
      </div>

      {/* Selected Workflow Inspection */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 border-b border-border gap-2">
          <div>
            <h4 className="font-bold text-foreground text-base">{currentWf.title}</h4>
            <p className="text-xs text-muted-foreground mt-0.5">{currentWf.description}</p>
          </div>
          <span className="px-2.5 py-1 rounded text-xs font-medium bg-muted text-foreground">
            {currentWf.category}
          </span>
        </div>

        {/* Step Progression Timeline */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Sequential Handoff Chain & Ownership
          </div>

          <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-emerald-500/30">
            {currentWf.steps.map((step, idx) => (
              <div key={idx} className="relative flex items-start gap-3">
                <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full border-2 border-background bg-emerald-500" />
                <div className="flex-1 p-3 rounded-lg border border-border/80 bg-muted/20">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-foreground">{step.role}</span>
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      Step {idx + 1}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">{step.action}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Anti-Bypass Policy Notice */}
        <div className="p-3.5 rounded-lg border border-border/80 bg-muted/30 text-xs text-muted-foreground space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Workflow Integrity Rule:</span>
          </div>
          <p>
            Super Admin cannot bypass workflow stages or mark steps complete on behalf of designated
            role owners. All state transitions are validated by database trigger guards (e.g.{" "}
            <code>emis_guard_work_change</code>) ensuring audit compliance and true separation of
            duties.
          </p>
        </div>
      </div>
    </div>
  );
}

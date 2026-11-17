import React, { useState } from "react";
import {
  Shield,
  Layers,
  ArrowRight,
  CheckCircle2,
  Users,
  Compass,
  FileText,
  Activity,
  Workflow,
  Lock,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export function BlueprintOverviewModal({ onClose }: { onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<"sections" | "workflows" | "auth" | "usecases">(
    "sections",
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden text-foreground">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between gap-3 bg-muted/30">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-primary/10 text-primary">
                EMIS Complete System Design Blueprint
              </span>
              <span className="text-xs text-muted-foreground font-medium">12 Sections Aligned</span>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight mt-1 text-foreground">
              Edunite Management Integrated System (EMIS)
            </h2>
            <p className="text-xs text-muted-foreground">
              A role-based, integrated system for operations, finance, programmes, MEAL, enterprise,
              people and reporting.
            </p>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-md text-xs font-bold bg-muted hover:bg-muted/80 text-foreground transition-colors"
          >
            Close ✕
          </button>
        </div>

        {/* Tab switcher */}
        <div className="px-4 sm:px-5 pt-3 border-b border-border flex gap-2 overflow-x-auto text-xs font-bold">
          <button
            onClick={() => setActiveTab("sections")}
            className={`pb-2.5 border-b-2 px-2 transition-colors ${
              activeTab === "sections"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            12 Blueprint Sections
          </button>
          <button
            onClick={() => setActiveTab("workflows")}
            className={`pb-2.5 border-b-2 px-2 transition-colors ${
              activeTab === "workflows"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Workflows (W01–W08) &amp; F01→F02
          </button>
          <button
            onClick={() => setActiveTab("usecases")}
            className={`pb-2.5 border-b-2 px-2 transition-colors ${
              activeTab === "usecases"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Use Cases (UC-01 to UC-12)
          </button>
          <button
            onClick={() => setActiveTab("auth")}
            className={`pb-2.5 border-b-2 px-2 transition-colors ${
              activeTab === "auth"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Auth &amp; 2FA Diagrams (§6, §7)
          </button>
        </div>

        {/* Content body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
          {activeTab === "sections" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="border border-border rounded-lg p-3 bg-card space-y-1.5">
                <div className="font-extrabold text-primary flex items-center justify-between">
                  <span>1. Project Definition</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <p className="text-muted-foreground">
                  <strong>EMIS:</strong> Unified role-based system for operations, finance,
                  programmes, MEAL, enterprise, people, reporting. Out of scope: public site,
                  payroll calc, bank execution.
                </p>
              </div>

              <div className="border border-border rounded-lg p-3 bg-card space-y-1.5">
                <div className="font-extrabold text-primary flex items-center justify-between">
                  <span>2. General Functional Req.</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <p className="text-muted-foreground">
                  FR-01 to FR-12: Role login, RBAC, programme planning, learner engagement,
                  enterprise/Afripads, finance F01-F48, MEAL indicators, HR leave/records, doc
                  repository, workflow automation, consolidated hub, audit readiness.
                </p>
              </div>

              <div className="border border-border rounded-lg p-3 bg-card space-y-1.5">
                <div className="font-extrabold text-primary flex items-center justify-between">
                  <span>3. Non-Functional Req.</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <p className="text-muted-foreground">
                  NFR-01 to NFR-10: RBAC &amp; 2FA, &le;3s key pages, 99% availability target,
                  scalability, backup &amp; recovery, immutable audit trail, responsive usability,
                  policy compliance, modular design, data integrity validations.
                </p>
              </div>

              <div className="border border-border rounded-lg p-3 bg-card space-y-1.5">
                <div className="font-extrabold text-primary flex items-center justify-between">
                  <span>4. System Users &amp; Dashboards</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <p className="text-muted-foreground">
                  Exact 33 staff register (D01–D33) across 8 departments: Admin (3), Finance (3),
                  Enterprise (4), FARM STEW (8), MEAL (3), VLC (8), Edunite (3), Give-Hope (1).
                </p>
              </div>

              <div className="border border-border rounded-lg p-3 bg-card space-y-1.5">
                <div className="font-extrabold text-primary flex items-center justify-between">
                  <span>5. Key Use Cases (UC-01–12)</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <p className="text-muted-foreground">
                  12 use cases mapped to primary actors: auth + 2FA, profile, programmes, learner
                  recruitment/engagement, tech requests, translation, financial requests, Afripads
                  orders, MEAL validation, leave, reporting, audit retrieval.
                </p>
              </div>

              <div className="border border-border rounded-lg p-3 bg-card space-y-1.5">
                <div className="font-extrabold text-primary flex items-center justify-between">
                  <span>6 &amp; 7. Auth &amp; 2FA Specs</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <p className="text-muted-foreground">
                  Activity &amp; sequence diagrams for credential validation, 2FA challenge
                  (email/authenticator), error handling, session token creation with
                  role/permissions, and automatic redirection to user dashboard.
                </p>
              </div>

              <div className="border border-border rounded-lg p-3 bg-card space-y-1.5">
                <div className="font-extrabold text-primary flex items-center justify-between">
                  <span>8. Financial Workflow (F01 &rarr; F02)</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <p className="text-muted-foreground">
                  Requester (F01 + evidence) &rarr; Dept Lead review &amp; endorse &rarr; Finance
                  completeness &amp; voucher (F02) &rarr; Approver per authority schedule &rarr;
                  Payment release &amp; status update.
                </p>
              </div>

              <div className="border border-border rounded-lg p-3 bg-card space-y-1.5">
                <div className="font-extrabold text-primary flex items-center justify-between">
                  <span>9. Daily Department Workflows</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <p className="text-muted-foreground">
                  Executive, Finance, Enterprise, FARM STEW, MEAL, VLC, Edunite, Give-Hope daily
                  routines: intake &rarr; coordination &rarr; execution &rarr; evidence &rarr;
                  handoff &rarr; verified reporting.
                </p>
              </div>

              <div className="border border-border rounded-lg p-3 bg-card space-y-1.5">
                <div className="font-extrabold text-primary flex items-center justify-between">
                  <span>10. Architecture Layers</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <p className="text-muted-foreground">
                  Presentation (Web/PWA) &rarr; Application (EMIS Core, workflow engine,
                  notifications) &rarr; Module/Service Layer &rarr; Data Layer (Postgres single
                  source of truth) &rarr; Integration &amp; Cloud Infra.
                </p>
              </div>

              <div className="border border-border rounded-lg p-3 bg-card space-y-1.5">
                <div className="font-extrabold text-primary flex items-center justify-between">
                  <span>11. Module Connections</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <p className="text-muted-foreground">
                  Central EMIS core orchestrating HR/People, Operations, Programmes, Finance, MEAL,
                  Edunite, VLC, and Enterprise with zero disconnected silos.
                </p>
              </div>

              <div className="border border-border rounded-lg p-3 bg-card space-y-1.5">
                <div className="font-extrabold text-primary flex items-center justify-between">
                  <span>12. Expected Outputs &amp; Hub</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <p className="text-muted-foreground">
                  Department real-time progress, programme activity reports, financial voucher
                  tracking, MEAL indicators, Afripads fulfilment, HR records, consolidated
                  leadership hub, audit-readiness records.
                </p>
              </div>
            </div>
          )}

          {activeTab === "workflows" && (
            <div className="space-y-3">
              <div className="bg-muted/40 p-3 rounded-lg">
                <h4 className="font-extrabold text-foreground text-sm flex items-center gap-1.5">
                  <Workflow className="w-4 h-4 text-primary" />
                  Blueprint Section 8: Financial Request Workflow (F01 &rarr; F02)
                </h4>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                  <div className="bg-card p-2 rounded border border-border">
                    <span className="font-mono text-primary font-bold">1. Requester</span>
                    <p className="text-muted-foreground mt-0.5">
                      Creates Financial Request (F01) with purpose, budget line &amp; quotes
                    </p>
                  </div>
                  <div className="bg-card p-2 rounded border border-border">
                    <span className="font-mono text-primary font-bold">2. Dept Lead</span>
                    <p className="text-muted-foreground mt-0.5">
                      Reviews against work plan, endorses or returns for correction
                    </p>
                  </div>
                  <div className="bg-card p-2 rounded border border-border">
                    <span className="font-mono text-primary font-bold">3. Finance Staff</span>
                    <p className="text-muted-foreground mt-0.5">
                      Checks completeness, generates Payment Voucher (F02)
                    </p>
                  </div>
                  <div className="bg-card p-2 rounded border border-border">
                    <span className="font-mono text-primary font-bold">4. Approver</span>
                    <p className="text-muted-foreground mt-0.5">
                      Authorizes per authority schedule; payment recorded &amp; reconciled
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                <div className="border border-border rounded p-2.5 bg-card">
                  <span className="font-bold text-primary font-mono">
                    W01 &middot; Learner Journey
                  </span>
                  <p className="text-muted-foreground mt-0.5">
                    Bridget (D28) captures &rarr; John (D30) pipeline view &rarr; Jane (D26)
                    onboarding &rarr; Moses S. (D27) engagement &rarr; Tonneck (D23) tech ticket
                    &rarr; Joyce (D22) overview &rarr; MEAL verified.
                  </p>
                </div>
                <div className="border border-border rounded p-2.5 bg-card">
                  <span className="font-bold text-primary font-mono">
                    W02 &middot; FARM STEW Delivery
                  </span>
                  <p className="text-muted-foreground mt-0.5">
                    Peter (D12)/Dr. Mwale (D13) regional plan &rarr; Grey (D14)/Tier 3 delivery
                    &rarr; Mary (D03) coordination &rarr; Bertha (D11) review &rarr; Mollen (D15)
                    data check &rarr; Harry (D19) MEAL indicator log.
                  </p>
                </div>
                <div className="border border-border rounded p-2.5 bg-card">
                  <span className="font-bold text-primary font-mono">
                    W03 &middot; Content Production
                  </span>
                  <p className="text-muted-foreground mt-0.5">
                    Emmanuel (D18) brief/script &rarr; Anton (D32) design task + Aubrey (D29)
                    translation task &rarr; John (D30)/Lusungu (D31) campaign release with verified
                    evidence.
                  </p>
                </div>
                <div className="border border-border rounded p-2.5 bg-card">
                  <span className="font-bold text-primary font-mono">
                    W04 &middot; Enterprise / Afripads
                  </span>
                  <p className="text-muted-foreground mt-0.5">
                    Chrissy (D10) captures order &rarr; Arnold (D09) Afripads lead verification
                    &rarr; Wezie (D08) fulfilment coordination &rarr; Zinenani (D07) overview &amp;
                    finance invoice link.
                  </p>
                </div>
                <div className="border border-border rounded p-2.5 bg-card">
                  <span className="font-bold text-primary font-mono">
                    W05 &middot; Financial Request
                  </span>
                  <p className="text-muted-foreground mt-0.5">
                    Staff submit F01 &rarr; Department Lead endorses &rarr; Alex (D05) completeness
                    &amp; F02 &rarr; Yankho (D04) review &rarr; Executive Director approval &rarr;
                    Payment release.
                  </p>
                </div>
                <div className="border border-border rounded p-2.5 bg-card">
                  <span className="font-bold text-primary font-mono">
                    W06 &middot; Personal Leave
                  </span>
                  <p className="text-muted-foreground mt-0.5">
                    Employee submits leave (HR 09) &rarr; Covering colleague accepts &rarr;
                    Supervisor approves &rarr; Leave register (HR 10) updated with protected medical
                    privacy.
                  </p>
                </div>
                <div className="border border-border rounded p-2.5 bg-card">
                  <span className="font-bold text-primary font-mono">
                    W07 &middot; Give-Hope Programme
                  </span>
                  <p className="text-muted-foreground mt-0.5">
                    Moses Chikopa (D33) records community activity &rarr; Operations/Finance
                    logistics &rarr; verified reach submitted to MEAL results.
                  </p>
                </div>
                <div className="border border-border rounded p-2.5 bg-card">
                  <span className="font-bold text-primary font-mono">
                    W08 &middot; Reporting Hub
                  </span>
                  <p className="text-muted-foreground mt-0.5">
                    Consolidated operational summaries across departments, MEAL targets vs actuals,
                    reviewed financial status, and executive leadership dashboards.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "usecases" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b bg-muted/40 font-extrabold uppercase text-[10px] text-muted-foreground">
                    <th className="p-2">ID</th>
                    <th className="p-2">Use Case</th>
                    <th className="p-2">Primary Actors</th>
                    <th className="p-2">Implementation Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr>
                    <td className="p-2 font-mono font-bold text-primary">UC-01</td>
                    <td className="p-2 font-bold">Authenticate (login + 2FA)</td>
                    <td className="p-2 text-muted-foreground">All users</td>
                    <td className="p-2 text-emerald-600 font-bold">
                      Implemented (Cloud Auth + session)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2 font-mono font-bold text-primary">UC-02</td>
                    <td className="p-2 font-bold">Manage user profile &amp; preferences</td>
                    <td className="p-2 text-muted-foreground">All users</td>
                    <td className="p-2 text-emerald-600 font-bold">
                      Implemented (My Profile &amp; Change Flow)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2 font-mono font-bold text-primary">UC-03</td>
                    <td className="p-2 font-bold">Create and update programme/activity</td>
                    <td className="p-2 text-muted-foreground">FARM STEW, Give-Hope</td>
                    <td className="p-2 text-emerald-600 font-bold">
                      Implemented (W02, W07 records)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2 font-mono font-bold text-primary">UC-04</td>
                    <td className="p-2 font-bold">Enroll and manage learners</td>
                    <td className="p-2 text-muted-foreground">Bridget, Jane, Moses S., Joyce</td>
                    <td className="p-2 text-emerald-600 font-bold">Implemented (W01 pipeline)</td>
                  </tr>
                  <tr>
                    <td className="p-2 font-mono font-bold text-primary">UC-05</td>
                    <td className="p-2 font-bold">Handle technical &amp; analytical requests</td>
                    <td className="p-2 text-muted-foreground">Tonneck, Benson, George</td>
                    <td className="p-2 text-emerald-600 font-bold">
                      Implemented (W01 linked tech ticket)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2 font-mono font-bold text-primary">UC-06</td>
                    <td className="p-2 font-bold">Translate and localize content</td>
                    <td className="p-2 text-muted-foreground">Aubrey</td>
                    <td className="p-2 text-emerald-600 font-bold">
                      Implemented (W03 localization)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2 font-mono font-bold text-primary">UC-07</td>
                    <td className="p-2 font-bold">Create financial request and approval</td>
                    <td className="p-2 text-muted-foreground">
                      All staff, Finance (Alex, Yankho, ED)
                    </td>
                    <td className="p-2 text-emerald-600 font-bold">
                      Implemented (F01&rarr;F02, authority matrix)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2 font-mono font-bold text-primary">UC-08</td>
                    <td className="p-2 font-bold">Record enterprise request (Afripads)</td>
                    <td className="p-2 text-muted-foreground">Chrissy, Arnold, Wezie, Zinenani</td>
                    <td className="p-2 text-emerald-600 font-bold">
                      Implemented (W04 orders &amp; fulfilment)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2 font-mono font-bold text-primary">UC-09</td>
                    <td className="p-2 font-bold">Capture, validate and report results</td>
                    <td className="p-2 text-muted-foreground">Mollen, Harry, Chikondi, Norah</td>
                    <td className="p-2 text-emerald-600 font-bold">
                      Implemented (MEAL indicator sign-off)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2 font-mono font-bold text-primary">UC-10</td>
                    <td className="p-2 font-bold">Submit leave/HR request</td>
                    <td className="p-2 text-muted-foreground">All staff (HR process)</td>
                    <td className="p-2 text-emerald-600 font-bold">
                      Implemented (HR 01-11, balance check)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2 font-mono font-bold text-primary">UC-11</td>
                    <td className="p-2 font-bold">Consolidated reporting &amp; dashboards</td>
                    <td className="p-2 text-muted-foreground">Leadership, Bertha, Joyce, Trina</td>
                    <td className="p-2 text-emerald-600 font-bold">
                      Implemented (Executive, Dept &amp; Hub views)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2 font-mono font-bold text-primary">UC-12</td>
                    <td className="p-2 font-bold">Audit readiness and record retrieval</td>
                    <td className="p-2 text-muted-foreground">Finance, Leadership, Auditor</td>
                    <td className="p-2 text-emerald-600 font-bold">
                      Implemented (Compliance F35-F48)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "auth" && (
            <div className="space-y-3">
              <div className="border border-border rounded-lg p-3 bg-muted/20 space-y-2">
                <span className="font-bold text-foreground">
                  Section 6: Activity Diagram — User Authentication with 2FA
                </span>
                <div className="font-mono text-[11px] bg-card p-3 rounded border border-border text-muted-foreground space-y-1">
                  <div>1. Start &rarr; Open EMIS Login Page (/auth)</div>
                  <div>2. Enter Username &amp; Password &rarr; [Credentials Valid?]</div>
                  <div>
                    &nbsp;&nbsp;&nbsp;&bull; No &rarr; Show Error ("Invalid login credentials")
                  </div>
                  <div>
                    &nbsp;&nbsp;&nbsp;&bull; Yes &rarr; Generate 2FA Code (Email / Authenticator
                    App)
                  </div>
                  <div>3. Enter 2FA Code &rarr; [2FA Code Valid?]</div>
                  <div>
                    &nbsp;&nbsp;&nbsp;&bull; No &rarr; Show Error ("Invalid / Expired Code")
                  </div>
                  <div>
                    &nbsp;&nbsp;&nbsp;&bull; Yes &rarr; Create User Session (Apply Role &amp;
                    Permissions)
                  </div>
                  <div>4. Redirect to User Dashboard &rarr; End</div>
                </div>
              </div>

              <div className="border border-border rounded-lg p-3 bg-muted/20 space-y-2">
                <span className="font-bold text-foreground">
                  Section 7: Sequence Diagram — Authentication with 2FA
                </span>
                <div className="font-mono text-[11px] bg-card p-3 rounded border border-border text-muted-foreground space-y-1">
                  <div>User &rarr; EMIS Web/App: 1. Enter username &amp; password</div>
                  <div>EMIS Web/App &rarr; Auth Service (2FA): 2. Validate credentials</div>
                  <div>Auth Service &rarr; EMIS Web/App: 3. Return user &amp; 2FA requirement</div>
                  <div>Auth Service &rarr; User DB: 4. Generate 2FA code</div>
                  <div>Auth Service &rarr; User: 5. Send code (email / app)</div>
                  <div>User &rarr; EMIS Web/App: 6. Enter 2FA code</div>
                  <div>EMIS Web/App &rarr; Auth Service: 7. Verify code</div>
                  <div>Auth Service &rarr; EMIS Web/App: 8. Code valid</div>
                  <div>EMIS Web/App &rarr; User DB: 9. Create session (role &amp; permissions)</div>
                  <div>EMIS Web/App &rarr; User: 10. Return dashboard</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 border-t border-border bg-muted/30 flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            All 12 blueprint sections, 8 core workflows, and 33 staff roster entries are verified
            and operational.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-md font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Acknowledge Blueprint
          </button>
        </div>
      </div>
    </div>
  );
}

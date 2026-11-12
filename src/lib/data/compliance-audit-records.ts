import {
  AuditRequestF35,
  AuditorAccount,
  AuditorQandA,
  AuditFindingF46,
  StatutoryComplianceEntryF45,
  PayrollStatutoryVerificationF41,
  BoardOversightF42,
  ProcToPayEvidenceF43,
  InternalComplianceReviewF33,
  SoDAccessReviewF47,
  FinancialIrregularityF34,
  AuditCalendar,
  ReadinessAssessment,
  ComplianceAuditSettings,
} from "../types/compliance-audit-records";

export const INITIAL_AUDIT_REQUESTS: AuditRequestF35[] = [];

export const INITIAL_AUDITOR_ACCOUNTS: AuditorAccount[] = [];

export const INITIAL_AUDITOR_QA: AuditorQandA[] = [];

export const INITIAL_AUDIT_FINDINGS: AuditFindingF46[] = [];

export const INITIAL_STATUTORY: StatutoryComplianceEntryF45[] = [];

export const INITIAL_PAYROLL_VERIFICATION: PayrollStatutoryVerificationF41[] = [];

export const INITIAL_BOARD_OVERSIGHT: BoardOversightF42[] = [];

export const INITIAL_PROC_TO_PAY: ProcToPayEvidenceF43[] = [];

export const INITIAL_INTERNAL_REVIEWS: InternalComplianceReviewF33[] = [];

export const INITIAL_SOD_REVIEWS: SoDAccessReviewF47[] = [];

export const INITIAL_IRREGULARITIES: FinancialIrregularityF34[] = [];

export const INITIAL_AUDIT_CALENDARS: AuditCalendar[] = [];

export const INITIAL_READINESS: ReadinessAssessment[] = [];

export const INITIAL_COMPLIANCE_SETTINGS: ComplianceAuditSettings = {
  retentionSchedule: [
    {
      id: "r1",
      recordClass: "Financial records",
      retentionPeriod: "7 years",
      legalBasis: "Malawi tax law",
    },
    {
      id: "r2",
      recordClass: "Employee records",
      retentionPeriod: "7 years after exit",
      legalBasis: "Employment Act",
    },
    {
      id: "r3",
      recordClass: "Grant records",
      retentionPeriod: "Per donor agreement (min 7 years)",
      legalBasis: "Donor agreements",
    },
    {
      id: "r4",
      recordClass: "Audit evidence",
      retentionPeriod: "10 years",
      legalBasis: "Audit best practice",
    },
    {
      id: "r5",
      recordClass: "Disciplinary records",
      retentionPeriod: "7 years after closure",
      legalBasis: "Employment Act",
    },
  ],
  backupTestLogs: [
    {
      id: "b1",
      testDate: "2025-03-31",
      testedBy: "Lead Admin",
      result: "Passed",
      notes: "DB restore verified; document restore verified",
    },
    {
      id: "b2",
      testDate: "2024-12-31",
      testedBy: "Lead Admin",
      result: "Passed",
      notes: "Quarterly test",
    },
  ],
  evidenceFolders: [
    { id: "f1", name: "Governance", description: "Board minutes, decisions, delegations" },
    { id: "f2", name: "Audit coordination", description: "Auditor requests, responses, Q&A" },
    { id: "f3", name: "Accounts and close", description: "Trial balance, journals, monthly close" },
    { id: "f4", name: "Cash banking and FX", description: "Bank recs, wallets, FX records" },
    {
      id: "f5",
      name: "Grants and partners",
      description: "Grant agreements, reports, reconciliations",
    },
    {
      id: "f6",
      name: "Purchases and assets",
      description: "Procurement, invoices, asset register",
    },
    {
      id: "f7",
      name: "Restricted personnel",
      description: "Payroll, medical, disciplinary — restricted access",
    },
    { id: "f8", name: "Oversight", description: "SoD reviews, irregularity reports, readiness" },
  ],
};

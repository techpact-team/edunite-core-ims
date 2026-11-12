import { LegalEntityId } from "./master-workflow";

export type AuditRequestStatus =
  "Requested" | "Assigned" | "Prepared" | "Reviewed" | "Submitted" | "Queried" | "Accepted";

export interface AuditRequestVersion {
  version: number;
  fileName: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface AuditRequestF35 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  title: string;
  description: string;
  owner: string;
  preparer: string;
  reviewer: string;
  dueDate: string;
  status: AuditRequestStatus;
  auditorConfirmationAttached: boolean;
  versions: AuditRequestVersion[];
  auditorNotifiedOfChange: boolean;
  createdAt: string;
}

export interface AuditorAccessLog {
  id: string;
  timestamp: string;
  action: "Viewed" | "Downloaded";
  recordRef: string;
}

export interface AuditorAccount {
  id: string;
  auditorName: string;
  organization: string;
  email: string;
  scopeFolder: string;
  validFrom: string;
  validUntil: string;
  status: "Active" | "Expired" | "Revoked";
  accessLogs: AuditorAccessLog[];
}

export interface AuditorQandA {
  id: string;
  question: string;
  askedBy: string;
  askedAt: string;
  answer: string;
  answeredBy: string;
  answeredAt: string;
  visibleToBoard: boolean;
}

export type FindingStatus =
  "Open" | "Action agreed" | "In progress" | "Implemented awaiting test" | "Closed" | "Reopened";

export interface AuditFindingF46 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  finding: string;
  criteria: string;
  cause: string;
  impact: string;
  riskLevel: "Low" | "Medium" | "High" | "Critical";
  response: string;
  correctiveAction: string;
  owner: string;
  implementer: string;
  retester: string;
  originalDueDate: string;
  currentDueDate: string;
  retestPassed: boolean;
  status: FindingStatus;
  escalatedToBoard: boolean;
  createdAt: string;
}

export interface StatutoryComplianceEntryF45 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  obligation: string;
  source: string;
  effectivePeriod: string;
  rateOrBasis: string;
  deadline: string;
  owner: string;
  evidenceRef: string;
  verifiedByAdviser: boolean;
  verifierName: string;
  status: "Compliant" | "Action Required" | "Overdue" | "Upcoming" | "Pending Verification";
  createdAt: string;
}

export interface PayrollVerifyChecklistItem {
  id: string;
  label: string;
  evidenceAttached: boolean;
  accepted: boolean;
}

export interface PayrollStatutoryVerificationF41 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  payrollMonth: string;
  filingType: string;
  checklist: PayrollVerifyChecklistItem[];
  status: "Draft" | "Submitted" | "Accepted" | "Filed";
  createdAt: string;
}

export interface BoardDecision {
  id: string;
  title: string;
  meetingDate: string;
  decision: string;
  minutesRef: string;
}

export interface RelatedParty {
  id: string;
  name: string;
  relationship: string;
  declaredAt: string;
  usedInConflictChecks: boolean;
}

export interface BoardOversightF42 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  decisions: BoardDecision[];
  relatedParties: RelatedParty[];
  liquidityForecastReviewed: boolean;
  liquidityForecastNotes: string;
  createdAt: string;
}

export interface ProcToPayStage {
  id: string;
  stage: string;
  exists: boolean;
  reference: string;
  missingExplanation: string;
}

export interface ProcToPayEvidenceF43 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  purchaseChainRef: string;
  stages: ProcToPayStage[];
  status: "Draft" | "Complete" | "Missing Stages";
  createdAt: string;
}

export interface InternalComplianceReviewF33 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  quarter: string;
  transactionListSummary: string;
  sampleMethod: string;
  sampleDrawn: string;
  exceptionsFound: number;
  results: string;
  status: "Draft" | "In Progress" | "Completed";
  createdAt: string;
}

export interface SoDBreach {
  id: string;
  userName: string;
  roleCombination: string;
  breachRule: string;
}

export interface SoDChange {
  id: string;
  userName: string;
  change: string;
  date: string;
}

export interface SoDAccessReviewF47 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  quarter: string;
  totalUsers: number;
  breaches: SoDBreach[];
  recentChanges: SoDChange[];
  financeManagementSigned: boolean;
  independentReviewerSigned: boolean;
  createdAt: string;
}

export interface FinancialIrregularityF34 {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  reportedBy: string;
  incidentDate: string;
  summary: string;
  implicatedPerson?: string;
  routedAroundImplicated: boolean;
  boardDesignatedRecipient: string;
  participants: string[];
  status: "Confidential - Logged" | "Under Investigation" | "Resolved" | "Escalated to Board";
  originalDocumentsPreserved: boolean;
  createdAt: string;
}

export interface AuditCalendarTask {
  id: string;
  label: string;
  offsetDays: number;
  dueDate: string;
  owner: string;
  status: "Planned" | "In Progress" | "Completed" | "Overdue";
}

export interface AuditCalendar {
  id: string;
  entityId: LegalEntityId;
  fiscalYear: string;
  yearEndDate: string;
  tasks: AuditCalendarTask[];
}

export interface ReadinessCheck {
  id: string;
  category: string;
  openItems: number;
  result: "Ready" | "Ready with disclosed gaps" | "Not ready";
}

export interface ReadinessAssessment {
  id: string;
  reference: string;
  entityId: LegalEntityId;
  assessmentDate: string;
  checks: ReadinessCheck[];
  overallResult: "Ready" | "Ready with disclosed gaps" | "Not ready";
  cannotExceedEvidence: boolean;
}

export interface RetentionEntry {
  id: string;
  recordClass: string;
  retentionPeriod: string;
  legalBasis: string;
}

export interface BackupTestLog {
  id: string;
  testDate: string;
  testedBy: string;
  result: "Passed" | "Failed" | "Partial";
  notes: string;
}

export interface EvidenceFolder {
  id: string;
  name: string;
  description: string;
}

export interface ComplianceAuditSettings {
  retentionSchedule: RetentionEntry[];
  backupTestLogs: BackupTestLog[];
  evidenceFolders: EvidenceFolder[];
}

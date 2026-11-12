import { LegalEntityId, SignOffBlock, StandardWorkflowStatus } from "./master-workflow";

/* ============================================================== */
/* 1. PETTY CASH VOUCHER (F14) & COUNT (F15)                      */
/* ============================================================== */

export interface PettyCashSettings {
  entityId: LegalEntityId;
  floatAmount: number; // e.g., MWK 500,000 / USD 1,000
  voucherCeiling: number; // e.g., MWK 50,000 / USD 100
  currency: "MWK" | "USD";
  custodianId: string;
  custodianName: string;
}

export interface PettyCashVoucherF14 {
  id: string;
  reference: string; // ENTITY-F14-YEAR-SEQ
  entityId: LegalEntityId;
  version: number;
  custodianId: string;
  custodianName: string;
  payee: string;
  purpose: string;
  amount: number;
  currency: "MWK" | "USD";
  budgetLine: string;
  receiptAttached: boolean;
  receiptRef?: string | undefined;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

export interface PettyCashCountDenomination {
  denomination: string; // e.g. "5000", "2000", "1000", "500", "Coins"
  count: number;
  value: number;
}

export interface PettyCashCountF15 {
  id: string;
  reference: string; // ENTITY-F15-YEAR-SEQ
  entityId: LegalEntityId;
  countDate: string;
  custodianName: string;
  counterName: string; // independent counter
  floatAmount: number;
  vouchersTotal: number;
  expectedCash: number; // float minus vouchers
  countedCash: number;
  difference: number; // countedCash - expectedCash (never auto-adjusted)
  currency: "MWK" | "USD";
  denominations: PettyCashCountDenomination[];
  explanationIfDifference?: string | undefined;
  reviewerNotes?: string | undefined;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 2. BANK & WALLET REGISTER (F38) & SIGNATORIES (F17)            */
/* ============================================================== */

export interface BankAccountWalletF38 {
  id: string;
  reference: string; // e.g. ACC-01
  entityId: LegalEntityId;
  type: "Bank Account" | "Mobile Money Wallet";
  institutionName: string; // e.g. National Bank of Malawi, Standard Bank, Airtel Money
  accountName: string;
  maskedAccountNumber: string; // e.g. *******1029
  fullAccountNumberEnding: string;
  currency: "MWK" | "USD";
  status: "Active" | "Dormant" | "Restricted" | "Closed";
  ownerName: string; // e.g. Edunite2Serve Malawi Trust
  authorizedUsers: string[];
  signatories: {
    userId: string;
    name: string;
    role: string;
    category: "Category A" | "Category B"; // dual sign-off
    boardApprovalRef: string;
    effectiveDate: string;
  }[];
  auditorConfirmationContact: string; // e.g. audit.confirmations@natbank.mw
  currentLedgerBalance: number;
  lastReconciledDate: string;
}

export interface SignatoryChangeRequestF17 {
  id: string;
  reference: string; // ENTITY-F17-YEAR-SEQ
  entityId: LegalEntityId;
  accountId: string;
  accountName: string;
  changeType: "Add Signatory" | "Remove Signatory" | "Update Category";
  personName: string;
  personRole: string;
  category: "Category A" | "Category B";
  boardResolutionRef: string;
  boardApprovalDate: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 3. MONTHLY BANK RECONCILIATION (F16)                           */
/* ============================================================== */

export interface StatementLineItem {
  id: string;
  date: string;
  reference: string;
  description: string;
  amount: number; // positive = credit/deposit, negative = debit/payout
  suggestedMatchId?: string;
  isMatched: boolean;
}

export interface DepositInTransitItem {
  id: string;
  date: string;
  reference: string;
  description: string;
  amount: number;
  ageDays: number;
}

export interface OutstandingPaymentItem {
  id: string;
  date: string;
  voucherRef: string;
  payee: string;
  amount: number;
  ageDays: number;
  isOverdueFlag: boolean; // > 60 days
}

export interface BankReconciliationF16 {
  id: string;
  reference: string; // ENTITY-F16-YEAR-SEQ
  entityId: LegalEntityId;
  period: string; // e.g. "2025-03"
  accountId: string;
  accountName: string;
  currency: "MWK" | "USD";
  statementBalance: number;
  depositsInTransitTotal: number;
  outstandingPaymentsTotal: number;
  supportedReconcilingItemsTotal: number;
  calculatedLedgerBalance: number; // statement + deposits - payments +/- supported
  actualLedgerBalance: number;
  unreconciledDifference: number; // should be 0.00
  statementLinesCount: number;
  depositsInTransit: DepositInTransitItem[];
  outstandingPayments: OutstandingPaymentItem[];
  preparerUserId: string; // cannot be payment releaser for this account & month
  preparerName: string;
  reviewerName?: string;
  statementFileName?: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 4. FOREIGN CURRENCY TRANSACTION (F18)                          */
/* ============================================================== */

export type FXRateSource =
  "Reserve Bank of Malawi (RBM)" | "OANDA Daily Average" | "Commercial Bank Spot Rate";

export interface ForeignCurrencyRecordF18 {
  id: string;
  reference: string; // ENTITY-F18-YEAR-SEQ
  entityId: LegalEntityId;
  transactionDate: string;
  transactionRef: string; // e.g. F01-2025-0012 or Wire Ref
  currencyPair: "USD/MWK" | "EUR/MWK" | "GBP/MWK" | "MWK/USD";
  foreignCurrency: "USD" | "EUR" | "GBP";
  baseCurrency: "MWK";
  foreignAmount: number;
  rateSource: FXRateSource;
  rateDirection: "Buy" | "Sell" | "Mid-Market";
  exchangeRate: number; // e.g. 1750.00 MWK per USD
  convertedBaseAmount: number; // foreignAmount * exchangeRate
  realizedGainLoss?: number;
  purpose: string;
  grantCode?: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 5. JOURNAL ENTRY (F19)                                         */
/* ============================================================== */

export interface JournalLineItem {
  id: string;
  accountCode: string;
  accountName: string;
  description: string;
  debit: number;
  credit: number;
  grantCode?: string;
}

export interface JournalEntryF19 {
  id: string;
  reference: string; // ENTITY-F19-YEAR-SEQ
  entityId: LegalEntityId;
  version: number;
  period: string; // e.g. "2025-03"
  entryDate: string;
  purpose: string;
  currency: "MWK" | "USD";
  lines: JournalLineItem[];
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
  grantCode?: string | undefined;
  evidenceFileName?: string | undefined;
  isUnusualJournal: boolean; // manual, round amount, period-end, weekend
  unusualReasons?: string[] | undefined;
  preparedByUserId: string;
  approvedByUserId?: string | undefined;
  postedByUserId?: string | undefined; // Separation of duties: cannot be preparer or approver
  postedAt?: string | undefined;
  status: StandardWorkflowStatus | "Posted";
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 6. BALANCE SHEET SCHEDULES (F39)                               */
/* ============================================================== */

export type ScheduleCategory = "Payables" | "Receivables" | "Accruals" | "Prepayments";

export interface ScheduleItem {
  id: string;
  partnerOrParty: string;
  reference: string;
  openingBalance: number;
  additions: number;
  settlements: number;
  closingBalance: number; // opening + additions - settlements
  ledgerBalance: number;
  variance: number; // closingBalance - ledgerBalance (must be 0)
  ageDays: number;
  status: "Reconciled" | "Variance Flagged";
  notes?: string;
}

export interface ScheduleRollForwardF39 {
  id: string;
  entityId: LegalEntityId;
  period: string; // e.g. "2025-03"
  category: ScheduleCategory;
  currency: "MWK" | "USD";
  items: ScheduleItem[];
  totalOpening: number;
  totalAdditions: number;
  totalSettlements: number;
  totalClosing: number;
  totalLedger: number;
  totalVariance: number;
  preparedBy: string;
  reviewedBy: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
}

/* ============================================================== */
/* 7. BUDGET VERSUS ACTUAL REPORT (F31)                           */
/* ============================================================== */

export interface BudgetVsActualLineF31 {
  budgetLineCode: string;
  budgetLineName: string;
  grantCode: string;
  allocatedAnnual: number;
  budgetYTD: number;
  actualYTD: number;
  commitments: number;
  variance: number; // budgetYTD - (actualYTD + commitments)
  variancePct: number;
  requiresExplanation: boolean; // if variance > settings threshold (e.g. 10%)
  varianceExplanation?: string;
  budgetHolderName: string;
}

export interface BudgetVsActualReportF31 {
  id: string;
  reference: string; // ENTITY-F31-YEAR-SEQ
  entityId: LegalEntityId;
  period: string; // e.g. "2025-03"
  currency: "MWK" | "USD";
  varianceThresholdPct: number; // default 10%
  restrictedCashTotal: number;
  unrestrictedCashTotal: number;
  lines: BudgetVsActualLineF31[];
  allExplanationsProvided: boolean;
  status: StandardWorkflowStatus | "Accepted" | "Under Review";
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 8. MONTHLY CLOSE CHECKLIST (F32)                               */
/* ============================================================== */

export type CloseTaskStatus = "Done" | "Open" | "Blocked" | "N/A";

export interface MonthlyCloseChecklistItem {
  id: string;
  itemNumber: number; // 1 to 9
  title: string;
  description: string;
  ownerName: string;
  ownerRole: string;
  dueDate: string;
  status: CloseTaskStatus;
  evidenceFileName?: string;
  evidenceUploadDate?: string;
  reviewerName?: string;
  naReason?: string; // required if status === "N/A"
}

export interface MonthlyFinancialCloseF32 {
  id: string;
  reference: string; // ENTITY-F32-YEAR-SEQ
  entityId: LegalEntityId;
  period: string; // e.g. "2025-03"
  checklist: MonthlyCloseChecklistItem[];
  financeMgmtSigned: boolean;
  financeMgmtSignDate?: string;
  isPeriodLocked: boolean; // Locked by Finance Admin
  lockedAt?: string;
  lockedBy?: string;
  reopenedWithEDApproval?: boolean;
  reopeningReason?: string;
  reopenedBy?: string;
  status: "Open" | "Checklist Complete" | "Management Signed" | "Period Locked" | "Reopened";
  signOff: SignOffBlock;
  createdAt: string;
}

/* ============================================================== */
/* 9. YEAR-END TRIAL BALANCE (F36)                                */
/* ============================================================== */

export interface TrialBalanceAccountLine {
  accountCode: string;
  accountName: string;
  statementLineMapping:
    | "Statement of Financial Position: Assets"
    | "Statement of Financial Position: Liabilities"
    | "Statement of Financial Position: Net Assets"
    | "Statement of Activities: Revenue & Grants"
    | "Statement of Activities: Program Expenses"
    | "Statement of Activities: Operational & Admin Expenses";
  debit: number;
  credit: number;
}

export interface TrialBalanceVersionF36 {
  id: string;
  reference: string; // ENTITY-F36-YEAR-SEQ
  entityId: LegalEntityId;
  fiscalYear: string; // e.g. "FY2024" or "FY2025"
  versionType: "Original (Pre-Audit)" | "Adjusted (Post-Audit)";
  versionNumber: number;
  currency: "MWK" | "USD";
  accounts: TrialBalanceAccountLine[];
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean; // debits === credits
  isFinalLocked: boolean; // blocks posting after final lock
  lockedAt?: string;
  lockedBy?: string;
  status: StandardWorkflowStatus | "Locked";
  signOff: SignOffBlock;
  createdAt: string;
}

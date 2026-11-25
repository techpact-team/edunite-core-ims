import {
  DonationReceiptF20,
  InKindDonationF26,
  GrantSetupF21,
  GrantDisbursementF22,
  PartnerReportF23,
  PartnerMonitoringF24,
  ProjectTimesheetF30,
  GrantFundReconciliationF37,
  InterOrgTransferF48,
  GrantCloseoutF25,
} from "../types/grants-extended";

/* 1. INITIAL DONATIONS F20 */
export const INITIAL_DONATIONS_F20: DonationReceiptF20[] = [];

/* 2. INITIAL IN-KIND DONATIONS F26 */
export const INITIAL_IN_KIND_F26: InKindDonationF26[] = [];

/* 3. INITIAL GRANT SETUP F21 */
export const INITIAL_GRANTS_F21: GrantSetupF21[] = [];

/* 4. INITIAL GRANT DISBURSEMENT TRANCHES F22 */
export const INITIAL_DISBURSEMENTS_F22: GrantDisbursementF22[] = [
];

/* 5. INITIAL PARTNER EXPENDITURE REPORTS F23 */
export const INITIAL_PARTNER_REPORTS_F23: PartnerReportF23[] = [];

/* 6. INITIAL PARTNER MONITORING F24 & F44 */
export const INITIAL_MONITORING_F24: PartnerMonitoringF24[] = [
];

/* 7. INITIAL PROJECT TIMESHEETS F30 */
export const INITIAL_TIMESHEETS_F30: ProjectTimesheetF30[] = [
];

/* 8. INITIAL GRANT FUND RECONCILIATIONS F37 */
export const INITIAL_GRANT_RECON_F37: GrantFundReconciliationF37[] = [
];

/* 9. INITIAL INTER-ORGANIZATION TRANSFER RECONCILIATIONS F48 */
export const INITIAL_INTER_ORG_F48: InterOrgTransferF48[] = [
];

/* 10. INITIAL GRANT CLOSEOUT F25 */
export const INITIAL_CLOSEOUTS_F25: GrantCloseoutF25[] = [
];

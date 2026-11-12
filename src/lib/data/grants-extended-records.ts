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
  {
    id: "disb-01",
    reference: "E2S-MW-F22-2025-001",
    entityId: "E2S-MW",
    grantCode: "GNT-DANIDA-2024-01",
    partnerId: "PRT-01",
    partnerName: "Nkhoma Community Health Action",
    trancheNumber: 1,
    amount: 6500000,
    currency: "MWK",
    scheduledDate: "2025-01-15",
    dueDiligenceCompleted: true,
    subGrantAgreementSigned: true,
    partnerBudgetApproved: true,
    paymentDetailsVerified: true,
    previousReportOverdueOrUnaccepted: false,
    disbursedDate: "2025-01-18",
    bankVoucherRef: "PV-2025-014",
    status: "Disbursed",
    signOff: {
      preparedBy: {
        name: "Chimwemwe Banda",
        role: "Grant Owner",
        userId: "u-02",
        signedAt: "2025-01-12 11:00",
      },
      reviewedBy: {
        name: "Tiyamike Phiri",
        role: "Finance Management",
        userId: "u-04",
        signedAt: "2025-01-14 15:30",
      },
      decidedBy: {
        name: "Dr. Yohane Chepe",
        role: "Executive Director",
        userId: "u-ed",
        decision: "Approved",
        signedAt: "2025-01-15 09:00",
      },
    },
    createdAt: "2025-01-12",
  },
  {
    id: "disb-02",
    reference: "E2S-MW-F22-2025-002",
    entityId: "E2S-MW",
    grantCode: "GNT-DANIDA-2024-01",
    partnerId: "PRT-02",
    partnerName: "Salima Uplift Initiative",
    trancheNumber: 2,
    amount: 4200000,
    currency: "MWK",
    scheduledDate: "2025-03-01",
    dueDiligenceCompleted: true,
    subGrantAgreementSigned: true,
    partnerBudgetApproved: true,
    paymentDetailsVerified: true,
    previousReportOverdueOrUnaccepted: true, // BLOCKED! Partner's Q4 report missing receipts
    blockingReason:
      "Blocked by system: Tranche 1 expenditure report has unverified variances and missing vendor receipts.",
    status: "Blocked",
    signOff: {
      preparedBy: {
        name: "Chimwemwe Banda",
        role: "Grant Owner",
        userId: "u-02",
        signedAt: "2025-02-28 10:00",
      },
      reviewedBy: {
        name: "Tiyamike Phiri",
        role: "Finance Management",
        userId: "u-04",
        signedAt: "2025-03-01 11:00",
        comments:
          "Release blocked per grant rules until partner resolves Tranche 1 missing support vouchers.",
      },
    },
    createdAt: "2025-02-28",
  },
];

/* 5. INITIAL PARTNER EXPENDITURE REPORTS F23 */
export const INITIAL_PARTNER_REPORTS_F23: PartnerReportF23[] = [];

/* 6. INITIAL PARTNER MONITORING F24 & F44 */
export const INITIAL_MONITORING_F24: PartnerMonitoringF24[] = [
  {
    id: "mon-01",
    reference: "E2S-MW-F24-2025-001",
    entityId: "E2S-MW",
    type: "F24 Partner Desk/Site Review",
    grantCode: "GNT-DANIDA-2024-01",
    partnerName: "Nkhoma Community Health Action",
    reviewType: "Field Site Visit",
    reviewDate: "2025-02-20",
    monitorName: "Chikondi Mwale",
    monitorRole: "Compliance & M&E Officer",
    checklist: [
      {
        id: "c-01",
        area: "Financial Recordkeeping",
        requirement: "Separate project cash book maintained with serial vouchers",
        isCompliant: true,
        findings: "Cash book verified up to date with bank slips attached",
        riskRating: "Low",
        flagToAuditRegister: false,
      },
      {
        id: "c-02",
        area: "Procurement Process",
        requirement: "3 quotes obtained for purchases exceeding MWK 1,000,000",
        isCompliant: false,
        findings: "Tool purchase MWK 1.4M had only single quote without waiver",
        riskRating: "Medium",
        flagToAuditRegister: true,
      },
      {
        id: "c-03",
        area: "Asset Verification",
        requirement: "Physical existence of donor-funded solar pumps verified on site",
        isCompliant: true,
        findings: "Pump active and tagged in Nkhoma Ward 4",
        riskRating: "Low",
        flagToAuditRegister: false,
      },
      {
        id: "c-04",
        area: "Beneficiary Verification",
        requirement: "Headcount of community training attendees confirmed",
        isCompliant: true,
        findings: "Spoke with 12 village water committee members; training confirmed",
        riskRating: "Low",
        flagToAuditRegister: false,
      },
    ],
    overallConclusion:
      "Good field delivery with minor procurement compliance gap requiring remediation.",
    correctiveActionsRequired: [
      "Partner accountant must obtain retrospective vendor justification for tool purchase",
      "Sub-grant procurement refresher training to be provided before Tranche 2",
    ],
    findingsSentToAuditCount: 1,
    status: "Approved",
    signOff: {
      preparedBy: {
        name: "Chikondi Mwale",
        role: "Compliance Officer",
        userId: "u-comp",
        signedAt: "2025-02-22 10:00",
      },
      reviewedBy: {
        name: "Chimwemwe Banda",
        role: "Grant Owner",
        userId: "u-02",
        signedAt: "2025-02-23 15:00",
      },
    },
    createdAt: "2025-02-20",
  },
  {
    id: "mon-02",
    reference: "E2S-MW-F44-2025-001",
    entityId: "E2S-MW",
    type: "F44 Micro-Grant Accountability Verification",
    grantCode: "GNT-FARMSTEW-2024",
    partnerName: "Chinsapo Youth Agri-Cluster",
    reviewType: "Random Sample Voucher Audit",
    reviewDate: "2025-03-01",
    monitorName: "Chikondi Mwale",
    monitorRole: "Compliance Officer",
    checklist: [
      {
        id: "c-05",
        area: "Micro-Grant Ceiling Check",
        requirement: "Total micro-grant within approved limit of MWK 2,500,000",
        isCompliant: true,
        findings: "Disbursed exactly MWK 2,000,000",
        riskRating: "Low",
        flagToAuditRegister: false,
      },
      {
        id: "c-06",
        area: "Seed Purchase Receipts",
        requirement: "Receipts match nursery planting schedules",
        isCompliant: true,
        findings: "Verified with nursery manager; seedlings distributed",
        riskRating: "Low",
        flagToAuditRegister: false,
      },
    ],
    overallConclusion: "Accountability verification passed 100% compliant.",
    correctiveActionsRequired: [],
    findingsSentToAuditCount: 0,
    status: "Approved",
    signOff: {
      preparedBy: {
        name: "Chikondi Mwale",
        role: "Compliance Officer",
        userId: "u-comp",
        signedAt: "2025-03-02 11:00",
      },
    },
    createdAt: "2025-03-01",
  },
];

/* 7. INITIAL PROJECT TIMESHEETS F30 */
export const INITIAL_TIMESHEETS_F30: ProjectTimesheetF30[] = [
  {
    id: "ts-01",
    reference: "E2S-MW-F30-2025-02-001",
    entityId: "E2S-MW",
    employeeId: "E2S-STAFF-002",
    employeeName: "Chimwemwe Banda",
    monthPeriod: "2025-02",
    availableWorkingHours: 160,
    totalLoggedHours: 160,
    monthlyBaseSalary: 2800000,
    currency: "MWK",
    hourlyRate: 17500,
    allocatedGrossCost: 2800000,
    allocations: [
      {
        grantCode: "GNT-DANIDA-2024-01",
        grantTitle: "DANIDA WASH Infrastructure",
        hours: 80,
        allocatedCost: 1400000,
        percentage: 50,
      },
      {
        grantCode: "GNT-FARMSTEW-2024",
        grantTitle: "FARM STEW Community Planters",
        hours: 48,
        allocatedCost: 840000,
        percentage: 30,
      },
      {
        grantCode: "CORE-OPERATIONS",
        grantTitle: "General Organizational Administration",
        hours: 32,
        allocatedCost: 560000,
        percentage: 20,
      },
    ],
    warningExceedsAvailableHours: false,
    warningDuplicateHoursLogged: false,
    warningCostExceedsPayroll: false,
    supervisorName: "Dr. Yohane Chepe",
    status: "Approved",
    signOff: {
      preparedBy: {
        name: "Chimwemwe Banda",
        role: "Lead Admin",
        userId: "u-02",
        signedAt: "2025-02-28 17:00",
      },
      decidedBy: {
        name: "Dr. Yohane Chepe",
        role: "Executive Director",
        userId: "u-ed",
        decision: "Approved",
        signedAt: "2025-03-02 10:00",
      },
    },
    createdAt: "2025-02-28",
  },
  {
    id: "ts-02",
    reference: "E2S-MW-F30-2025-02-002",
    entityId: "E2S-MW",
    employeeId: "E2S-STAFF-005",
    employeeName: "Yamikani Gondwe",
    monthPeriod: "2025-02",
    availableWorkingHours: 160,
    totalLoggedHours: 160,
    monthlyBaseSalary: 1600000,
    currency: "MWK",
    hourlyRate: 10000,
    allocatedGrossCost: 1600000,
    allocations: [
      {
        grantCode: "GNT-DANIDA-2024-01",
        grantTitle: "DANIDA WASH Project Accounting",
        hours: 96,
        allocatedCost: 960000,
        percentage: 60,
      },
      {
        grantCode: "CORE-OPERATIONS",
        grantTitle: "General Finance Operations",
        hours: 64,
        allocatedCost: 640000,
        percentage: 40,
      },
    ],
    warningExceedsAvailableHours: false,
    warningDuplicateHoursLogged: false,
    warningCostExceedsPayroll: false,
    supervisorName: "Tiyamike Phiri",
    status: "Approved",
    signOff: {
      preparedBy: {
        name: "Yamikani Gondwe",
        role: "Finance Staff",
        userId: "u-05",
        signedAt: "2025-02-28 16:30",
      },
      decidedBy: {
        name: "Tiyamike Phiri",
        role: "Finance Management",
        userId: "u-04",
        decision: "Approved",
        signedAt: "2025-03-01 14:00",
      },
    },
    createdAt: "2025-02-28",
  },
];

/* 8. INITIAL GRANT FUND RECONCILIATIONS F37 */
export const INITIAL_GRANT_RECON_F37: GrantFundReconciliationF37[] = [
  {
    id: "grecon-01",
    reference: "E2S-MW-F37-DANIDA-2025-02",
    entityId: "E2S-MW",
    grantCode: "GNT-DANIDA-2024-01",
    grantTitle: "Rural Wholeness Health & Water Infrastructure Project",
    period: "2025-02",
    currency: "MWK",
    // Restricted Fund View
    fundOpeningBalance: 18500000,
    fundRecognizedIncome: 0,
    fundEligibleSpend: 4800000,
    fundAdjustments: 0,
    fundClosingBalance: 13700000,
    // Cash View
    cashOpeningBalance: 19200000,
    cashReceipts: 0,
    cashPayments: 4950000,
    cashClosingBalance: 14250000,
    // Donor Report View & Bridge
    donorReportedTotal: 4800000,
    timingDifferences: 150000, // payment released end of month, cleared next month
    exchangeRateDifferences: 0,
    bridgeTotal: 4800000,
    reconciledBy: "Tiyamike Phiri (Finance Management)",
    reviewedBy: "Dr. Yohane Chepe (Executive Director)",
    status: "Approved",
    signOff: {
      preparedBy: {
        name: "Yamikani Gondwe",
        role: "Finance Staff",
        userId: "u-05",
        signedAt: "2025-03-04 10:00",
      },
      reviewedBy: {
        name: "Tiyamike Phiri",
        role: "Finance Management",
        userId: "u-04",
        signedAt: "2025-03-05 14:00",
      },
      decidedBy: {
        name: "Dr. Yohane Chepe",
        role: "Executive Director",
        userId: "u-ed",
        decision: "Approved",
        signedAt: "2025-03-06 09:30",
      },
    },
    createdAt: "2025-03-04",
  },
];

/* 9. INITIAL INTER-ORGANIZATION TRANSFER RECONCILIATIONS F48 */
export const INITIAL_INTER_ORG_F48: InterOrgTransferF48[] = [
  {
    id: "iot-01",
    reference: "E2S-F48-2025-001",
    transferId: "WIRE-US-MW-2025-02",
    originatingEntity: "E2S-US",
    destinationEntity: "E2S-MW",
    transferDate: "2025-02-12",
    sentAmount: 10000,
    sentCurrency: "USD",
    senderBankRef: "CHASE-INTL-998102",
    receivedAmount: 17480000,
    receivedCurrency: "MWK",
    receiverBankRef: "NBM-INW-004812",
    bankTransferFee: 45, // USD intermediary wire charge
    exchangeRateApplied: 1756.78,
    expectedConvertedAmount: 17567800,
    varianceDifference: 87800, // MWK variance due to intermediary bank charge
    varianceCause: "Bank intermediary wire fee deduction",
    assignedOwner: "Tiyamike Phiri (Finance Management)",
    resolutionDueDate: "2025-02-20",
    counterpartyConfirmed: true,
    counterpartyConfirmationDate: "2025-02-14",
    status: "Confirmed Matched",
    signOff: {
      preparedBy: {
        name: "Yohane Chepe",
        role: "Platform Admin",
        userId: "u-01",
        signedAt: "2025-02-14 11:00",
      },
      reviewedBy: {
        name: "Tiyamike Phiri",
        role: "Finance Management",
        userId: "u-04",
        signedAt: "2025-02-15 15:00",
      },
    },
    createdAt: "2025-02-12",
  },
];

/* 10. INITIAL GRANT CLOSEOUT F25 */
export const INITIAL_CLOSEOUTS_F25: GrantCloseoutF25[] = [
  {
    id: "cls-01",
    reference: "E2S-MW-F25-2024-001",
    entityId: "E2S-MW",
    grantCode: "GNT-USAID-2023-PILOT",
    grantTitle: "Malawi Rural Sanitation Pilot Initiative",
    donorName: "USAID / Sub-Award Consortium",
    awardBudget: 24000000,
    finalEligibleExpenses: 23650000,
    unspentBalance: 350000,
    currency: "MWK",
    refundAmountDueToDonor: 350000,
    refundProofReference: "EFT-REF-USAID-REFUND-002",
    assetDisposalCompleted: true,
    assetDispositionList: [
      {
        assetTag: "AST-2023-01",
        item: "Honda CG125 Motorbike",
        disposalAction: "Transferred to District Health Office per agreement",
      },
      {
        assetTag: "AST-2023-02",
        item: "Solar Inverter 1.5kVA",
        disposalAction: "Retained at Community Clinic",
      },
    ],
    allPartnerReportsAccepted: true,
    finalAuditCompleted: true,
    donorAcceptanceLetterAttached: true,
    donorAcceptanceDate: "2024-11-20",
    closeoutReconciliationCompleted: true,
    status: "Closed Out & Archived",
    signOff: {
      preparedBy: {
        name: "Chimwemwe Banda",
        role: "Grant Owner",
        userId: "u-02",
        signedAt: "2024-11-22 10:00",
      },
      reviewedBy: {
        name: "Tiyamike Phiri",
        role: "Finance Management",
        userId: "u-04",
        signedAt: "2024-11-25 14:00",
      },
      decidedBy: {
        name: "Dr. Yohane Chepe",
        role: "Executive Director",
        userId: "u-ed",
        decision: "Approved",
        signedAt: "2024-11-28 11:00",
      },
    },
    createdAt: "2024-11-22",
  },
];

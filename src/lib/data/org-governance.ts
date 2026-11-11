import {
  ManagementDecision,
  DelegationOfAuthority,
  COIDeclaration,
  StrategicObjective,
  WorkPlanActivity,
  RiskItem,
  SafeguardingReport,
  ComplianceObligation,
  Announcement,
  ServiceRequest,
  SupplierContract,
  ProjectMilestone,
  AssetMaintenance,
} from "../ims-types";

/* Governance — management decision & action register */
export const INITIAL_DECISIONS: ManagementDecision[] = [
  {
    id: "dec-01",
    reference: "BOT-MIN-2025-014",
    title: "Approve Financial Procedures Toolkit for staff consultation",
    meeting: "Board Meeting Feb-2025",
    category: "Board Resolution",
    description:
      "Board resolved to release the Financial Forms & Procedures Toolkit for staff consultation pending formal ratification at the next Board sitting.",
    responsiblePerson: "Dr. Miriam Mwangi",
    dueDate: "2025-06-30",
    status: "In Progress",
    createdAt: "2025-02-20",
  },
  {
    id: "dec-02",
    reference: "MTG-MGT-2025-006",
    title: "Establish Quarterly Safeguarding Review",
    meeting: "Management Team Mar-2025",
    category: "Action Point",
    description:
      "Management to institute a quarterly safeguarding & ethics review with confidential reporting tracked in IMS.",
    responsiblePerson: "Sarah Achieng",
    dueDate: "2025-06-15",
    status: "In Progress",
    createdAt: "2025-03-18",
  },
  {
    id: "dec-03",
    reference: "MTG-MGT-2025-007",
    title: "Project milestone reporting cadence",
    meeting: "Management Team Mar-2025",
    category: "Management Decision",
    description:
      "All project leads to submit monthly milestone and budget-utilisation reports through the IMS grants module.",
    responsiblePerson: "Grace Mutua",
    dueDate: "2025-05-31",
    status: "Open",
    createdAt: "2025-03-18",
  },
];

/* Delegation of authority — stays pending Board configuration */
export const INITIAL_DELEGATIONS: DelegationOfAuthority[] = [
  {
    id: "doa-01",
    reference: "E2S-DOA-2025-001",
    delegateeName: "Caleb Kiprono",
    delegateeRole: "admin_finance",
    authorityScope:
      "Operational payments within approved budget lines; no capital or procurement awards.",
    approvalLimitCurrency: "USD",
    approvalLimitAmount: null,
    effectiveDate: "Pending Board Approval",
    reviewDate: "Pending Board Approval",
    approvedBy: "Pending Board Ratification",
    status: "Pending Board Approval",
  },
];

/* Conflict-of-interest declarations */
export const INITIAL_COI_DECLARATIONS: COIDeclaration[] = [
  {
    id: "coi-01",
    reference: "E2S-COI-2025-003",
    declarantName: "Grace Mutua",
    declarantRole: "supervisor",
    relatedActivity: "Amani Learning Supplies workbook tender (PRC-2025-0031)",
    natureOfInterest:
      "Spouse employed by a sister company of the shortlisted supplier. Declared before quotation comparison.",
    declaredAt: "2025-03-28",
    mitigatingAction:
      "Independent procurement committee member to lead supplier selection; declarant excluded from scoring.",
    status: "Reviewed",
  },
];

/* Strategic objectives & KPIs */
export const INITIAL_STRATEGIC_OBJECTIVES: StrategicObjective[] = [
  {
    id: "so-01",
    code: "SO-1",
    title: "Expand community literacy reach to 5,000 learners",
    pillar: "Educational Programs",
    owner: "Grace Mutua",
    kpi: "Active learners enrolled",
    kpiTarget: "5,000",
    kpiActual: "3,420",
    period: "FY2025",
    progressPct: 68,
    status: "On Track",
    lastReviewedAt: "2025-03-31",
  },
  {
    id: "so-02",
    code: "SO-2",
    title: "Strengthen internal financial controls & audit readiness",
    pillar: "Finance & Governance",
    owner: "Caleb Kiprono",
    kpi: "Audit findings closed",
    kpiTarget: "100% of prior findings",
    kpiActual: "6 of 9",
    period: "FY2025",
    progressPct: 67,
    status: "Behind",
    lastReviewedAt: "2025-03-31",
  },
  {
    id: "so-03",
    code: "SO-3",
    title: "Improve staff wellbeing & retention",
    pillar: "People & Culture",
    owner: "Sarah Achieng",
    kpi: "Annual retention rate",
    kpiTarget: "92%",
    kpiActual: "94%",
    period: "FY2025",
    progressPct: 100,
    status: "Achieved",
    lastReviewedAt: "2025-03-31",
  },
];

/* Departmental work-plan activities */
export const INITIAL_WORK_PLANS: WorkPlanActivity[] = [
  {
    id: "wp-01",
    reference: "E2S-WP-EDU-001",
    departmentId: "dept-farmstew",
    activity: "Deliver Q2 teacher fellowship retreat (25 teachers)",
    responsiblePerson: "Grace Mutua",
    startDate: "2025-04-01",
    dueDate: "2025-05-15",
    milestone: "Retreat completed & report filed",
    progressPct: 40,
    status: "In Progress",
    notes: "Venue confirmed; transport costing under finalisation.",
  },
  {
    id: "wp-02",
    reference: "E2S-WP-FIN-002",
    departmentId: "dept-fin",
    activity: "Close out FY2024 donor financial reports (3 grants)",
    responsiblePerson: "Caleb Kiprono",
    startDate: "2025-03-01",
    dueDate: "2025-04-30",
    milestone: "All donor reports submitted",
    progressPct: 55,
    status: "In Progress",
    notes: "2 of 3 reports drafted; awaiting partner financial monitoring checklist.",
  },
];

/* Risk register */
export const INITIAL_RISKS: RiskItem[] = [
  {
    id: "risk-01",
    reference: "E2S-RSK-001",
    category: "Financial",
    description: "Donor reporting delays could trigger disbursement holds on GNT-USAID-2024-02.",
    owner: "Caleb Kiprono",
    likelihood: "Medium",
    impact: "High",
    rating: "High",
    existingControls: "Monthly budget vs actual review; grant closeout checklist.",
    mitigationActions: "Bring reporting deadline forward 10 days; assign back-up reviewer.",
    reviewDate: "2025-06-30",
    status: "Monitoring",
  },
  {
    id: "risk-02",
    reference: "E2S-RSK-002",
    category: "Information Security",
    description: "Shared field laptops store learner data; loss or theft exposes personal data.",
    owner: "Yohanes Chepe",
    likelihood: "Medium",
    impact: "High",
    rating: "High",
    existingControls: "Asset register; custodian assignment.",
    mitigationActions: "Enable full-disk encryption on all field laptops by Q2.",
    reviewDate: "2025-05-31",
    status: "Identified",
  },
  {
    id: "risk-03",
    reference: "E2S-RSK-003",
    category: "Safeguarding & Reputational",
    description:
      "Confidential safeguarding channel must prevent implicated staff from reviewing own case.",
    owner: "Sarah Achieng",
    likelihood: "Low",
    impact: "High",
    rating: "Medium",
    existingControls: "Alternative routing to Executive Director oversight on conflict flag.",
    mitigationActions:
      "Quarterly review of confidential case logs; refresh conflict-check workflow.",
    reviewDate: "2025-06-15",
    status: "Mitigated",
  },
];

/* Safeguarding & whistleblowing — confidential */
export const INITIAL_SAFEGUARDING: SafeguardingReport[] = [
  {
    id: "sg-01",
    reference: "E2S-SG-CONF-012",
    category: "Safeguarding Concern",
    channel: "Confidential Form",
    incidentDate: "2025-03-09",
    summary:
      "Concern raised regarding unsupervised learner interaction during off-site coaching. No direct harm reported; controls under review.",
    assignedTo: "Sarah Achieng",
    isImplicatedInChain: false,
    alternativeRouteUsed: false,
    status: "Findings Submitted",
    resolutionNotes:
      "Field visit protocols updated; mandatory two-adult rule reinforced in coaching SOPs.",
    createdAt: "2025-03-11",
  },
  {
    id: "sg-02",
    reference: "E2S-SG-CONF-013",
    category: "Whistleblowing",
    channel: "Anonymous Channel",
    incidentDate: "2025-02-22",
    summary:
      "Anonymous report of suspected duplicate petty cash receipts. Referred to Finance for reconciliation review.",
    assignedTo: "Patrick Otieno",
    isImplicatedInChain: true,
    alternativeRouteUsed: true,
    status: "Under Investigation",
    resolutionNotes: "Petty cash reconciliations for Jan–Feb under independent review.",
    createdAt: "2025-02-24",
  },
];

/* Compliance obligations */
export const INITIAL_COMPLIANCE: ComplianceObligation[] = [
  {
    id: "comp-01",
    reference: "E2S-COMP-KRA-001",
    obligation: "PAYE monthly remittance (KRA)",
    authority: "Kenya Revenue Authority",
    category: "Statutory",
    dueDate: "2025-04-20",
    evidenceRef: "KRA-PAYE-2025-04",
    responsiblePerson: "Daniel Njoroge",
    status: "Action Required",
  },
  {
    id: "comp-02",
    reference: "E2S-COMP-DONOR-002",
    obligation: "USAID sub-award quarterly narrative + financial report",
    authority: "Donor Agreement (GNT-USAID-2024-02)",
    category: "Donor",
    dueDate: "2025-04-30",
    evidenceRef: "Q1-2025-narrative-draft",
    responsiblePerson: "Grace Mutua",
    status: "Action Required",
  },
  {
    id: "comp-03",
    reference: "E2S-COMP-REG-003",
    obligation: "NGO Board annual return filing",
    authority: "NGO Coordination Board",
    category: "Regulatory",
    dueDate: "2025-06-30",
    evidenceRef: "",
    responsiblePerson: "Sarah Achieng",
    status: "Upcoming",
  },
];

/* Announcements */
export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "ann-01",
    reference: "E2S-ANN-2025-008",
    scope: "Organisation-wide",
    title: "Quarterly All-Staff Briefing",
    body: "All staff are invited to the quarterly all-staff briefing on 18 April at 10:00. Departmental progress and priorities will be shared. Confidential questions may be routed through the safeguarding channel.",
    postedBy: "Dr. Miriam Mwangi",
    postedAt: "2025-04-02",
    pinned: true,
  },
  {
    id: "ann-02",
    reference: "E2S-ANN-2025-009",
    scope: "Departmental",
    title: "Field laptops — encryption rollout",
    body: "IT will enable full-disk encryption on all field laptops this week. Please coordinate laptop handover windows with the IT desk.",
    postedBy: "Yohanes Chepe",
    postedAt: "2025-04-03",
    audienceDepartmentId: "dept-farmstew",
    pinned: false,
  },
];

/* Internal service / IT / facilities requests */
export const INITIAL_SERVICE_REQUESTS: ServiceRequest[] = [
  {
    id: "sr-01",
    reference: "E2S-IT-2025-014",
    category: "IT Support",
    title: "Laptop overheating during field training sessions",
    description:
      "Field laptop E2S-IT-0041 overheats during extended use at community centres; request thermal inspection.",
    requestedBy: "Emmanuel Baraka",
    requestedByEmployeeId: "E2S-030",
    assignedTo: "Yohanes Chepe",
    priority: "Normal",
    status: "Assigned",
    createdAt: "2025-04-01",
    resolutionNotes: "",
  },
  {
    id: "sr-02",
    reference: "E2S-FAC-2025-006",
    category: "Facilities",
    title: "Storage room electrical outlet — remediation",
    description:
      "Sparking outlet identified in field training storage room; flagged via safeguarding case E2S-HR-CONF-2025-003.",
    requestedBy: "Sarah Achieng",
    requestedByEmployeeId: "E2S-003",
    assignedTo: "Caleb Kiprono",
    priority: "Urgent",
    status: "In Progress",
    createdAt: "2025-03-15",
    resolutionNotes: "Certified electrician engaged; parts on order.",
  },
];

/* Supplier contracts (extended procurement management) */
export const INITIAL_SUPPLIER_CONTRACTS: SupplierContract[] = [
  {
    id: "sc-01",
    reference: "E2S-SC-2024-019",
    supplierName: "Amani Learning Supplies Ltd",
    contractTitle: "Annual curriculum workbook printing framework",
    category: "Printing & Learning Materials",
    startDate: "2024-01-01",
    endDate: "2025-12-31",
    value: 18000,
    currency: "USD",
    performanceRating: "Good",
    complianceStatus: "Verified",
    status: "Active",
  },
  {
    id: "sc-02",
    reference: "E2S-SC-2023-004",
    supplierName: "Apex Tech Systems Ltd",
    contractTitle: "IT hardware supply & maintenance",
    category: "IT Equipment",
    startDate: "2023-01-01",
    endDate: "2025-04-30",
    value: 12000,
    currency: "USD",
    performanceRating: "Satisfactory",
    complianceStatus: "Expired Documentation",
    status: "Renewal Due",
  },
];

/* Project milestones */
export const INITIAL_PROJECT_MILESTONES: ProjectMilestone[] = [
  {
    id: "pm-01",
    projectGrantId: "proj-01",
    milestone: "Cohort B teacher training cycle completed",
    targetDate: "2025-03-31",
    achievedDate: "2025-03-28",
    status: "Achieved",
    notes: "28 teachers certified; materials distributed.",
  },
  {
    id: "pm-02",
    projectGrantId: "proj-01",
    milestone: "Q1 donor narrative + financial report submitted",
    targetDate: "2025-04-30",
    achievedDate: null,
    status: "In Progress",
    notes: "Narrative draft at 80%; financials pending reconciliation.",
  },
  {
    id: "pm-03",
    projectGrantId: "proj-02",
    milestone: "Teachers Fellowship quarterly leadership retreat",
    targetDate: "2025-05-15",
    achievedDate: null,
    status: "Planned",
    notes: "Venue shortlist under review.",
  },
];

/* Asset maintenance records */
export const INITIAL_ASSET_MAINTENANCE: AssetMaintenance[] = [
  {
    id: "am-01",
    assetId: "ast-03",
    assetTag: "E2S-PWR-0015",
    type: "Inspection",
    scheduledDate: "2025-04-15",
    completedDate: null,
    cost: 0,
    currency: "USD",
    performedBy: "Yohanes Chepe",
    notes: "Battery bank inspection due; flagged in risk register E2S-RSK-002.",
    status: "Scheduled",
  },
  {
    id: "am-02",
    assetId: "ast-02",
    assetTag: "E2S-VEH-0002",
    type: "Servicing",
    scheduledDate: "2025-03-20",
    completedDate: "2025-03-21",
    cost: 180,
    currency: "USD",
    performedBy: "Caleb Kiprono",
    notes: "Routine service & insurance renewal confirmed.",
    status: "Completed",
  },
];

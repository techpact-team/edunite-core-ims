import type {
  PositionDefinition,
  AssignmentHistoryEntry,
  DataflowLane,
} from "../types/org-structure";

/**
 * Defined positions across Edunite2Serve departments.
 * Includes vacant positions — chunk 02 requires positions to exist
 * even when no one is assigned yet.
 */
export const INITIAL_POSITIONS: PositionDefinition[] = [
  /* ---- Administrator group ---- */
  {
    id: "pos-exec",
    title: "Executive Lead / CEO",
    departmentId: "dept-exec",
    reportsToRole: "board",
    status: "filled",
    employeeId: "usr-01",
  },
  {
    id: "pos-pa",
    title: "Personal Assistant to the Executive Lead",
    departmentId: "dept-exec",
    reportsToRole: "executive_director",
    status: "filled",
    employeeId: "usr-10",
  },
  {
    id: "pos-coo",
    title: "Chief Operating Officer (Acting HR)",
    departmentId: "dept-hr",
    reportsToRole: "executive_director",
    status: "filled",
    employeeId: "usr-11",
  },

  /* ---- Finance Department ---- */
  {
    id: "pos-fin-head",
    title: "Head of Finance",
    departmentId: "dept-fin",
    reportsToRole: "executive_director",
    status: "filled",
    employeeId: "usr-02",
  },
  {
    id: "pos-fin-mgmt",
    title: "Management Finance Reviewer",
    departmentId: "dept-fin",
    reportsToRole: "admin_finance",
    status: "filled",
    employeeId: "usr-07",
  },
  {
    id: "pos-fin-staff",
    title: "Staff Finance Officer",
    departmentId: "dept-fin",
    reportsToRole: "admin_finance",
    status: "filled",
    employeeId: "usr-04",
  },
  {
    id: "pos-fin-indep",
    title: "Independent Finance Reviewer",
    departmentId: "dept-fin",
    reportsToRole: "management_finance",
    status: "vacant",
  },

  /* ---- HR (under COO oversight) ---- */
  {
    id: "pos-hr-officer",
    title: "HR Officer",
    departmentId: "dept-hr",
    reportsToRole: "lead_admin",
    status: "filled",
    employeeId: "usr-03",
  },

  /* ---- FARM STEW VLC ---- */
  {
    id: "pos-vlc-lead",
    title: "FARM STEW VLC Lead Coordinator",
    departmentId: "dept-vlc",
    reportsToRole: "executive_director",
    status: "filled",
    employeeId: "usr-12",
  },
  {
    id: "pos-vlc-tech",
    title: "Technical Lead",
    departmentId: "dept-vlc",
    team: "Technical Team",
    reportsToRole: "supervisor",
    status: "filled",
    employeeId: "usr-13",
  },
  {
    id: "pos-vlc-learners",
    title: "Learners Engagement Lead",
    departmentId: "dept-vlc",
    team: "Engagement Team",
    reportsToRole: "supervisor",
    status: "filled",
    employeeId: "usr-14",
  },
  {
    id: "pos-vlc-enroll",
    title: "Enrollment and Recruitment Lead",
    departmentId: "dept-vlc",
    team: "Engagement Team",
    reportsToRole: "supervisor",
    status: "filled",
    employeeId: "usr-15",
  },
  {
    id: "pos-vlc-podcast",
    title: "Podcast and Marketer",
    departmentId: "dept-vlc",
    team: "Marketing & Content",
    reportsToRole: "supervisor",
    status: "filled",
    employeeId: "usr-16",
  },
  {
    id: "pos-vlc-design",
    title: "Graphic Designer",
    departmentId: "dept-vlc",
    team: "Marketing & Content",
    reportsToRole: "supervisor",
    status: "filled",
    employeeId: "usr-17",
  },
  {
    id: "pos-vlc-lang",
    title: "International Language Specialist",
    departmentId: "dept-vlc",
    team: "Localisation",
    reportsToRole: "supervisor",
    status: "vacant",
  },

  /* ---- ICT and Marketing ---- */
  {
    id: "pos-ict-lead",
    title: "ICT and Marketing Lead",
    departmentId: "dept-ict-mkt",
    reportsToRole: "executive_director",
    status: "filled",
    employeeId: "usr-20",
  },
  {
    id: "pos-ict-asst",
    title: "ICT and Marketing Assistant",
    departmentId: "dept-ict-mkt",
    reportsToRole: "supervisor",
    status: "filled",
    employeeId: "usr-21",
  },
  {
    id: "pos-ict-design",
    title: "Graphic Designer (Secondary Assignment)",
    departmentId: "dept-ict-mkt",
    reportsToRole: "supervisor",
    status: "filled",
    employeeId: "usr-17",
  },

  /* ---- MEAL ---- */
  {
    id: "pos-meal-lead",
    title: "MEAL Lead",
    departmentId: "dept-meal",
    reportsToRole: "executive_director",
    status: "filled",
    employeeId: "usr-22",
  },
  {
    id: "pos-meal-asst-1",
    title: "MEAL Assistant (1)",
    departmentId: "dept-meal",
    reportsToRole: "supervisor",
    status: "filled",
    employeeId: "usr-23",
  },
  {
    id: "pos-meal-asst-2",
    title: "MEAL Assistant (2)",
    departmentId: "dept-meal",
    reportsToRole: "supervisor",
    status: "vacant",
  },
  {
    id: "pos-meal-asst-3",
    title: "MEAL Assistant (3)",
    departmentId: "dept-meal",
    reportsToRole: "supervisor",
    status: "vacant",
  },

  /* ---- FARM STEW Community Programmes ---- */
  {
    id: "pos-fs-coord",
    title: "FARM STEW Coordinator",
    departmentId: "dept-farmstew",
    reportsToRole: "executive_director",
    status: "filled",
    employeeId: "usr-30",
  },
  {
    id: "pos-fs-north",
    title: "Country Trainer — Northern Region",
    departmentId: "dept-farmstew",
    team: "Northern Region",
    reportsToRole: "supervisor",
    status: "filled",
    employeeId: "usr-31",
  },
  {
    id: "pos-fs-central",
    title: "Country Trainer — Central Region",
    departmentId: "dept-farmstew",
    team: "Central Region",
    reportsToRole: "supervisor",
    status: "filled",
    employeeId: "usr-32",
  },
  {
    id: "pos-fs-south",
    title: "Country Trainer — Southern Region",
    departmentId: "dept-farmstew",
    team: "Southern Region",
    reportsToRole: "supervisor",
    status: "filled",
    employeeId: "usr-33",
  },

  /* ---- Enterprise ---- */
  {
    id: "pos-ent-lead",
    title: "Enterprise Lead",
    departmentId: "dept-enterprise",
    reportsToRole: "executive_director",
    status: "filled",
    employeeId: "usr-40",
  },
  {
    id: "pos-ent-staff",
    title: "Enterprise Personnel",
    departmentId: "dept-enterprise",
    reportsToRole: "supervisor",
    status: "vacant",
  },

  /* ---- School Certification ---- */
  {
    id: "pos-sch-lead",
    title: "School Certification Lead",
    departmentId: "dept-school-cert",
    reportsToRole: "executive_director",
    status: "filled",
    employeeId: "usr-50",
  },
  {
    id: "pos-sch-staff",
    title: "Certification Personnel",
    departmentId: "dept-school-cert",
    reportsToRole: "supervisor",
    status: "vacant",
  },

  /* ---- Tier 3 ---- */
  {
    id: "pos-t3-lead",
    title: "Tier 3 Lead (OneVoice27)",
    departmentId: "dept-tier3",
    reportsToRole: "executive_director",
    status: "filled",
    employeeId: "usr-60",
  },
  {
    id: "pos-t3-staff",
    title: "Tier 3 Personnel",
    departmentId: "dept-tier3",
    reportsToRole: "supervisor",
    status: "vacant",
  },

  /* ---- Tier 5 ---- */
  {
    id: "pos-t5-lead",
    title: "Tier 5 Lead (Household Certification)",
    departmentId: "dept-tier5",
    reportsToRole: "executive_director",
    status: "filled",
    employeeId: "usr-70",
  },
  {
    id: "pos-t5-staff",
    title: "Tier 5 Personnel",
    departmentId: "dept-tier5",
    reportsToRole: "supervisor",
    status: "vacant",
  },

  /* ---- Audit & Compliance ---- */
  {
    id: "pos-aud",
    title: "Internal Auditor & Compliance",
    departmentId: "dept-audit",
    reportsToRole: "executive_director",
    status: "filled",
    employeeId: "usr-08",
  },

  /* ---- System administration ---- */
  {
    id: "pos-sysadmin",
    title: "Lead Administrator (Superadmin)",
    departmentId: "dept-ict-mkt",
    reportsToRole: "executive_director",
    status: "filled",
    employeeId: "usr-09",
  },
];

/**
 * Historical assignment / reporting-line changes.
 * Demonstrates that the system maintains a complete audit trail of
 * department transfers, supervisor changes and acting appointments.
 */
export const INITIAL_ASSIGNMENT_HISTORY: AssignmentHistoryEntry[] = [
  {
    id: "ah-01",
    employeeId: "E2S-017",
    employeeName: "Dennis Mutiso",
    changeType: "Secondary Assignment Added",
    departmentId: "dept-ict-mkt",
    departmentName: "ICT and Marketing",
    newSupervisorId: "usr-20",
    newSupervisorName: "Peter Maina",
    startDate: "2024-06-01",
    recordedAt: "2024-06-01 10:20",
    recordedBy: "Yohanes Chepe (Superadmin)",
    reason:
      "Graphic Designer shared across FARM STEW VLC and ICT & Marketing — single employee account.",
  },
  {
    id: "ah-02",
    employeeId: "E2S-031",
    employeeName: "Rebecca Njeri",
    changeType: "Department Assignment",
    departmentId: "dept-farmstew",
    departmentName: "FARM STEW Community Programmes — Northern Region",
    newSupervisorId: "usr-30",
    newSupervisorName: "Emmanuel Baraka",
    startDate: "2023-08-01",
    recordedAt: "2023-08-01 08:00",
    recordedBy: "Joshua Omondi (COO / Acting HR)",
    reason: "Onboarding to Northern Region field team.",
  },
  {
    id: "ah-03",
    employeeId: "E2S-004",
    employeeName: "Daniel Njoroge",
    changeType: "Supervisor Change",
    departmentId: "dept-fin",
    departmentName: "Finance Department",
    oldSupervisorId: "usr-01",
    oldSupervisorName: "Dr. Miriam Mwangi",
    newSupervisorId: "usr-02",
    newSupervisorName: "Caleb Kiprono",
    recordedAt: "2023-01-10 09:30",
    recordedBy: "Yohanes Chepe (Superadmin)",
    reason: "Reporting line realigned under Head of Finance.",
  },
  {
    id: "ah-04",
    employeeId: "E2S-016",
    employeeName: "Faith Wambui",
    changeType: "Acting Appointment End",
    actingRole: "Acting VLC Lead Coordinator",
    departmentId: "dept-vlc",
    departmentName: "FARM STEW VLC",
    startDate: "2024-03-01",
    endDate: "2024-04-15",
    recordedAt: "2024-04-15 16:00",
    recordedBy: "Joshua Omondi (COO / Acting HR)",
    reason: "Acting appointment concluded; reverted to Podcast & Marketing role.",
  },
  {
    id: "ah-05",
    employeeId: "E2S-032",
    employeeName: "David Otieno",
    changeType: "Department Transfer",
    oldSupervisorId: "usr-30",
    oldSupervisorName: "Emmanuel Baraka",
    newSupervisorId: "usr-30",
    newSupervisorName: "Emmanuel Baraka",
    departmentId: "dept-farmstew",
    departmentName: "FARM STEW Community Programmes — Central Region",
    recordedAt: "2024-01-15 11:00",
    recordedBy: "Joshua Omondi (COO / Acting HR)",
    reason: "Reassigned from Northern to Central Region.",
  },
];

/**
 * Organisational dataflow lanes — downward, upward, horizontal.
 * Drives the dataflow diagram on the Departments / org-structure view.
 */
export const DATAFLOW_LANES: DataflowLane[] = [
  {
    id: "downward",
    label: "Downward — Priorities & Assignments",
    direction: "downward",
    items: [
      "Executive Director sets organisational priorities",
      "Lead Admin & functional managers coordinate implementation",
      "Department Leads translate priorities into departmental objectives",
      "Supervisors assign activities to employees",
      "Employees receive tasks and deadlines",
    ],
  },
  {
    id: "upward",
    label: "Upward — Progress, Evidence & Escalations",
    direction: "upward",
    items: [
      "Employees submit progress, requests & supporting evidence",
      "Supervisors review employee submissions",
      "Department Leads consolidate team reports",
      "Lead Admin consolidates operational reports",
      "Finance Management consolidates financial information",
      "HR Admin manages authorised workforce information",
      "Project Owners consolidate programme & grant reports",
      "Compliance personnel report risks & findings",
      "Executive Director receives executive reports & escalations",
    ],
  },
  {
    id: "horizontal",
    label: "Horizontal — Cross-functional Coordination",
    direction: "horizontal",
    items: [
      "HR coordinates with supervisors & Finance",
      "Finance receives authorised financial requests",
      "Procurement coordinates with requesters, suppliers & Finance",
      "Project Owners coordinate with programme teams & Finance",
      "Compliance & independent reviewers access authorised evidence",
    ],
  },
];

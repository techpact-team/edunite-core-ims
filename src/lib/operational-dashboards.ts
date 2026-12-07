export interface OperationalDashboardOption {
  key: string;
  name: string;
  description: string;
  departmentCategory?: string;
}

export const OPERATIONAL_DASHBOARDS: OperationalDashboardOption[] = [
  {
    key: "staff-dashboard",
    name: "Regular Staff Dashboard",
    description:
      "Core staff personal workspace: daily attendance form with digital signature, assigned Scope of Work, work plans, personal tasks, operational report submissions, and leave requests.",
  },
  {
    key: "executive-dashboard",
    name: "Executive Lead Dashboard",
    description:
      "Organizational oversight: receive departmental reports, assign executive tasks, monitor performance, and make executive decisions.",
    departmentCategory: "ADMIN",
  },
  {
    key: "emis-workflows",
    name: "EMIS Workflows & Task Dashboard",
    description:
      "General operational workflows, daily work items, task tracking, and evidence submission.",
  },
  {
    key: "executive_support",
    name: "Executive Support Dashboard",
    description:
      "Executive coordination, senior management reporting, and organizational oversight.",
    departmentCategory: "ADMIN",
  },
  {
    key: "operations_overview",
    name: "Operations Overview Dashboard",
    description:
      "Cross-departmental operations tracking, activity monitoring, and logistics coordination.",
    departmentCategory: "ADMIN",
  },
  {
    key: "finance-lead",
    name: "Finance Lead Dashboard",
    description:
      "CFO workspace: receive departmental requisitions, assign Finance Manager tasks, forward reviewed requisitions to the Executive Director, and submit invoices.",
    departmentCategory: "FINANCE",
  },
  {
    key: "finance_processing",
    name: "Finance Processing Dashboard",
    description: "Payment vouchers, advance requests, receipts, and day-to-day transaction entry.",
    departmentCategory: "FINANCE",
  },
  {
    key: "hr-module",
    name: "Human Resources Management",
    description: "Employee records, leave administration, contract management, and HR reporting.",
    departmentCategory: "ADMIN",
  },
  {
    key: "procurement",
    name: "Procurement & Assets",
    description: "Purchase requisitions, vendor coordination, inventory tracking, and assets.",
    departmentCategory: "ENTERPRISE",
  },
  {
    key: "enterprise_overview",
    name: "Enterprise Operations",
    description:
      "Commercial operations, Afripads inventory, demand coordination, and product delivery.",
    departmentCategory: "ENTERPRISE",
  },
  {
    key: "farm_stew_national_overview",
    name: "FARM STEW Programmes",
    description: "Regional programme coordination, community training, and field activity logs.",
    departmentCategory: "FARM_STEW",
  },
  {
    key: "vlc_overview",
    name: "Virtual Learning Centre (VLC)",
    description: "Learner engagement, online course technical delivery, and translation.",
    departmentCategory: "VLC",
  },
  {
    key: "recruitment_ict_marketing_overview",
    name: "Edunite ICT & Marketing",
    description: "Candidate enrollment, ICT systems coordination, campaigns, and media design.",
    departmentCategory: "EDUNITE",
  },
  {
    key: "give_hope_operations",
    name: "Give-Hope Operations",
    description: "Community welfare operations, beneficiary support, and activity reporting.",
    departmentCategory: "GIVE_HOPE",
  },
];

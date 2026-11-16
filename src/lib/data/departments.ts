import { Department } from "../ims-types";

/**
 * Edunite2Serve department directory. Reflects the organisational structure:
 * Administrator group, Leads group, and the programme departments.
 *
 * Department heads are left vacant until a person is assigned through the
 * admin centre. Budget figures start at zero and are set by Finance.
 */
const base: Omit<Department, "id" | "name" | "code" | "description"> = {
  headEmployeeId: "",
  headName: "",
  budgetAllocated: 0,
  budgetSpent: 0,
  currency: "MWK",
  employeeCount: 0,
  active: true,
};

export const INITIAL_DEPARTMENTS: Department[] = [
  {
    id: "dept-exec",
    name: "Executive Leadership & Governance",
    code: "EXEC",
    description: "Overall organisational strategy, board liaison and high-level representation.",
    ...base,
  },
  {
    id: "dept-fin",
    name: "Finance Department",
    code: "FIN",
    description:
      "Financial planning, accounting, disbursement controls, payment processing, budget monitoring and independent reconciliation.",
    ...base,
  },
  {
    id: "dept-hr",
    name: "Human Resources & Administration",
    code: "HR",
    description: "Staff welfare, employment contracts, benefits, compliance and training.",
    ...base,
  },
  {
    id: "dept-vlc",
    name: "FARM STEW VLC",
    code: "VLC",
    description:
      "Virtual Learning Community programme: technical delivery, learners engagement, enrollment & recruitment, podcast & marketing and design.",
    ...base,
  },
  {
    id: "dept-ict-mkt",
    name: "ICT and Marketing",
    code: "ICT-MKT",
    description:
      "Technical support, website and platform management, digital communication, marketing campaigns and digital content production.",
    ...base,
  },
  {
    id: "dept-meal",
    name: "Monitoring, Evaluation, Accountability & Learning (MEAL)",
    code: "MEAL",
    description:
      "Monitoring activities, evaluation schedules, indicator tracking, data quality, accountability feedback and lessons learned.",
    ...base,
  },
  {
    id: "dept-farmstew",
    name: "FARM STEW Community Programmes",
    code: "FS-COMM",
    description:
      "Community projects and field implementation across three regions — Northern, Central and Southern.",
    ...base,
  },
  {
    id: "dept-enterprise",
    name: "Enterprise Department",
    code: "ENT",
    description:
      "Edunite2Serve Enterprise activities, enterprise development initiatives and business operations.",
    ...base,
  },
  {
    id: "dept-school-cert",
    name: "FARM STEW School Certification",
    code: "SCH-CERT",
    description:
      "School registration and onboarding, certification applications, assessment records and renewal schedules.",
    ...base,
  },
  {
    id: "dept-tier3",
    name: "Tier 3 — FARM STEW OneVoice27",
    code: "T3",
    description:
      "FARM STEW OneVoice27 and other Tier 3 programme implementation, activity planning and milestone tracking.",
    ...base,
  },
  {
    id: "dept-tier5",
    name: "Tier 5 — Community Household Certification",
    code: "T5",
    description:
      "Community Household Certification: registration, assessment, field activities and community engagement.",
    ...base,
  },
  {
    id: "dept-audit",
    name: "Audit, Risk & Regulatory Compliance",
    code: "AUD-RISK",
    description:
      "Internal verification, donor compliance checks, anti-fraud controls and audit evidence.",
    ...base,
  },
];

import type {
  PositionDefinition,
  AssignmentHistoryEntry,
  DataflowLane,
} from "../types/org-structure";

/**
 * Defined positions across Edunite2Serve departments.
 *
 * No demo positions are seeded. Positions are created by administrators as
 * staff are hired and assigned; the reporting hierarchy is derived from the
 * live user roster (see OrganisationStructure). This keeps sample people out
 * of the org chart and vacant-position list.
 */
export const INITIAL_POSITIONS: PositionDefinition[] = [];

/**
 * Historical assignment / reporting-line changes.
 *
 * No demo history is seeded. The system maintains a complete audit trail of
 * department transfers, supervisor changes and acting appointments as they
 * occur through the application; historical records are preserved going
 * forward rather than pre-populated with sample people.
 */
export const INITIAL_ASSIGNMENT_HISTORY: AssignmentHistoryEntry[] = [];

/**
 * Organisational dataflow lanes — downward, upward, horizontal.
 * Drives the dataflow diagram on the Departments / org-structure view.
 * Generic routing guidance only — contains no personal data.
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

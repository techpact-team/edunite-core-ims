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

// The IMS starts with no pre-seeded records. All records are created by
// users through the application workflows and persisted in the backend.

export const INITIAL_DECISIONS: ManagementDecision[] = [];

export const INITIAL_DELEGATIONS: DelegationOfAuthority[] = [];

export const INITIAL_COI_DECLARATIONS: COIDeclaration[] = [];

export const INITIAL_STRATEGIC_OBJECTIVES: StrategicObjective[] = [];

export const INITIAL_WORK_PLANS: WorkPlanActivity[] = [];

export const INITIAL_RISKS: RiskItem[] = [];

export const INITIAL_SAFEGUARDING: SafeguardingReport[] = [];

export const INITIAL_COMPLIANCE: ComplianceObligation[] = [];

export const INITIAL_ANNOUNCEMENTS: Announcement[] = [];

export const INITIAL_SERVICE_REQUESTS: ServiceRequest[] = [];

export const INITIAL_SUPPLIER_CONTRACTS: SupplierContract[] = [];

export const INITIAL_PROJECT_MILESTONES: ProjectMilestone[] = [];

export const INITIAL_ASSET_MAINTENANCE: AssetMaintenance[] = [];

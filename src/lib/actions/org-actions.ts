import { IMSState } from "../ims-store";
import {
  UserAccount,
  SystemNotification,
  ServiceRequest,
  Announcement,
  ManagementDecision,
  COIDeclaration,
  SupplierContract,
  ProjectMilestone,
  AssetMaintenance,
} from "../ims-types";
import { createAuditLog } from "./profile-actions";

const nowTs = () => new Date().toISOString().replace("T", " ").substring(0, 16);

/* ---------------- Internal service / IT / facilities requests ---------------- */

export function handleSubmitServiceRequest(
  state: IMSState,
  actor: UserAccount,
  data: {
    category: ServiceRequest["category"];
    title: string;
    description: string;
    priority: ServiceRequest["priority"];
  },
): Partial<IMSState> {
  const ref = `E2S-SR-2025-${Math.floor(1000 + Math.random() * 9000)}`;
  const newReq: ServiceRequest = {
    id: `sr-${Date.now()}`,
    reference: ref,
    category: data.category,
    title: data.title,
    description: data.description,
    requestedBy: actor.name,
    requestedByEmployeeId: actor.employeeId,
    assignedTo: data.category === "IT Support" ? "Victor Kiptoo" : "Caleb Kiprono",
    priority: data.priority,
    status: "Submitted",
    createdAt: new Date().toISOString().replace("T", " ").substring(0, 10),
    resolutionNotes: "",
  };

  const audit = createAuditLog(
    actor,
    "SERVICE_REQUEST_SUBMITTED",
    "SERVICE_MANAGEMENT",
    ref,
    `Submitted ${data.category} request "${data.title}" (${data.priority}).`,
  );

  return {
    serviceRequests: [newReq, ...state.serviceRequests],
    auditLogs: [audit, ...state.auditLogs],
  };
}

export function handleUpdateServiceRequest(
  state: IMSState,
  actor: UserAccount,
  id: string,
  status: ServiceRequest["status"],
  notes: string,
): Partial<IMSState> {
  const req = state.serviceRequests.find((s) => s.id === id);
  if (!req) return {};

  const updated = state.serviceRequests.map((s) =>
    s.id === id ? { ...s, status, resolutionNotes: notes || s.resolutionNotes } : s,
  );

  const audit = createAuditLog(
    actor,
    `SERVICE_REQUEST_${status.toUpperCase().replace(/\s+/g, "_")}`,
    "SERVICE_MANAGEMENT",
    req.reference,
    `${actor.name} set ${req.title} to ${status}. ${notes}`,
  );

  return { serviceRequests: updated, auditLogs: [audit, ...state.auditLogs] };
}

/* ---------------- Announcements ---------------- */

export function handlePostAnnouncement(
  state: IMSState,
  actor: UserAccount,
  data: {
    scope: Announcement["scope"];
    title: string;
    body: string;
    audienceDepartmentId?: string;
    pinned: boolean;
  },
): Partial<IMSState> {
  const ref = `E2S-ANN-2025-${Math.floor(100 + Math.random() * 900)}`;
  const newAnn: Announcement = {
    id: `ann-${Date.now()}`,
    reference: ref,
    scope: data.scope,
    title: data.title,
    body: data.body,
    postedBy: actor.name,
    postedAt: new Date().toISOString().replace("T", " ").substring(0, 10),
    ...(data.audienceDepartmentId ? { audienceDepartmentId: data.audienceDepartmentId } : {}),
    pinned: data.pinned,
  };

  const audit = createAuditLog(
    actor,
    "ANNOUNCEMENT_POSTED",
    "ORG_COMMUNICATION",
    ref,
    `Posted ${data.scope} announcement "${data.title}".`,
  );

  return {
    announcements: [newAnn, ...state.announcements],
    auditLogs: [audit, ...state.auditLogs],
  };
}

/* ---------------- Management decision register ---------------- */

export function handleMarkDecisionStatus(
  state: IMSState,
  actor: UserAccount,
  id: string,
  status: ManagementDecision["status"],
): Partial<IMSState> {
  const dec = state.decisions.find((d) => d.id === id);
  if (!dec) return {};

  const updated = state.decisions.map((d) => (d.id === id ? { ...d, status } : d));
  const audit = createAuditLog(
    actor,
    `DECISION_${status.toUpperCase().replace(/\s+/g, "_")}`,
    "MANAGEMENT_GOVERNANCE",
    dec.reference,
    `${dec.title} marked ${status} by ${actor.name}.`,
  );

  return { decisions: updated, auditLogs: [audit, ...state.auditLogs] };
}

/* ---------------- Conflict-of-interest declarations ---------------- */

export function handleSubmitCOI(
  state: IMSState,
  actor: UserAccount,
  data: {
    relatedActivity: string;
    natureOfInterest: string;
    mitigatingAction: string;
  },
): Partial<IMSState> {
  const ref = `E2S-COI-2025-${Math.floor(100 + Math.random() * 900)}`;
  const newCoi: COIDeclaration = {
    id: `coi-${Date.now()}`,
    reference: ref,
    declarantName: actor.name,
    declarantRole: actor.role,
    relatedActivity: data.relatedActivity,
    natureOfInterest: data.natureOfInterest,
    declaredAt: nowTs(),
    mitigatingAction: data.mitigatingAction,
    status: "Declared",
  };

  const audit = createAuditLog(
    actor,
    "COI_DECLARED",
    "ETHICS_GOVERNANCE",
    ref,
    `Declared interest in ${data.relatedActivity}.`,
  );

  return {
    coiDeclarations: [newCoi, ...state.coiDeclarations],
    auditLogs: [audit, ...state.auditLogs],
  };
}

/* ---------------- Supplier contracts ---------------- */

export function handleAddSupplierContract(
  state: IMSState,
  actor: UserAccount,
  data: {
    supplierName: string;
    contractTitle: string;
    category: string;
    startDate: string;
    endDate: string;
    value: number;
    currency: string;
  },
): Partial<IMSState> {
  const ref = `E2S-SC-2025-${Math.floor(100 + Math.random() * 900)}`;
  const newSc: SupplierContract = {
    id: `sc-${Date.now()}`,
    reference: ref,
    supplierName: data.supplierName,
    contractTitle: data.contractTitle,
    category: data.category,
    startDate: data.startDate,
    endDate: data.endDate,
    value: data.value,
    currency: data.currency,
    performanceRating: "Not Assessed",
    complianceStatus: "Pending Verification",
    status: "Active",
  };

  const audit = createAuditLog(
    actor,
    "SUPPLIER_CONTRACT_REGISTERED",
    "PROCUREMENT_SUPPLIER_MGMT",
    ref,
    `Registered ${data.supplierName} contract "${data.contractTitle}" (${data.currency} ${data.value}).`,
  );

  return {
    supplierContracts: [newSc, ...state.supplierContracts],
    auditLogs: [audit, ...state.auditLogs],
  };
}

/* ---------------- Project milestones ---------------- */

export function handleAddProjectMilestone(
  state: IMSState,
  actor: UserAccount,
  data: { projectGrantId: string; milestone: string; targetDate: string },
): Partial<IMSState> {
  const newM: ProjectMilestone = {
    id: `pm-${Date.now()}`,
    projectGrantId: data.projectGrantId,
    milestone: data.milestone,
    targetDate: data.targetDate,
    achievedDate: null,
    status: "Planned",
    notes: "",
  };

  const proj = state.projects.find((p) => p.id === data.projectGrantId);
  const audit = createAuditLog(
    actor,
    "PROJECT_MILESTONE_ADDED",
    "PROJECT_GRANT_MGMT",
    proj?.code ?? data.projectGrantId,
    `Added milestone "${data.milestone}" (target ${data.targetDate}).`,
  );

  return {
    projectMilestones: [newM, ...state.projectMilestones],
    auditLogs: [audit, ...state.auditLogs],
  };
}

export function handleUpdateMilestoneStatus(
  state: IMSState,
  actor: UserAccount,
  id: string,
  status: ProjectMilestone["status"],
  notes: string,
): Partial<IMSState> {
  const m = state.projectMilestones.find((x) => x.id === id);
  if (!m) return {};
  const proj = state.projects.find((p) => p.id === m.projectGrantId);

  const updated = state.projectMilestones.map((x) =>
    x.id === id
      ? {
          ...x,
          status,
          notes: notes || x.notes,
          achievedDate:
            status === "Achieved"
              ? new Date().toISOString().replace("T", " ").substring(0, 10)
              : x.achievedDate,
        }
      : x,
  );

  const audit = createAuditLog(
    actor,
    `MILESTONE_${status.toUpperCase()}`,
    "PROJECT_GRANT_MGMT",
    proj?.code ?? id,
    `Milestone "${m.milestone}" → ${status}. ${notes}`,
  );

  return { projectMilestones: updated, auditLogs: [audit, ...state.auditLogs] };
}

/* ---------------- Asset maintenance ---------------- */

export function handleAddAssetMaintenance(
  state: IMSState,
  actor: UserAccount,
  data: {
    assetId: string;
    assetTag: string;
    type: AssetMaintenance["type"];
    scheduledDate: string;
    performedBy: string;
    notes: string;
  },
): Partial<IMSState> {
  const newAm: AssetMaintenance = {
    id: `am-${Date.now()}`,
    assetId: data.assetId,
    assetTag: data.assetTag,
    type: data.type,
    scheduledDate: data.scheduledDate,
    completedDate: null,
    cost: 0,
    currency: "USD",
    performedBy: data.performedBy,
    notes: data.notes,
    status: "Scheduled",
  };

  const audit = createAuditLog(
    actor,
    "ASSET_MAINTENANCE_SCHEDULED",
    "ASSET_MANAGEMENT",
    data.assetTag,
    `Scheduled ${data.type} for ${data.assetTag} on ${data.scheduledDate}.`,
  );

  return {
    assetMaintenance: [newAm, ...state.assetMaintenance],
    auditLogs: [audit, ...state.auditLogs],
  };
}

export function handleCompleteAssetMaintenance(
  state: IMSState,
  actor: UserAccount,
  id: string,
  cost: number,
  notes: string,
): Partial<IMSState> {
  const am = state.assetMaintenance.find((a) => a.id === id);
  if (!am) return {};
  const updated = state.assetMaintenance.map((a) =>
    a.id === id
      ? {
          ...a,
          status: "Completed" as const,
          completedDate: new Date().toISOString().replace("T", " ").substring(0, 10),
          cost: cost || a.cost,
          notes: notes || a.notes,
        }
      : a,
  );
  const audit = createAuditLog(
    actor,
    "ASSET_MAINTENANCE_COMPLETED",
    "ASSET_MANAGEMENT",
    am.assetTag,
    `Completed ${am.type} for ${am.assetTag} (${am.currency} ${cost}). ${notes}`,
  );
  return { assetMaintenance: updated, auditLogs: [audit, ...state.auditLogs] };
}

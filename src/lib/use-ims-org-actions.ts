import { toast } from "sonner";
import { IMSState } from "./ims-store";
import {
  UserAccount,
  ServiceRequest,
  Announcement,
  ManagementDecision,
  COIDeclaration,
  SupplierContract,
  ProjectMilestone,
  AssetMaintenance,
} from "./ims-types";
import {
  handleSubmitServiceRequest,
  handleUpdateServiceRequest,
  handlePostAnnouncement,
  handleMarkDecisionStatus,
  handleSubmitCOI,
  handleAddSupplierContract,
  handleAddProjectMilestone,
  handleUpdateMilestoneStatus,
  handleAddAssetMaintenance,
  handleCompleteAssetMaintenance,
} from "./actions/org-actions";

/**
 * Builds the organisational governance action callbacks (service desk,
 * announcements, decisions, COI, supplier contracts, project milestones,
 * asset maintenance) as a single hook so the IMS context provider stays lean.
 *
 * Each callback captures the current render-closure `state` (same pattern the
 * existing context actions use) and applies the handler's partial patch.
 */
export function useIMSOrgActions(
  state: IMSState,
  currentUser: UserAccount,
  setState: (updater: (prev: IMSState) => IMSState) => void,
) {
  const submitServiceRequest = (
    data: {
      category: ServiceRequest["category"];
      title: string;
      description: string;
      priority: ServiceRequest["priority"];
    },
  ) => {
    if (!data.title.trim()) return;
    const patch = handleSubmitServiceRequest(state, currentUser, data);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success(`Service request ${patch.serviceRequests?.[0]?.reference ?? ""} submitted.`);
  };

  const updateServiceRequest = (
    id: string,
    status: ServiceRequest["status"],
    notes: string,
  ) => {
    const patch = handleUpdateServiceRequest(state, currentUser, id, status, notes);
    if (!patch.serviceRequests) return;
    setState((prev) => ({ ...prev, ...patch }));
    toast.success(`Service request updated: ${status}.`);
  };

  const postAnnouncement = (
    data: {
      scope: Announcement["scope"];
      title: string;
      body: string;
      audienceDepartmentId?: string;
      pinned: boolean;
    },
  ) => {
    if (!data.title.trim() || !data.body.trim()) return;
    const patch = handlePostAnnouncement(state, currentUser, data);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Announcement posted.");
  };

  const markDecisionStatus = (id: string, status: ManagementDecision["status"]) => {
    const patch = handleMarkDecisionStatus(state, currentUser, id, status);
    if (!patch.decisions) return;
    setState((prev) => ({ ...prev, ...patch }));
    toast.success(`Decision marked ${status}.`);
  };

  const submitCOI = (
    data: { relatedActivity: string; natureOfInterest: string; mitigatingAction: string },
  ) => {
    if (!data.relatedActivity.trim()) return;
    const patch = handleSubmitCOI(state, currentUser, data);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Conflict-of-interest declaration recorded.");
  };

  const addSupplierContract = (
    data: {
      supplierName: string;
      contractTitle: string;
      category: string;
      startDate: string;
      endDate: string;
      value: number;
      currency: string;
    },
  ) => {
    if (!data.supplierName.trim()) return;
    const patch = handleAddSupplierContract(state, currentUser, data);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Supplier contract registered.");
  };

  const addProjectMilestone = (
    data: { projectGrantId: string; milestone: string; targetDate: string },
  ) => {
    if (!data.milestone.trim()) return;
    const patch = handleAddProjectMilestone(state, currentUser, data);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Project milestone added.");
  };

  const updateMilestoneStatus = (
    id: string,
    status: ProjectMilestone["status"],
    notes: string,
  ) => {
    const patch = handleUpdateMilestoneStatus(state, currentUser, id, status, notes);
    if (!patch.projectMilestones) return;
    setState((prev) => ({ ...prev, ...patch }));
    toast.success(`Milestone updated: ${status}.`);
  };

  const addAssetMaintenance = (
    data: {
      assetId: string;
      assetTag: string;
      type: AssetMaintenance["type"];
      scheduledDate: string;
      performedBy: string;
      notes: string;
    },
  ) => {
    if (!data.assetId) return;
    const patch = handleAddAssetMaintenance(state, currentUser, data);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Asset maintenance scheduled.");
  };

  const completeAssetMaintenance = (id: string, cost: number, notes: string) => {
    const patch = handleCompleteAssetMaintenance(state, currentUser, id, cost, notes);
    if (!patch.assetMaintenance) return;
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Asset maintenance completed and recorded.");
  };

  return {
    submitServiceRequest,
    updateServiceRequest,
    postAnnouncement,
    markDecisionStatus,
    submitCOI,
    addSupplierContract,
    addProjectMilestone,
    updateMilestoneStatus,
    addAssetMaintenance,
    completeAssetMaintenance,
  };
}

export type IMSOrgActions = ReturnType<typeof useIMSOrgActions>;
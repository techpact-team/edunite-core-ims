import { IMSState } from "../ims-store";
import { UserAccount, AuditTrailLog, SystemNotification, ProfileChangeRequest } from "../ims-types";

export function createAuditLog(
  actor: UserAccount,
  action: string,
  recordType: string,
  recordRef: string,
  details: string,
): AuditTrailLog {
  return {
    id: `aud-${Date.now()}`,
    timestamp: new Date().toISOString().replace("T", " ").substring(0, 19),
    actorName: actor.name,
    actorRole: actor.role,
    action,
    recordType,
    recordRef,
    details,
    ipAddress: "192.168.1.15",
  };
}

export function handleProfileChangeSubmit(
  state: IMSState,
  actor: UserAccount,
  fieldName: string,
  oldValue: string,
  newValue: string,
  reason: string,
): Partial<IMSState> {
  const newReq: ProfileChangeRequest = {
    id: `pcr-${Date.now()}`,
    employeeId: actor.employeeId,
    employeeName: actor.name,
    fieldName,
    oldValue,
    newValue,
    reason,
    submittedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
    status: "Pending HR Review",
  };

  const notif: SystemNotification = {
    id: `notif-${Date.now()}`,
    recipientRole: "hr_admin",
    title: "Employee Profile Update Awaiting Review",
    description: `${actor.name} requested to update ${fieldName} from "${oldValue}" to "${newValue}".`,
    relatedRecordRef: actor.employeeId,
    module: "HR",
    createdAt: new Date().toISOString().replace("T", " ").substring(0, 16),
    read: false,
    urgency: "Important",
  };

  const audit = createAuditLog(
    actor,
    "PROFILE_CHANGE_SUBMITTED",
    "EMPLOYEE_PROFILE",
    actor.employeeId,
    `Requested change for ${fieldName} with reason: ${reason}`,
  );

  return {
    profileChangeRequests: [newReq, ...state.profileChangeRequests],
    notifications: [notif, ...state.notifications],
    auditLogs: [audit, ...state.auditLogs],
  };
}

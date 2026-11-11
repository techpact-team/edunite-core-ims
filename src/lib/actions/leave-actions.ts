import { IMSState } from "../ims-store";
import { UserAccount, LeaveRequest, SystemNotification, UserRole } from "../ims-types";
import { createAuditLog } from "./profile-actions";

export function handleLeaveSubmit(
  state: IMSState,
  actor: UserAccount,
  data: Omit<LeaveRequest, "id" | "reference" | "status" | "approvalFlow" | "createdAt">,
): Partial<IMSState> {
  const ref = `E2S-LVE-2025-${Math.floor(1000 + Math.random() * 9000)}`;
  const newLeave: LeaveRequest = {
    ...data,
    id: `lve-${Date.now()}`,
    reference: ref,
    status: "Submitted",
    approvalFlow: [
      {
        stage: "Supervisor",
        comments: "Awaiting supervisor endorsement and handover check.",
      },
    ],
    createdAt: new Date().toISOString().replace("T", " ").substring(0, 10),
  };

  const notif: SystemNotification = {
    id: `notif-${Date.now()}`,
    recipientRole: "supervisor",
    title: `New Leave Request from ${actor.name}`,
    description: `${actor.name} requested ${data.daysRequested} days ${data.leaveType} (${data.startDate} to ${data.endDate}). Handover: ${data.coveringColleague}`,
    relatedRecordRef: ref,
    module: "HR",
    createdAt: new Date().toISOString().replace("T", " ").substring(0, 16),
    read: false,
    urgency: "Normal",
  };

  const audit = createAuditLog(
    actor,
    "SUBMIT_LEAVE_REQUEST",
    "LEAVE_MANAGEMENT",
    ref,
    `Submitted ${data.daysRequested} days ${data.leaveType}`,
  );

  return {
    leaveRequests: [newLeave, ...state.leaveRequests],
    notifications: [notif, ...state.notifications],
    auditLogs: [audit, ...state.auditLogs],
  };
}

export function handleLeaveReview(
  state: IMSState,
  actor: UserAccount,
  requestId: string,
  action:
    "Supervisor Approved" | "HR Validated" | "Approved" | "Rejected" | "Returned for Correction",
  comments: string,
): Partial<IMSState> {
  const req = state.leaveRequests.find((l) => l.id === requestId);
  if (!req) return {};

  let recipientRole: UserRole | undefined = undefined;
  if (action === "Supervisor Approved") recipientRole = "hr_admin";
  else if (action === "HR Validated") recipientRole = "executive_director";

  let updatedUsers = [...state.users];
  if (action === "Approved") {
    updatedUsers = updatedUsers.map((u) => {
      if (u.employeeId === req.employeeId) {
        return {
          ...u,
          leaveBalance: {
            ...u.leaveBalance,
            annual: Math.max(0, u.leaveBalance.annual - req.daysRequested),
          },
        };
      }
      return u;
    });
  }

  const updatedFlow = [
    ...req.approvalFlow,
    {
      stage:
        action === "Supervisor Approved"
          ? ("HR" as const)
          : action === "HR Validated"
            ? ("Management" as const)
            : ("Completed" as const),
      reviewedBy: actor.name,
      actionDate: new Date().toISOString().replace("T", " ").substring(0, 16),
      comments,
    },
  ];

  const updatedLeaves = state.leaveRequests.map((l) =>
    l.id === requestId ? { ...l, status: action, approvalFlow: updatedFlow } : l,
  );

  const notifs: SystemNotification[] = [
    {
      id: `notif-${Date.now()}-emp`,
      recipientEmployeeId: req.employeeId,
      title: `Leave Request ${action}`,
      description: `Your leave ${req.reference} was marked ${action} by ${actor.name}. ${comments}`,
      relatedRecordRef: req.reference,
      module: "HR",
      createdAt: new Date().toISOString().replace("T", " ").substring(0, 16),
      read: false,
      urgency: action === "Approved" ? "Normal" : "Important",
    },
  ];

  if (recipientRole) {
    notifs.push({
      id: `notif-${Date.now()}-role`,
      recipientRole,
      title: `Leave Request Awaiting Your Action (${req.reference})`,
      description: `${req.employeeName} leave has reached your approval stage.`,
      relatedRecordRef: req.reference,
      module: "HR",
      createdAt: new Date().toISOString().replace("T", " ").substring(0, 16),
      read: false,
      urgency: "Important",
    });
  }

  const audit = createAuditLog(
    actor,
    `LEAVE_${action.toUpperCase().replace(/\s+/g, "_")}`,
    "LEAVE_MANAGEMENT",
    req.reference,
    `${action} by ${actor.name} (${actor.role}): ${comments}`,
  );

  return {
    users: updatedUsers,
    leaveRequests: updatedLeaves,
    notifications: [...notifs, ...state.notifications],
    auditLogs: [audit, ...state.auditLogs],
  };
}

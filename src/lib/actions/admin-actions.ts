import { IMSState } from "../ims-store";
import {
  UserAccount,
  AuditTrailLog,
  SystemNotification,
  ManagedUser,
  RoleDefinition,
  EmailTemplate,
  EmailLog,
  OrgSettings,
  EmployeeIdConfig,
  AccountStatus,
  UserRole,
} from "../ims-types";
import { createAuditLog } from "./profile-actions";

const now = () => new Date().toISOString().replace("T", " ").substring(0, 16);

function makeNotif(
  recipientRole: SystemNotification["recipientRole"] | undefined,
  title: string,
  description: string,
  ref: string,
  module: SystemNotification["module"],
  urgency: SystemNotification["urgency"] = "Normal",
): SystemNotification {
  const base: SystemNotification = {
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title,
    description,
    relatedRecordRef: ref,
    module,
    createdAt: now(),
    read: false,
    urgency,
  };
  if (recipientRole) base.recipientRole = recipientRole;
  return base;
}

/* ---------- Organisation settings ---------- */

export function handleUpdateOrgSettings(
  state: IMSState,
  actor: UserAccount,
  settings: OrgSettings,
): Partial<IMSState> {
  const audit = createAuditLog(
    actor,
    "ORG_SETTINGS_UPDATED",
    "SYSTEM_CONFIGURATION",
    "org-settings",
    `Organisation profile & branding updated by ${actor.name}.`,
  );
  return {
    orgSettings: settings,
    auditLogs: [audit, ...state.auditLogs],
  };
}

/* ---------- Employee ID generation ---------- */

export function handleUpdateEmployeeIdConfig(
  state: IMSState,
  actor: UserAccount,
  config: EmployeeIdConfig,
): Partial<IMSState> {
  const audit = createAuditLog(
    actor,
    "EMPLOYEE_ID_CONFIG_UPDATED",
    "SYSTEM_CONFIGURATION",
    "employee-id-config",
    `Employee ID format set to prefix "${config.prefix}", ${config.digits} digits, dept prefix ${config.useDeptPrefix ? "on" : "off"}. IDs are ${config.reuseAfterDeparture ? "reusable" : "permanent (not reused)"}.`,
  );
  return {
    employeeIdConfig: config,
    auditLogs: [audit, ...state.auditLogs],
  };
}

export function generateNextEmployeeId(
  config: EmployeeIdConfig,
  deptCode?: string,
): { id: string; nextSequence: number } {
  const num = config.nextSequence;
  const padded = String(num).padStart(config.digits, "0");
  const segment = config.useDeptPrefix && deptCode ? `-${deptCode.toUpperCase()}` : "";
  const id = `${config.prefix}${segment}-${padded}`;
  return { id, nextSequence: num + 1 };
}

/* ---------- User account management ---------- */

export function handleCreateUser(
  state: IMSState,
  actor: UserAccount,
  data: {
    name: string;
    email: string;
    departmentId: string;
    position: string;
    role: UserRole;
    staffId?: string;
  },
): Partial<IMSState> {
  const dept = state.departments.find((d) => d.id === data.departmentId);
  let staffId = data.staffId?.trim();
  let nextSeq = state.employeeIdConfig.nextSequence;
  if (!staffId) {
    const gen = generateNextEmployeeId(state.employeeIdConfig, dept?.code);
    staffId = gen.id;
    nextSeq = gen.nextSequence;
  }
  const user: ManagedUser = {
    id: `mu-${Date.now()}`,
    staffId,
    name: data.name,
    email: data.email,
    departmentId: data.departmentId,
    position: data.position,
    role: data.role,
    accountStatus: "Invitation Pending",
    lastLogin: null,
    createdAt: now().substring(0, 10),
  };
  const audit = createAuditLog(
    actor,
    "USER_ACCOUNT_CREATED",
    "USER_MANAGEMENT",
    staffId,
    `Created account for ${data.name} (${data.email}) as ${data.role}. Invitation pending.`,
  );
  const notif = makeNotif(
    undefined,
    "New account invitation queued",
    `Account invitation for ${data.name} (${data.email}) has been queued for delivery.`,
    staffId,
    "Compliance",
    "Important",
  );
  const emailLog: EmailLog = {
    id: `eml-${Date.now()}`,
    recipient: data.email,
    category: "Account Invitation",
    subject: "Your Edunite2Serve IMS account is ready",
    sentAt: now(),
    relatedRef: staffId,
    status: "Queued",
    failureReason: null,
  };
  return {
    managedUsers: [user, ...state.managedUsers],
    employeeIdConfig: { ...state.employeeIdConfig, nextSequence: nextSeq },
    auditLogs: [audit, ...state.auditLogs],
    notifications: [notif, ...state.notifications],
    emailLogs: [emailLog, ...state.emailLogs],
  };
}

export function handleUpdateUserStatus(
  state: IMSState,
  actor: UserAccount,
  userId: string,
  status: AccountStatus,
): Partial<IMSState> {
  const user = state.managedUsers.find((u) => u.id === userId);
  if (!user) return {};
  const updated = state.managedUsers.map((u) =>
    u.id === userId ? { ...u, accountStatus: status } : u,
  );
  const audit = createAuditLog(
    actor,
    `USER_STATUS_${status.toUpperCase().replace(/\s+/g, "_")}`,
    "USER_MANAGEMENT",
    user.staffId,
    `Account ${user.name} (${user.email}) marked ${status}.`,
  );
  const notif = makeNotif(
    undefined,
    `Account ${status}`,
    `The account for ${user.name} has been marked ${status} by ${actor.name}.`,
    user.staffId,
    "Compliance",
    status === "Suspended" || status === "Deactivated" ? "Urgent Action Required" : "Normal",
  );
  return {
    managedUsers: updated,
    auditLogs: [audit, ...state.auditLogs],
    notifications: [notif, ...state.notifications],
  };
}

export function handleUpdateUserRole(
  state: IMSState,
  actor: UserAccount,
  userId: string,
  role: UserRole,
  departmentId: string,
  position: string,
): Partial<IMSState> {
  const user = state.managedUsers.find((u) => u.id === userId);
  if (!user) return {};
  const prev = `${user.role} / ${user.position}`;
  const updated = state.managedUsers.map((u) =>
    u.id === userId ? { ...u, role, departmentId, position } : u,
  );
  const audit = createAuditLog(
    actor,
    "USER_ROLE_UPDATED",
    "USER_MANAGEMENT",
    user.staffId,
    `Role/assignment for ${user.name} changed from ${prev} to ${role} / ${position}.`,
  );
  const notif = makeNotif(
    undefined,
    "Role / department assignment updated",
    `${user.name}'s assignment was updated to ${role} / ${position} by ${actor.name}.`,
    user.staffId,
    "Compliance",
    "Important",
  );
  return {
    managedUsers: updated,
    auditLogs: [audit, ...state.auditLogs],
    notifications: [notif, ...state.notifications],
  };
}

export function handleSendPasswordReset(
  state: IMSState,
  actor: UserAccount,
  userId: string,
): Partial<IMSState> {
  const user = state.managedUsers.find((u) => u.id === userId);
  if (!user) return {};
  const updated = state.managedUsers.map((u) =>
    u.id === userId ? { ...u, accountStatus: "Password Reset Required" as const } : u,
  );
  const audit = createAuditLog(
    actor,
    "PASSWORD_RESET_INITIATED",
    "USER_MANAGEMENT",
    user.staffId,
    `Secure password reset initiated for ${user.name} (${user.email}). Reset link sent via verified email.`,
  );
  const emailLog: EmailLog = {
    id: `eml-${Date.now()}`,
    recipient: user.email,
    category: "Password Reset",
    subject: "Reset your Edunite2Serve IMS password",
    sentAt: now(),
    relatedRef: user.staffId,
    status: "Queued",
    failureReason: null,
  };
  return {
    managedUsers: updated,
    auditLogs: [audit, ...state.auditLogs],
    emailLogs: [emailLog, ...state.emailLogs],
  };
}

export function handleResendInvitation(
  state: IMSState,
  actor: UserAccount,
  userId: string,
): Partial<IMSState> {
  const user = state.managedUsers.find((u) => u.id === userId);
  if (!user) return {};
  const audit = createAuditLog(
    actor,
    "INVITATION_RESENT",
    "USER_MANAGEMENT",
    user.staffId,
    `Account invitation resent to ${user.name} (${user.email}).`,
  );
  const emailLog: EmailLog = {
    id: `eml-${Date.now()}`,
    recipient: user.email,
    category: "Account Invitation",
    subject: "Your Edunite2Serve IMS account is ready",
    sentAt: now(),
    relatedRef: user.staffId,
    status: "Queued",
    failureReason: null,
  };
  return {
    auditLogs: [audit, ...state.auditLogs],
    emailLogs: [emailLog, ...state.emailLogs],
  };
}

export function handleDeleteUser(
  state: IMSState,
  actor: UserAccount,
  userId: string,
): Partial<IMSState> {
  const user = state.managedUsers.find((u) => u.id === userId);
  if (!user) return {};

  if (user.role === "system_admin" || (user.role as string) === "super_admin") {
    return {};
  }

  const updatedManagedUsers = state.managedUsers.filter((u) => u.id !== userId);
  const updatedUsers = state.users.filter((u) => u.id !== userId && u.email !== user.email);

  const audit = createAuditLog(
    actor,
    "USER_ACCOUNT_DELETED",
    "USER_MANAGEMENT",
    user.staffId,
    `Deleted account and credentials for ${user.name} (${user.email}).`,
  );

  return {
    managedUsers: updatedManagedUsers,
    users: updatedUsers,
    auditLogs: [audit, ...state.auditLogs],
  };
}

/* ---------- Department management ---------- */

export function handleUpdateDepartment(
  state: IMSState,
  actor: UserAccount,
  deptId: string,
  patch: { name: string; description: string; headEmployeeId: string; active: boolean },
): Partial<IMSState> {
  const dept = state.departments.find((d) => d.id === deptId);
  if (!dept) return {};
  const head = state.users.find((u) => u.id === patch.headEmployeeId);
  const updated = state.departments.map((d) =>
    d.id === deptId
      ? {
          ...d,
          name: patch.name,
          description: patch.description,
          headEmployeeId: patch.headEmployeeId,
          headName: head?.name ?? d.headName,
          active: patch.active,
        }
      : d,
  );
  const audit = createAuditLog(
    actor,
    "DEPARTMENT_UPDATED",
    "ORGANIZATION_STRUCTURE",
    dept.code,
    `Department ${patch.name} updated by ${actor.name}. Active: ${patch.active}.`,
  );
  return {
    departments: updated,
    auditLogs: [audit, ...state.auditLogs],
  };
}

/* ---------- Roles & permissions ---------- */

export function handleSaveRole(
  state: IMSState,
  actor: UserAccount,
  role: RoleDefinition,
): Partial<IMSState> {
  const exists = state.roleDefinitions.some((r) => r.id === role.id);
  const updated = exists
    ? state.roleDefinitions.map((r) => (r.id === role.id ? role : r))
    : [...state.roleDefinitions, role];
  const audit = createAuditLog(
    actor,
    exists ? "ROLE_UPDATED" : "ROLE_CREATED",
    "ROLE_PERMISSIONS",
    role.name,
    `${exists ? "Updated" : "Created"} role ${role.name}. Modules: ${role.moduleAccess.join(", ")}.`,
  );
  return {
    roleDefinitions: updated,
    auditLogs: [audit, ...state.auditLogs],
  };
}

export function handleToggleRoleActive(
  state: IMSState,
  actor: UserAccount,
  roleId: string,
): Partial<IMSState> {
  const role = state.roleDefinitions.find((r) => r.id === roleId);
  if (!role) return {};
  const updated = state.roleDefinitions.map((r) =>
    r.id === roleId ? { ...r, active: !r.active } : r,
  );
  const audit = createAuditLog(
    actor,
    "ROLE_TOGGLED",
    "ROLE_PERMISSIONS",
    role.name,
    `Role ${role.name} ${role.active ? "deactivated" : "activated"} by ${actor.name}.`,
  );
  return {
    roleDefinitions: updated,
    auditLogs: [audit, ...state.auditLogs],
  };
}

/* ---------- Email templates & logs ---------- */

export function handleSaveEmailTemplate(
  state: IMSState,
  actor: UserAccount,
  tpl: EmailTemplate,
): Partial<IMSState> {
  const exists = state.emailTemplates.some((t) => t.id === tpl.id);
  const updated = exists
    ? state.emailTemplates.map((t) => (t.id === tpl.id ? tpl : t))
    : [...state.emailTemplates, tpl];
  const audit = createAuditLog(
    actor,
    "EMAIL_TEMPLATE_UPDATED",
    "SYSTEM_CONFIGURATION",
    tpl.category,
    `${exists ? "Updated" : "Created"} email template for ${tpl.category}. Enabled: ${tpl.enabled}.`,
  );
  return {
    emailTemplates: updated,
    auditLogs: [audit, ...state.auditLogs],
  };
}

export function handleSendTestEmail(
  state: IMSState,
  actor: UserAccount,
  templateId: string,
  recipient: string,
): Partial<IMSState> {
  const tpl = state.emailTemplates.find((t) => t.id === templateId);
  if (!tpl) return {};
  const audit = createAuditLog(
    actor,
    "TEST_EMAIL_SENT",
    "EMAIL_NOTIFICATIONS",
    tpl.category,
    `Test email "${tpl.subject}" sent to ${recipient} by ${actor.name}.`,
  );
  const log: EmailLog = {
    id: `eml-${Date.now()}`,
    recipient,
    category: tpl.category,
    subject: tpl.subject,
    sentAt: now(),
    relatedRef: "TEST",
    status: "Sent",
    failureReason: null,
  };
  return {
    auditLogs: [audit, ...state.auditLogs],
    emailLogs: [log, ...state.emailLogs],
  };
}

export function handleRetryEmail(
  state: IMSState,
  actor: UserAccount,
  emailId: string,
): Partial<IMSState> {
  const email = state.emailLogs.find((e) => e.id === emailId);
  if (!email) return {};
  const updated = state.emailLogs.map((e) =>
    e.id === emailId ? { ...e, status: "Retrying" as const } : e,
  );
  const audit = createAuditLog(
    actor,
    "EMAIL_RETRY_QUEUED",
    "EMAIL_NOTIFICATIONS",
    email.id,
    `Retry queued for failed email to ${email.recipient} (${email.category}).`,
  );
  return {
    emailLogs: updated,
    auditLogs: [audit, ...state.auditLogs],
  };
}

/* ---------- Email log status update (after real SMTP send) ---------- */

export function setEmailLogStatus(
  logs: EmailLog[],
  emailId: string,
  status: EmailLog["status"],
  failureReason?: string,
): EmailLog[] {
  return logs.map((e) =>
    e.id === emailId ? { ...e, status, failureReason: failureReason ?? null } : e,
  );
}

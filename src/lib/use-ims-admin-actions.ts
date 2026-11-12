import { toast } from "sonner";
import { IMSState } from "./ims-store";
import {
  UserAccount,
  UserRole,
  AccountStatus,
  OrgSettings,
  EmployeeIdConfig,
  RoleDefinition,
  EmailTemplate,
} from "./ims-types";
import {
  handleUpdateOrgSettings,
  handleUpdateEmployeeIdConfig,
  handleCreateUser,
  handleUpdateUserStatus,
  handleUpdateUserRole,
  handleSendPasswordReset,
  handleResendInvitation,
  handleUpdateDepartment,
  handleSaveRole,
  handleToggleRoleActive,
  handleSaveEmailTemplate,
  handleSendTestEmail,
  handleRetryEmail,
} from "./actions/admin-actions";

export function useIMSAdminActions(
  state: IMSState,
  currentUser: UserAccount,
  setState: (updater: (prev: IMSState) => IMSState) => void,
) {
  const updateOrgSettings = (settings: OrgSettings) => {
    const patch = handleUpdateOrgSettings(state, currentUser, settings);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Organisation settings saved.");
  };

  const updateEmployeeIdConfig = (config: EmployeeIdConfig) => {
    const patch = handleUpdateEmployeeIdConfig(state, currentUser, config);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Employee ID generation settings saved.");
  };

  const createUser = (data: {
    name: string;
    email: string;
    departmentId: string;
    position: string;
    role: UserRole;
    staffId?: string;
  }) => {
    const patch = handleCreateUser(state, currentUser, data);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success(`Account created for ${data.name}. Invitation queued.`);
  };

  const updateUserStatus = (userId: string, status: AccountStatus) => {
    const patch = handleUpdateUserStatus(state, currentUser, userId, status);
    if (!patch.managedUsers) return;
    setState((prev) => ({ ...prev, ...patch }));
    toast.success(`Account marked ${status}.`);
  };

  const updateUserRole = (
    userId: string,
    role: UserRole,
    departmentId: string,
    position: string,
  ) => {
    const patch = handleUpdateUserRole(state, currentUser, userId, role, departmentId, position);
    if (!patch.managedUsers) return;
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Role and department assignment updated.");
  };

  const sendPasswordReset = (userId: string) => {
    const patch = handleSendPasswordReset(state, currentUser, userId);
    if (!patch.managedUsers) return;
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Secure password reset link queued for delivery.");
  };

  const resendInvitation = (userId: string) => {
    const patch = handleResendInvitation(state, currentUser, userId);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Invitation resent.");
  };

  const updateDepartment = (
    deptId: string,
    patch: { name: string; description: string; headEmployeeId: string; active: boolean },
  ) => {
    const p = handleUpdateDepartment(state, currentUser, deptId, patch);
    if (!p.departments) return;
    setState((prev) => ({ ...prev, ...p }));
    toast.success("Department updated.");
  };

  const saveRole = (role: RoleDefinition) => {
    const patch = handleSaveRole(state, currentUser, role);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success(`Role "${role.name}" saved.`);
  };

  const toggleRoleActive = (roleId: string) => {
    const patch = handleToggleRoleActive(state, currentUser, roleId);
    if (!patch.roleDefinitions) return;
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Role status toggled.");
  };

  const saveEmailTemplate = (tpl: EmailTemplate) => {
    const patch = handleSaveEmailTemplate(state, currentUser, tpl);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Email template saved.");
  };

  const sendTestEmail = (templateId: string, recipient: string) => {
    const patch = handleSendTestEmail(state, currentUser, templateId, recipient);
    setState((prev) => ({ ...prev, ...patch }));
    toast.success(`Test email queued to ${recipient}.`);
  };

  const retryEmail = (emailId: string) => {
    const patch = handleRetryEmail(state, currentUser, emailId);
    if (!patch.emailLogs) return;
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Email retry queued.");
  };

  return {
    updateOrgSettings,
    updateEmployeeIdConfig,
    createUser,
    updateUserStatus,
    updateUserRole,
    sendPasswordReset,
    resendInvitation,
    updateDepartment,
    saveRole,
    toggleRoleActive,
    saveEmailTemplate,
    sendTestEmail,
    retryEmail,
  };
}

export type IMSAdminActions = ReturnType<typeof useIMSAdminActions>;

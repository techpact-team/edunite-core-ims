import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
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
import { provisionUser } from "./auth-provisioning.functions";
import { sendPasswordResetEmailFn, sendInvitationEmailFn } from "./account-emails.functions";
import {
  handleUpdateOrgSettings,
  handleUpdateEmployeeIdConfig,
  handleCreateUser,
  handleUpdateUserStatus,
  handleUpdateUserRole,
  handleSendPasswordReset,
  handleResendInvitation,
  handleDeleteUser,
  handleUpdateDepartment,
  handleSaveRole,
  handleToggleRoleActive,
  handleSaveEmailTemplate,
  handleSendTestEmail,
  handleRetryEmail,
  generateNextEmployeeId,
  setEmailLogStatus,
} from "./actions/admin-actions";

export function useIMSAdminActions(
  state: IMSState,
  currentUser: UserAccount,
  setState: (updater: (prev: IMSState) => IMSState) => void,
) {
  const provisionUserFn = useServerFn(provisionUser);
  const sendPasswordResetEmailFnRpc = useServerFn(sendPasswordResetEmailFn);
  const sendInvitationEmailFnRpc = useServerFn(sendInvitationEmailFn);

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

  const createUser = async (data: {
    name: string;
    email: string;
    departmentId: string;
    position: string;
    role: UserRole;
    staffId?: string;
  }) => {
    // Resolve the staff ID (auto-generate if not supplied) before provisioning
    // so the Cloud account and the local roster share the same reference.
    const dept = state.departments.find((d) => d.id === data.departmentId);
    let staffId = data.staffId?.trim();
    let nextSeq = state.employeeIdConfig.nextSequence;
    if (!staffId) {
      const gen = generateNextEmployeeId(state.employeeIdConfig, dept?.code);
      staffId = gen.id;
      nextSeq = gen.nextSequence;
    }

    // 1. Create the real Cloud auth account + role + profile server-side.
    // useServerFn wraps a validated POST server fn so the input is passed via
    // the `data` key; the middleware-widened type otherwise rejects the payload.
    const result = await provisionUserFn({
      data: {
        email: data.email,
        name: data.name,
        role: data.role,
        departmentId: data.departmentId,
        position: data.position,
        staffId,
      },
    });

    if (!result.ok) {
      toast.error(`Account not created: ${result.error}`);
      return;
    }

    // 2. Only persist the local managed-user record once the Cloud account
    //    exists, so the roster never lists a user who cannot sign in.
    const patch = handleCreateUser(state, currentUser, { ...data, staffId });
    const emailLogId = patch.emailLogs?.[0]?.id;
    setState((prev) => ({
      ...prev,
      ...patch,
      employeeIdConfig: { ...prev.employeeIdConfig, nextSequence: nextSeq },
    }));

    // 3. Actually send the branded invitation email through Hostinger SMTP.
    //    The local email log starts as "Queued" (from handleCreateUser); we
    //    flip it to "Sent"/"Failed" once the SMTP call resolves.
    try {
      const dept = state.departments.find((d) => d.id === data.departmentId);
      const res = await sendInvitationEmailFnRpc({
        data: {
          name: data.name,
          email: data.email,
          role: data.role.replace(/_/g, " "),
          department: dept?.name ?? "—",
        },
      });
      if (emailLogId) {
        setState((prev) => ({
          ...prev,
          emailLogs: setEmailLogStatus(
            prev.emailLogs,
            emailLogId,
            res.success ? "Sent" : "Failed",
            res.error,
          ),
        }));
      }
      if (res.success) {
        toast.success(`Account created for ${data.name}. Invitation email sent.`);
      } else {
        toast.warning(
          `Account created for ${data.name}. Invitation email could not be sent: ${res.error}`,
          { duration: 8000 },
        );
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      toast.warning(
        `Account created for ${data.name}. Invitation email could not be sent: ${msg}`,
        { duration: 8000 },
      );
    }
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

  const sendPasswordReset = async (userId: string) => {
    const patch = handleSendPasswordReset(state, currentUser, userId);
    if (!patch.managedUsers || !patch.emailLogs) return;
    const user = state.managedUsers.find((u) => u.id === userId);
    const emailLogId = patch.emailLogs[0]?.id;
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Secure password reset link queued for delivery.");
    if (user) {
      const res = await sendPasswordResetEmailFnRpc({ data: { email: user.email } });
      if (emailLogId) {
        setState((prev) => ({
          ...prev,
          emailLogs: setEmailLogStatus(
            prev.emailLogs,
            emailLogId,
            res.success ? "Sent" : "Failed",
            res.error,
          ),
        }));
      }
      if (res.success) toast.success(`Password reset email sent to ${user.email}.`);
      else toast.error(`Reset email failed: ${res.error}`);
    }
  };

  const resendInvitation = async (userId: string) => {
    const patch = handleResendInvitation(state, currentUser, userId);
    const user = state.managedUsers.find((u) => u.id === userId);
    const emailLogId = patch.emailLogs?.[0]?.id;
    setState((prev) => ({ ...prev, ...patch }));
    toast.success("Invitation resent.");
    if (user) {
      const dept = state.departments.find((d) => d.id === user.departmentId);
      const res = await sendInvitationEmailFnRpc({
        data: {
          name: user.name,
          email: user.email,
          role: user.role.replace(/_/g, " "),
          department: dept?.name ?? "—",
        },
      });
      if (emailLogId) {
        setState((prev) => ({
          ...prev,
          emailLogs: setEmailLogStatus(
            prev.emailLogs,
            emailLogId,
            res.success ? "Sent" : "Failed",
            res.error,
          ),
        }));
      }
      if (res.success) toast.success(`Invitation email sent to ${user.email}.`);
      else toast.error(`Invitation email failed: ${res.error}`);
    }
  };

  const deleteUser = (userId: string) => {
    const user = state.managedUsers.find((u) => u.id === userId);
    if (!user) return;
    if (user.role === "system_admin" || user.email === "yohanechepe@gmail.com") {
      toast.error("The Superadmin account cannot be deleted.");
      return;
    }
    const patch = handleDeleteUser(state, currentUser, userId);
    if (patch.managedUsers) {
      setState((prev) => ({ ...prev, ...patch }));
      toast.success(`User ${user.name} (${user.email}) deleted.`);
    }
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

  const retryEmail = async (emailId: string) => {
    const target = state.emailLogs.find((e) => e.id === emailId);
    if (!target) return;
    const patch = handleRetryEmail(state, currentUser, emailId);
    setState((prev) => ({ ...prev, ...patch }));
    toast.info(`Retrying email to ${target.recipient}…`);

    try {
      let res: { success: boolean; error?: string };
      if (target.category.toLowerCase().includes("invitation")) {
        const user = state.managedUsers.find((u) => u.email === target.recipient);
        const dept = state.departments.find((d) => d.id === user?.departmentId);
        res = await sendInvitationEmailFnRpc({
          data: {
            name: user?.name ?? target.recipient.split("@")[0] ?? "Team member",
            email: target.recipient,
            role: (user?.role ?? "employee").replace(/_/g, " "),
            department: dept?.name ?? "—",
          },
        });
      } else if (target.category.toLowerCase().includes("reset")) {
        res = await sendPasswordResetEmailFnRpc({ data: { email: target.recipient } });
      } else {
        res = await sendInvitationEmailFnRpc({
          data: {
            name: target.recipient.split("@")[0] ?? "Team member",
            email: target.recipient,
            role: "employee",
            department: "Edunite2Serve",
          },
        });
      }

      setState((prev) => ({
        ...prev,
        emailLogs: setEmailLogStatus(
          prev.emailLogs,
          emailId,
          res.success ? "Sent" : "Failed",
          res.error,
        ),
      }));

      if (res.success) toast.success(`Email delivered to ${target.recipient}.`);
      else toast.error(`Email retry failed: ${res.error}`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setState((prev) => ({
        ...prev,
        emailLogs: setEmailLogStatus(prev.emailLogs, emailId, "Failed", msg),
      }));
      toast.error(`Email retry error: ${msg}`);
    }
  };

  return {
    updateOrgSettings,
    updateEmployeeIdConfig,
    createUser,
    updateUserStatus,
    updateUserRole,
    sendPasswordReset,
    resendInvitation,
    deleteUser,
    updateDepartment,
    saveRole,
    toggleRoleActive,
    saveEmailTemplate,
    sendTestEmail,
    retryEmail,
    clearEmailLogs: () => {
      setState((prev) => ({ ...prev, emailLogs: [] }));
      toast.success("Email delivery log cleared.");
    },
  };
}

export type IMSAdminActions = ReturnType<typeof useIMSAdminActions>;

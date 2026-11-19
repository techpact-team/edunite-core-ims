import { useState } from "react";
import { Users, Plus, Send, Ban, Power, KeyRound, Search, Trash2 } from "lucide-react";
import { useIMS } from "../../ims-context";
import {
  SectionCard,
  Field,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
  EmptyState,
  RefChip,
} from "../ui-primitives";
import { ROLE_OPTIONS } from "./shared";
import type { UserRole, AccountStatus } from "../../ims-types";

export function UserManagementPanel() {
  const {
    state,
    createUser,
    updateUserStatus,
    updateUserRole,
    sendPasswordReset,
    resendInvitation,
    deleteUser,
  } = useIMS();
  const [query, setQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editUser, setEditUser] = useState<string | null>(null);

  const filtered = state.managedUsers.filter((u) => {
    const q = query.toLowerCase();
    return (
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.staffId.toLowerCase().includes(q) ||
      u.position.toLowerCase().includes(q)
    );
  });

  return (
    <SectionCard
      title="User Accounts"
      description="Create accounts, assign roles & departments, manage status and send secure invitations."
      icon={Users}
      actions={
        <PrimaryButton onClick={() => setShowCreate((s) => !s)}>
          <Plus className="w-4 h-4" /> Add User
        </PrimaryButton>
      }
      bodyClassName="space-y-4"
    >
      {showCreate && (
        <CreateUserForm
          onCancel={() => setShowCreate(false)}
          onCreate={async (d) => {
            await createUser(d);
            setShowCreate(false);
          }}
        />
      )}

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            className="ims-input pl-9"
            placeholder="Search by name, email, Staff ID or position…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="overflow-x-auto -mx-5 px-5">
        <table className="w-full text-[15px]">
          <thead>
            <tr className="text-left text-[13px] text-muted-foreground uppercase tracking-wide border-b border-border">
              <th className="py-2.5 pr-4 font-semibold">Staff ID</th>
              <th className="py-2.5 pr-4 font-semibold">Name</th>
              <th className="py-2.5 pr-4 font-semibold">Email</th>
              <th className="py-2.5 pr-4 font-semibold">Department</th>
              <th className="py-2.5 pr-4 font-semibold">Position</th>
              <th className="py-2.5 pr-4 font-semibold">Role</th>
              <th className="py-2.5 pr-4 font-semibold">Status</th>
              <th className="py-2.5 pr-4 font-semibold">Last login</th>
              <th className="py-2.5 pr-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => {
              const dept = state.departments.find((d) => d.id === u.departmentId);
              return (
                <tr key={u.id} className="border-b border-border/60 hover:bg-muted/30">
                  <td className="py-2.5 pr-4">
                    <RefChip>{u.staffId}</RefChip>
                  </td>
                  <td className="py-2.5 pr-4 font-medium text-foreground">{u.name}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground">{u.email}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground">{dept?.name ?? "—"}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground">{u.position}</td>
                  <td className="py-2.5 pr-4">
                    <span className="text-[13px] font-semibold uppercase">
                      {u.role.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4">
                    <StatusBadge status={u.accountStatus} />
                  </td>
                  <td className="py-2.5 pr-4 text-[13px] text-muted-foreground">
                    {u.lastLogin ?? "—"}
                  </td>
                  <td className="py-2.5 pr-4">
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      {u.accountStatus === "Invitation Pending" && (
                        <button
                          title="Resend invitation"
                          onClick={() => resendInvitation(u.id)}
                          className="p-1.5 rounded-md border border-border bg-card text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      )}
                      {u.accountStatus === "Active" && (
                        <button
                          title="Suspend"
                          onClick={() => updateUserStatus(u.id, "Suspended")}
                          className="p-1.5 rounded-md border border-border bg-card text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
                        >
                          <Ban className="w-4 h-4" />
                        </button>
                      )}
                      {u.accountStatus === "Suspended" && (
                        <button
                          title="Reactivate"
                          onClick={() => updateUserStatus(u.id, "Active")}
                          className="p-1.5 rounded-md border border-border bg-card text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
                        >
                          <Power className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        title="Password reset"
                        onClick={() => sendPasswordReset(u.id)}
                        className="p-1.5 rounded-md border border-border bg-card text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
                      >
                        <KeyRound className="w-4 h-4" />
                      </button>
                      <button
                        title="Edit role"
                        onClick={() => setEditUser(editUser === u.id ? null : u.id)}
                        className="p-1.5 rounded-md border border-border bg-card text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
                      >
                        <Users className="w-4 h-4" />
                      </button>
                      {u.role !== "system_admin" && (u.role as string) !== "super_admin" && (
                        <button
                          title="Delete user"
                          onClick={() => {
                            if (window.confirm(`Permanently remove ${u.name} (${u.email})?`)) {
                              deleteUser(u.id);
                            }
                          }}
                          className="p-1.5 rounded-md border border-destructive/30 bg-card text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && <EmptyState message="No users match your search." />}
      </div>

      {editUser && (
        <EditRoleForm
          userId={editUser}
          onSave={(r, d, p) => {
            updateUserRole(editUser, r, d, p);
            setEditUser(null);
          }}
          onCancel={() => setEditUser(null)}
        />
      )}
    </SectionCard>
  );
}

function CreateUserForm({
  onCreate,
  onCancel,
}: {
  onCreate: (d: {
    name: string;
    email: string;
    departmentId: string;
    position: string;
    role: UserRole;
    staffId?: string;
  }) => void;
  onCancel: () => void;
}) {
  const { state } = useIMS();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [departmentId, setDepartmentId] = useState(state.departments[0]?.id ?? "");
  const [position, setPosition] = useState("");
  const [role, setRole] = useState<UserRole>("employee");
  const [staffId, setStaffId] = useState("");

  const valid = name.trim() && email.trim() && departmentId && position.trim();

  return (
    <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-4">
      <h4 className="font-bold text-[16px] text-foreground">Create new user account</h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Full name" required>
          <input className="ims-input" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Official email" required>
          <input
            className="ims-input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Department" required>
          <select
            className="ims-input"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
          >
            {state.departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Position / job title" required>
          <input
            className="ims-input"
            value={position}
            onChange={(e) => setPosition(e.target.value)}
          />
        </Field>
        <Field label="Assigned role" required>
          <select
            className="ims-input"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
          >
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Staff ID (leave blank to auto-generate)">
          <input
            className="ims-input"
            value={staffId}
            onChange={(e) => setStaffId(e.target.value)}
            placeholder="Auto-generated"
          />
        </Field>
      </div>
      <div className="flex items-center gap-2">
        <PrimaryButton
          disabled={!valid}
          onClick={() => {
            const trimmed = staffId.trim();
            onCreate({
              name: name.trim(),
              email: email.trim(),
              departmentId,
              position: position.trim(),
              role,
              ...(trimmed ? { staffId: trimmed } : {}),
            });
          }}
        >
          <Plus className="w-4 h-4" /> Create & Send Invitation
        </PrimaryButton>
        <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>
      </div>
    </div>
  );
}

function EditRoleForm({
  userId,
  onSave,
  onCancel,
}: {
  userId: string;
  onSave: (role: UserRole, dept: string, pos: string) => void;
  onCancel: () => void;
}) {
  const { state } = useIMS();
  const user = state.managedUsers.find((u) => u.id === userId);
  const [role, setRole] = useState<UserRole>(user?.role ?? "employee");
  const [departmentId, setDepartmentId] = useState(user?.departmentId ?? "");
  const [position, setPosition] = useState(user?.position ?? "");

  if (!user) return null;

  return (
    <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-4">
      <h4 className="font-bold text-[16px] text-foreground">
        Update role & assignment — {user.name} <RefChip>{user.staffId}</RefChip>
      </h4>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Field label="Role" required>
          <select
            className="ims-input"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
          >
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Department" required>
          <select
            className="ims-input"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
          >
            {state.departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Position" required>
          <input
            className="ims-input"
            value={position}
            onChange={(e) => setPosition(e.target.value)}
          />
        </Field>
      </div>
      <div className="flex items-center gap-2">
        <PrimaryButton onClick={() => onSave(role, departmentId, position)}>
          Save Assignment
        </PrimaryButton>
        <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>
      </div>
    </div>
  );
}

import React from "react";
import type { SubTab } from "../ui-primitives";
import type { UserRole } from "../../ims-types";

export const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: "system_admin", label: "System Administrator" },
  { value: "executive_director", label: "Executive Director" },
  { value: "hr_admin", label: "HR Administrator" },
  { value: "admin_finance", label: "Admin Finance / Finance Manager" },
  { value: "staff_finance", label: "Staff Finance / Finance Officer" },
  { value: "management_finance", label: "Management Finance / Reviewer" },
  { value: "supervisor", label: "Supervisor / Department Head" },
  { value: "employee", label: "Employee / Self-Service" },
  { value: "auditor", label: "Auditor / Compliance Reviewer" },
];

export const SETTINGS_TABS: SubTab[] = [
  { id: "org", label: "Organisation" },
  { id: "emp-id", label: "Employee ID" },
  { id: "users", label: "User Accounts" },
  { id: "departments", label: "Departments" },
  { id: "roles", label: "Roles & Permissions" },
  { id: "workflow", label: "Master Workflow" },
  { id: "email-templates", label: "Email Templates" },
  { id: "email-log", label: "Email Delivery" },
  { id: "admin-audit", label: "Admin Audit Trail" },
];

export function IconAction({
  title,
  icon: Icon,
  onClick,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      className="p-1.5 rounded-md border border-border bg-card text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
    >
      <Icon className="w-4 h-4" />
    </button>
  );
}

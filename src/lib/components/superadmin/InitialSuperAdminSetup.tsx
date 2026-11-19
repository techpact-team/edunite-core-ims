import { useState, useEffect } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Shield,
  CheckCircle2,
  Lock,
  Users,
  Building2,
  UserCheck,
  Mail,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  KeyRound,
  FileText,
  Workflow,
  Wrench,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { displayNameFromEmail } from "@/lib/display-name";
import {
  getSetupStatusFn,
  activateInitialSuperAdminFn,
  repairSuperAdminPrivilegesFn,
  type SetupStatus,
} from "@/lib/superadmin-setup.functions";

const SUPER_ADMIN_PRIVILEGES = [
  {
    icon: Users,
    title: "Manage Staff",
    description: "Create, view, and maintain official staff records across all departments.",
  },
  {
    icon: UserCheck,
    title: "Manage User Accounts",
    description:
      "Link staff records to authentication accounts, review status, and manage sign-in access.",
  },
  {
    icon: Building2,
    title: "Add & Edit Departments",
    description:
      "Create new organizational units and configure department leads as Edunite2Serve grows.",
  },
  {
    icon: FileText,
    title: "Add & Edit Staff Positions",
    description: "Establish and assign official organizational roles and job descriptions.",
  },
  {
    icon: Sparkles,
    title: "Assign Dashboards",
    description: "Route authorized staff to their respective role-specific workspaces.",
  },
  {
    icon: Shield,
    title: "Manage Roles & Permissions",
    description: "Configure role-based access control (RBAC) with backend-enforced permissions.",
  },
  {
    icon: Mail,
    title: "Send & Manage Invitations",
    description:
      "Dispatch secure account setup invitations and track delivery and activation status.",
  },
  {
    icon: Lock,
    title: "Suspend & Reactivate Accounts",
    description:
      "Safely control login access during staff transitions, departures, or security reviews.",
  },
  {
    icon: KeyRound,
    title: "Manage Organization Settings",
    description:
      "Maintain branding, verified contact info, Africa/Blantyre timezone, and system preferences.",
  },
  {
    icon: Workflow,
    title: "Configure Workflow Routing",
    description:
      "Manage W01–W08 organizational handoffs and monitor task progression across departments.",
  },
  {
    icon: FileText,
    title: "Review Security & Audit History",
    description: "Inspect protected activity logs, permission changes, and access-denied events.",
  },
  {
    icon: Wrench,
    title: "System Maintenance",
    description: "Monitor connectivity, service health, and supported administrative tools.",
  },
];

export function InitialSuperAdminSetup() {
  const navigate = useNavigate();
  const getSetupStatus = useServerFn(getSetupStatusFn);
  const activateInitialSuperAdmin = useServerFn(activateInitialSuperAdminFn);
  const repairSuperAdminPrivileges = useServerFn(repairSuperAdminPrivilegesFn);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<SetupStatus | null>(null);
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [activatedSuccess, setActivatedSuccess] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const { data: authData } = await supabase.auth.getUser();
        if (mounted) setSessionUser(authData?.user ?? null);

        const res = await getSetupStatus();
        if (mounted) setStatus(res);
      } catch (err) {
        console.error("[Setup] load error:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, []);

  const authenticatedEmail = sessionUser?.email || "";
  const displayAdminName = authenticatedEmail
    ? displayNameFromEmail(authenticatedEmail)
    : "Administrator";

  const isCurrentUserActiveSuperAdmin =
    Boolean(status?.hasActiveSuperAdmin) &&
    Boolean(authenticatedEmail) &&
    status?.activeSuperAdminEmail?.toLowerCase() === authenticatedEmail.toLowerCase();

  const handleActivate = async () => {
    if (!confirmed) {
      toast.error(
        "Please confirm that you understand the Super Admin responsibilities before activating.",
      );
      return;
    }

    if (!sessionUser) {
      toast.error("A verified sign-in session is required. Please sign in first.");
      navigate({ to: "/auth" });
      return;
    }

    setSubmitting(true);
    try {
      const res = await activateInitialSuperAdmin({
        data: { confirmationPhrase: "CONFIRM_SUPER_ADMIN" },
      });
      if (res.ok) {
        setActivatedSuccess(true);
        toast.success("Your Super Admin account is ready.");
        setTimeout(() => {
          window.location.href = "/app";
        }, 1200);
      } else {
        toast.error(res.error || "Activation failed.");
      }
    } catch (e: any) {
      toast.error(e?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRepair = async () => {
    setSubmitting(true);
    try {
      const res = await repairSuperAdminPrivileges();
      if (res.ok) {
        toast.success("Super Admin privileges verified and ready.");
        setTimeout(() => {
          window.location.href = "/app";
        }, 1000);
      } else {
        toast.error(res.error || "Verification could not be completed.");
      }
    } catch (e: any) {
      toast.error(e?.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9FC] text-[#172B3A] p-6">
        <div className="text-center space-y-3">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-[#008A65] border-t-transparent" />
          <p className="text-sm font-semibold text-slate-600">Checking system setup status...</p>
        </div>
      </div>
    );
  }

  // State A: Already initialized, caller is NOT the active superadmin
  if (status?.isInitialized && !isCurrentUserActiveSuperAdmin && !activatedSuccess) {
    return (
      <div className="min-h-screen bg-[#f6f9ff] text-[#172B3A] flex flex-col justify-between p-4 sm:p-8 font-sans">
        <div className="max-w-2xl mx-auto w-full pt-10">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-50 text-[#008A65] shadow-sm mb-4 border border-emerald-100">
              <Shield className="w-8 h-8" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#172B3A] tracking-tight">
              EMIS Initial Setup Completed
            </h1>
            <p className="text-sm text-slate-600 mt-2 max-w-lg mx-auto">
              Edunite2Serve EMIS has already been initialized with an authorized Super Admin
              account. Initial setup is permanently locked.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm">
              <Lock className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-[#172B3A]">System Security Enforcement</p>
                <p className="text-slate-600 text-xs leading-relaxed">
                  To prevent unauthorized privilege takeover, the one-time setup interface cannot be
                  accessed again once completed. All future staff, department, and access management
                  is conducted from inside the Super Admin Overview.
                </p>
              </div>
            </div>

            {status.superAdminEmail && (
              <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-100 text-sm space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#008A65]">
                  Active Super Admin on File
                </p>
                <p className="font-semibold text-slate-900">{status.superAdminEmail}</p>
                {status.initializedAt && (
                  <p className="text-xs text-slate-500">
                    Initialized on{" "}
                    {new Date(status.initializedAt).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                )}
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                to="/auth"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#008A65] hover:bg-[#007F86] text-white font-bold text-sm shadow-sm transition"
              >
                Sign In as Super Admin <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/app"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm transition"
              >
                Go to Application Workspace
              </Link>
            </div>
          </div>
        </div>

        <footer className="text-center text-xs text-slate-400 py-6">
          Edunite2Serve Integrated Management System (EMIS) — Enterprise for Wholeness
        </footer>
      </div>
    );
  }

  // State B: Caller is already the active Super Admin -> Offer immediate entrance or privilege check
  if (isCurrentUserActiveSuperAdmin || activatedSuccess) {
    return (
      <div className="min-h-screen bg-[#f6f9ff] text-[#172B3A] flex flex-col justify-between p-4 sm:p-8 font-sans">
        <div className="max-w-2xl mx-auto w-full pt-10">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-100 text-[#008A65] shadow-sm mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#172B3A] tracking-tight">
              Your Super Admin account is ready.
            </h1>
            <p className="text-sm text-slate-600 mt-2 max-w-lg mx-auto">
              Your account has full administrative access to manage staff, departments, dashboard
              assignments, and system settings.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 uppercase tracking-wider font-bold">
                <span>Verified Identity</span>
                <span className="text-[#008A65] flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Active & Authorized
                </span>
              </div>
              <p className="text-lg font-bold text-[#172B3A]">{displayAdminName}</p>
              <p className="text-xs text-slate-600">{authenticatedEmail}</p>
              <div className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                Role: Super Admin
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                to="/app"
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#008A65] hover:bg-[#007F86] text-white font-bold text-sm shadow-sm transition"
              >
                Open Super Admin Overview <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={handleRepair}
                disabled={submitting}
                className="px-4 py-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition"
              >
                Verify Privileges
              </button>
            </div>
          </div>
        </div>

        <footer className="text-center text-xs text-slate-400 py-6">
          Edunite2Serve Integrated Management System (EMIS) — Enterprise for Wholeness
        </footer>
      </div>
    );
  }

  // State C: One-time Initial Setup flow (uninitialized system)
  return (
    <div className="min-h-screen bg-[#f6f9ff] text-[#172B3A] flex flex-col justify-between p-4 sm:p-8 font-sans">
      <div className="max-w-4xl mx-auto w-full pt-6 pb-12">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-50 text-[#008A65] shadow-sm mb-4 border border-emerald-100">
            <Shield className="w-8 h-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#172B3A] tracking-tight">
            Welcome to EMIS — Super Admin Setup
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-xl mx-auto">
            Set up the administrator who will manage Edunite2Serve's staff accounts, departments,
            and system access.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          {/* Section 1: Administrator Identity */}
          <div className="p-6 sm:p-8 border-b border-slate-100 bg-gradient-to-b from-slate-50/60 to-transparent space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#008A65]">
              <UserCheck className="w-4 h-4" /> Administrator Identity
            </div>
            {sessionUser ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-white border border-slate-200">
                <div>
                  <p className="text-xs text-slate-500 font-medium">Verified Account</p>
                  <p className="text-sm font-bold text-[#172B3A] truncate">{authenticatedEmail}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">Display Name</p>
                  <p className="text-sm font-bold text-[#172B3A]">{displayAdminName}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">System Role</p>
                  <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                    Super Admin
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Sign-in Required Before Activation</p>
                  <p className="text-xs mt-0.5">
                    To establish genuine ownership, sign in with the authorized account before
                    proceeding with initial activation.
                  </p>
                  <Link
                    to="/auth"
                    className="inline-flex items-center gap-1.5 mt-2 text-xs font-bold text-[#008A65] hover:underline"
                  >
                    Sign in to continue <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Section 2: Super Admin Privileges */}
          <div className="p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#172B3A]">
                  Predefined Super Admin Privileges
                </h3>
                <p className="text-xs text-slate-500">
                  Activating this account grants system-administration authority. Departmental
                  business-approval authority remains separate.
                </p>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 font-bold text-slate-600">
                12 System Responsibilities
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {SUPER_ADMIN_PRIVILEGES.map((priv, idx) => {
                const IconComponent = priv.icon;
                return (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition"
                  >
                    <div className="p-2 rounded-lg bg-emerald-100/60 text-[#008A65] shrink-0 mt-0.5">
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#172B3A]">{priv.title}</p>
                      <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
                        {priv.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 3: Access Guardrails */}
          <div className="px-6 sm:px-8 pb-6">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5 text-slate-600">
              <div className="flex items-center gap-2 font-bold text-[#172B3A]">
                <ShieldAlert className="w-4 h-4 text-emerald-700" />
                Segregation of Duties & Business Restrictions
              </div>
              <p>
                The Super Admin manages accounts, permissions, departments, and system settings. To
                maintain strict governance, this role does <strong>not</strong> automatically grant
                financial transaction approvals, payment releases, confidential HR records access,
                or MEAL sign-off authority.
              </p>
            </div>
          </div>

          {/* Section 4: Confirmation & Action */}
          <div className="p-6 sm:p-8 border-t border-slate-100 bg-slate-50/60 space-y-4">
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-[#008A65] focus:ring-[#008A65]"
              />
              <span className="text-xs sm:text-sm text-slate-700 leading-snug">
                I confirm that I am the authorized organization owner. Once activated, this account
                will manage EMIS users, departments, and system access.
              </span>
            </label>

            <div className="pt-2 flex flex-col sm:flex-row gap-3 items-center justify-between">
              <p className="text-xs text-slate-500">
                Setup will be recorded in the security audit log and locked.
              </p>
              <button
                type="button"
                onClick={handleActivate}
                disabled={submitting || !confirmed || !sessionUser}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-[#008A65] hover:bg-[#007F86] text-white font-bold text-sm shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {submitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                    Activating Privileges...
                  </>
                ) : (
                  <>
                    <Shield className="w-4 h-4" /> Activate Super Admin
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <footer className="text-center text-xs text-slate-400 py-6">
        Edunite2Serve Integrated Management System (EMIS) — Enterprise for Wholeness
      </footer>
    </div>
  );
}

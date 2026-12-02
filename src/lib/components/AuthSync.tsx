import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useIMS } from "../ims-context";
import { resolveMyRole } from "../auth-provisioning.functions";
import { checkInitialSetupStatusFn } from "../superadmin-setup.functions";
import { acceptMyInvitationFn } from "../invitation-acceptance.functions";
import { createAuditLog } from "../actions/profile-actions";
import { getInitialState, saveState, type IMSState } from "../ims-store";
import type { UserRole } from "../ims-types";
import { toast } from "sonner";

/**
 * Maps an authenticated Cloud user's role to the default landing tab inside
 * the IMS shell. This drives the role-based dashboard redirection required by
 * chunk 03. The mapping is intentionally conservative — every role lands on a
 * view it is permitted to see; no role is granted a higher-privilege landing.
 */
export function defaultTabForRole(
  role: UserRole | string,
  mealDesignation?: "lead" | "monitor" | "collector" | "reviewer",
): string {
  if (mealDesignation && role !== "system_admin") {
    return "meal-module";
  }
  switch (role) {
    case "system_admin":
    case "super_admin":
    case "platform_admin":
      return "super-admin";
    case "executive_director":
    case "executive-dashboard":
    case "exec-overview":
    case "board":
      return "exec-overview";
    case "hr_admin":
    case "hr-module":
      return "hr-module";
    case "admin_finance":
    case "management_finance":
    case "staff_finance":
    case "independent_reviewer":
    case "finance_overview_review":
    case "finance_processing":
    case "finance_support":
    case "finance-module":
      return "finance-module";
    case "procurement_officer":
    case "procurement":
      return "procurement";
    case "grant_owner":
    case "partner":
    case "asset_custodian":
    case "grants-assets":
      return "grants-assets";
    case "compliance_officer":
    case "auditor":
    case "audit-logs":
      return "audit-logs";
    case "supervisor":
    case "line_manager":
    case "operations_overview":
    case "farm_stew_national_overview":
    case "coo":
      return "operations";
    case "personal_assistant":
      return "pa-dashboard";
    case "lead_admin":
      return "operations";
    case "my-tasks":
      return "my-tasks";
    case "unassigned":
    case "suspended":
      return "unassigned";
    case "staff-dashboard":
    case "employee":
    case "executive_support":
      return "staff-dashboard";
    case "vlc_lead":
      return "vlc-lead";
    case "enterprise_lead":
      return "grants-assets";
    case "meal_lead":
      return "meal-lead";
    case "enterprise_overview":
    case "vlc_overview":
      return "vlc-lead";
    case "recruitment_ict_marketing_overview":
    case "give_hope_operations":
    case "emis-workflows":
    default:
      return "staff-dashboard";
  }
}

/**
 * Append a login audit entry to the persisted IMS store. We read the latest
 * state from storage (not the React closure, which may be stale), prepend the
 * audit log, and save it back. The provider's own save effect will reconcile
 * on its next tick; on a full reload the entry is already present.
 */
function recordLoginAudit(actorName: string, role: UserRole, ref: string, details: string) {
  try {
    const state: IMSState = getInitialState();
    const actor =
      state.users.find((u) => u.role === role && u.name === actorName) ?? state.users[0]!;
    const audit = createAuditLog(actor, "USER_LOGIN", "AUTHENTICATION", ref, details);
    const next: IMSState = { ...state, auditLogs: [audit, ...state.auditLogs] };
    saveState(next);
  } catch {
    /* non-browser / SSR — ignore */
  }
}

/**
 * AuthSync lives inside the IMSProvider tree and bridges the real Cloud
 * authentication session to the IMS persona model.
 *
 * Responsibilities (chunk 03):
 *  - On mount / auth state change, read the Cloud session.
 *  - Resolve the authenticated email to an IMS UserAccount by email.
 *  - Reject suspended / deactivated accounts (managedUsers.accountStatus).
 *  - Switch the IMS current persona to the matching account (or keep the
 *    default demo persona when no match exists, e.g. a brand-new staff
 *    account that has not yet been linked to an IMS persona).
 *  - Record a LOGIN audit-log entry once per session.
 *  - Expose the resolved landing tab so the shell can redirect.
 *
 * It renders nothing visible — it is a side-effect bridge.
 */
export function AuthSync({ onResolved }: { onResolved?: (tab: string, role: UserRole) => void }) {
  const { state, switchUser, currentUser } = useIMS();
  const navigate = useNavigate();
  const resolveMyRoleFn = useServerFn(resolveMyRole);
  const checkInitialSetupStatus = useServerFn(checkInitialSetupStatusFn);
  const acceptMyInvitation = useServerFn(acceptMyInvitationFn);
  const loggedRef = useRef<string | null>(null);
  const lastAuthId = useRef<string | null>(null);
  const acceptedInvitationRef = useRef<string | null>(null);
  const [, setResolved] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function resolve() {
      const { data } = await supabase.auth.getUser();
      if (!active) return;
      const authUser = data.user;
      if (!authUser) {
        // No session — the _authenticated route guard already redirects to
        // /auth, so nothing to do here.
        return;
      }

      const email = (authUser.email ?? "").toLowerCase();
      lastAuthId.current = authUser.id;

      // Mark this user's pending invitation as accepted (if any) and
      // activate their staff auth binding so all workflow features gated
      // on is_active become functional. Fire-and-forget — must not block
      // the sign-in flow or error out the landing resolution.
      if (acceptedInvitationRef.current !== authUser.id) {
        acceptedInvitationRef.current = authUser.id;
        try {
          await acceptMyInvitation();
        } catch {
          // Non-fatal — invitation acceptance is best-effort on first
          // sign-in; the user can still proceed with their normal role.
        }
      }

      // 1. Resolve the database-driven role, department and profile.
      //    This is the authoritative source for dashboard routing and
      //    permission enforcement. Falls back to the local persona roster
      //    only when the server call is unavailable (e.g. offline).
      let dbRole: UserRole | null = null;
      let isSuperAdmin = false;
      let landOnHR = false;
      try {
        const res = await resolveMyRoleFn();
        if (active) {
          if (res.role) dbRole = res.role as UserRole;
          isSuperAdmin = Boolean(res.isSuperAdmin);
          landOnHR = "hrWorkspace" in res && res.hrWorkspace === true && !isSuperAdmin;
        }
      } catch {
        // Server function may fail if Cloud is not reachable; fall through
        // to the local persona resolution below.
      }
      if (!active) return;

      // Check whether initial Super Admin setup is required
      if (!isSuperAdmin) {
        try {
          const setupStatus = await checkInitialSetupStatus();
          if (
            active &&
            setupStatus.ok &&
            !setupStatus.setupCompleted &&
            !setupStatus.existingSuperAdmin
          ) {
            setResolved("superadmin-setup");
            onResolved?.("superadmin-setup", "employee");
            return;
          }
        } catch {
          // If setup check fails, continue standard authentication flow
        }
      }

      // 2. Match a local IMS persona by email so the shell's currentUser
      //    (which drives the in-app UI) reflects the signed-in identity.
      // Handle suspended/unassigned status from database-level binding
      if (dbRole === ("suspended" as any)) {
        toast.error("Your account has been suspended. Please contact the administrator.");
        await supabase.auth.signOut();
        navigate({ to: "/auth" });
        return;
      }
      if (dbRole === ("unassigned" as any)) {
        // Double-check if the local persona is an administrator before denying access
        const localMatch = state.users.find((u) => u.email.toLowerCase() === email);
        if (
          !localMatch ||
          (localMatch.role !== "system_admin" && (localMatch.role as string) !== "super_admin")
        ) {
          toast.error("Your account setup is not complete. Please contact the Super Admin.");
          await supabase.auth.signOut();
          navigate({ to: "/auth" });
          return;
        }
        dbRole = "system_admin" as UserRole;
      }

      const match = state.users.find((u) => u.email.toLowerCase() === email);

      if (match) {
        // Enforce account status from the managed-user roster
        const managed = state.managedUsers.find(
          (m) => m.id === match.id || m.email.toLowerCase() === email,
        );
        const status = managed?.accountStatus ?? "Active";
        if (status === "Suspended" || status === "Deactivated") {
          toast.error(
            `Account ${status.toLowerCase()}. Contact your administrator to restore access.`,
          );
          await supabase.auth.signOut();
          navigate({ to: "/auth" });
          return;
        }

        // Switch persona if the current persona is not the match
        if (currentUser.id !== match.id) {
          switchUser(match.id);
        }

        if (loggedRef.current !== match.id) {
          loggedRef.current = match.id;
          recordLoginAudit(
            match.name,
            match.role,
            match.employeeId,
            `User signed in (${match.role}). Account status: ${status}.`,
          );
        }

        const effectiveRole = dbRole ?? "employee";
        const tab = landOnHR
          ? "hr-workspace"
          : defaultTabForRole(effectiveRole, match.mealDesignation);
        setResolved(tab);
        onResolved?.(tab, effectiveRole);
      } else {
        const effectiveRole = dbRole ?? "employee";
        if (loggedRef.current !== email) {
          loggedRef.current = email;
          recordLoginAudit(
            currentUser.name,
            effectiveRole,
            email,
            `Authenticated user ${email} resolved to role ${effectiveRole}.`,
          );
        }
        const tab = landOnHR ? "hr-workspace" : defaultTabForRole(effectiveRole);
        setResolved(tab);
        onResolved?.(tab, effectiveRole);
      }
    }

    resolve();

    // Re-resolve when the Cloud session changes (sign in / sign out / refresh).
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session?.user.id !== lastAuthId.current) void resolve();
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

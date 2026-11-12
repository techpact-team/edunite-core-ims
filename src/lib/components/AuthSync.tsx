import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useIMS } from "../ims-context";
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
export function defaultTabForRole(role: UserRole): string {
  switch (role) {
    case "system_admin":
    case "platform_admin":
      return "admin-settings";
    case "executive_director":
    case "board":
      return "dashboard";
    case "hr_admin":
      return "hr-module";
    case "admin_finance":
    case "management_finance":
    case "staff_finance":
    case "independent_reviewer":
      return "finance-module";
    case "procurement_officer":
      return "procurement";
    case "grant_owner":
    case "partner":
      return "grants-assets";
    case "asset_custodian":
      return "grants-assets";
    case "compliance_officer":
    case "auditor":
      return "audit-logs";
    case "supervisor":
    case "line_manager":
      return "dashboard";
    case "employee":
    default:
      return "self-service";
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
export function AuthSync({ onResolved }: { onResolved?: (tab: string) => void }) {
  const { state, switchUser, currentUser } = useIMS();
  const navigate = useNavigate();
  const loggedRef = useRef<string | null>(null);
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

      // 1. Resolve to an IMS persona by email.
      const match = state.users.find((u) => u.email.toLowerCase() === email);

      if (match) {
        // 2. Enforce account status from the managed-user roster.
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

        // 3. Switch persona if the current demo persona is not the match.
        if (currentUser.id !== match.id) {
          switchUser(match.id);
        }

        // 4. Record login activity once per session.
        if (loggedRef.current !== match.id) {
          loggedRef.current = match.id;
          recordLoginAudit(
            match.name,
            match.role,
            match.employeeId,
            `User signed in (${match.role}). Account status: ${status}.`,
          );
        }

        const tab = defaultTabForRole(match.role);
        setResolved(tab);
        onResolved?.(tab);
      } else {
        // No IMS persona linked yet (e.g. a freshly invited staff account).
        // Keep the default demo persona but still record the login.
        if (loggedRef.current !== email) {
          loggedRef.current = email;
          recordLoginAudit(
            currentUser.name,
            currentUser.role,
            email,
            `Authenticated user ${email} has no linked IMS persona yet — using default workspace.`,
          );
        }
        const tab = defaultTabForRole(currentUser.role);
        setResolved(tab);
        onResolved?.(tab);
      }
    }

    resolve();

    // Re-resolve when the Cloud session changes (sign in / sign out / refresh).
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      resolve();
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ShieldCheck, Lock, CheckCircle2, Loader2, Mail, User, Shield } from "lucide-react";
import { BRAND_LOGO_URL } from "@/lib/ims-context";
import { displayNameFromEmail } from "@/lib/display-name";
import {
  checkInitialSetupStatusFn,
  activateInitialSuperAdminFn,
} from "@/lib/superadmin-setup.functions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface SuperAdminSetupPageProps {
  userEmail: string; // from live Supabase session, never typed by user
  onActivated: () => void;
  onAlreadyDone: () => void;
}

type PageState = "idle" | "confirming" | "loading" | "success" | "error";

function mapError(raw: string, userEmail: string): string {
  if (raw === "Setup already completed.") {
    return "Super Admin setup has already been completed. Please sign in to access the dashboard.";
  }
  if (raw === "A Super Admin account already exists.") {
    return "A Super Admin account is already set up. Please sign in with the Super Admin account.";
  }
  if (raw.includes("not found in the staff directory")) {
    return `Your email address (${userEmail}) was not found in the EMIS staff directory. Please contact Edunite2Serve to have your staff record registered first.`;
  }
  return raw;
}

const PRIVILEGES = [
  "Manage Staff",
  "Manage User Accounts",
  "Add and Edit Departments",
  "Add and Edit Staff Positions",
  "Assign Dashboards",
  "Manage Roles and Permissions",
  "Send and Manage Invitations",
  "Suspend and Reactivate Accounts",
  "Manage Organisation Settings",
  "Configure Authorised Workflow Routing",
  "Review Security and Administrative Audit History",
  "Access Supported System Maintenance Functions",
];

export function SuperAdminSetupPage({
  userEmail,
  onActivated,
  onAlreadyDone,
}: SuperAdminSetupPageProps) {
  const [pageState, setPageState] = useState<PageState>("idle");
  const [errorMessage, setErrorMessage] = useState<string>("");

  const checkSetupFn = useServerFn(checkInitialSetupStatusFn);
  const activateFn = useServerFn(activateInitialSuperAdminFn);

  // On mount: check if setup is already done
  useEffect(() => {
    checkSetupFn()
      .then((status) => {
        if (status.setupCompleted || status.existingSuperAdmin) {
          onAlreadyDone();
        }
      })
      .catch(() => {
        // If check fails, stay on the page and let the user try to activate
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleActivate() {
    setPageState("loading");
    try {
      const result = await activateFn({});
      if (result.ok) {
        setPageState("success");
      } else {
        setErrorMessage(mapError(result.error ?? "An unexpected error occurred.", userEmail));
        setPageState("error");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
      setErrorMessage(mapError(msg, userEmail));
      setPageState("error");
    }
  }

  // ── SUCCESS STATE ──────────────────────────────────────────────────────────
  if (pageState === "success") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-lg bg-card border border-border rounded-xl shadow-sm p-6 sm:p-8 space-y-6 text-center">
          <CheckCircle2 className="w-16 h-16 text-primary mx-auto" />
          <h2 className="text-2xl font-bold">Your Super Admin account is ready.</h2>
          <p className="text-muted-foreground">
            You now have access to all Super Admin administrative applications. Sign out and back in
            at any time — your access is stored securely.
          </p>
          <Button className="w-full" onClick={onActivated}>
            Open Super Admin Dashboard
          </Button>
        </div>
      </div>
    );
  }

  // ── MAIN CARD ──────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-card border border-border rounded-xl shadow-sm p-6 sm:p-8 space-y-6">
        {/* HEADER */}
        <div className="space-y-3">
          <img
            src={BRAND_LOGO_URL}
            alt="EMIS Logo"
            className="h-16 w-auto object-contain mx-auto"
          />
          <h1 className="text-2xl font-bold text-center">
            Welcome to EMIS — Super Admin Setup
          </h1>
          <p className="text-sm text-muted-foreground text-center">
            Set up the administrator who will manage Edunite2Serve's staff accounts, departments,
            and system access.
          </p>
        </div>

        {/* ADMINISTRATOR IDENTITY */}
        <div className="rounded-lg border border-border p-4 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span className="font-semibold">Administrator Identity</span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-3 text-sm">
              <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground w-28 shrink-0">Email</span>
              <span className="font-mono text-sm break-all">{userEmail}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <User className="w-4 h-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground w-28 shrink-0">Name</span>
              <span>{displayNameFromEmail(userEmail)}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Shield className="w-4 h-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground w-28 shrink-0">Role</span>
              <span className="bg-primary/10 text-primary rounded-full px-2 py-0.5 text-xs font-semibold">
                Super Admin
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
              <span className="text-muted-foreground w-28 shrink-0">Account Status</span>
              <span>Verified</span>
            </div>
          </div>

          <p className="text-xs text-muted-foreground mt-2">
            Your identity is confirmed by the authentication system. The email above comes from your
            verified session, not from a form.
          </p>
        </div>

        {/* PRIVILEGES */}
        <div className="rounded-lg border border-border p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-primary" />
            <span className="font-semibold">Administrative Privileges</span>
          </div>

          <ol className="text-sm space-y-1 list-decimal list-inside">
            {PRIVILEGES.map((priv) => (
              <li key={priv}>{priv}</li>
            ))}
          </ol>

          <p className="text-xs text-muted-foreground italic mt-3">
            These are system administration privileges only. Super Admin access does not include
            automatic approval authority for financial transactions, unrestricted confidential
            programme data, or departmental business decision rights.
          </p>
        </div>

        {/* ERROR STATE */}
        {pageState === "error" && (
          <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-800 p-4">
            <p className="text-sm text-red-700 dark:text-red-400">{errorMessage}</p>
          </div>
        )}

        {/* CONFIRMATION */}
        <div className="space-y-3">
          <p className="text-sm">
            Once activated, this account will manage EMIS users, departments, and system access.
            This action is recorded permanently in the audit history.
          </p>

          {pageState === "loading" ? (
            <div className="w-full flex items-center justify-center gap-2 py-2 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Activating your account…</span>
            </div>
          ) : (
            <Button
              className="w-full cursor-pointer"
              onClick={() => setPageState("confirming")}
            >
              <ShieldCheck className="w-4 h-4 mr-2" />
              Activate Super Admin
            </Button>
          )}
        </div>
      </div>

      {/* CONFIRMATION DIALOG */}
      <AlertDialog
        open={pageState === "confirming"}
        onOpenChange={(open) => {
          if (!open) setPageState("idle");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Super Admin Activation</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to activate Super Admin privileges for{" "}
              <span className="font-mono font-semibold">{userEmail}</span>. This is a one-time
              operation and will be recorded in the audit history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleActivate}>Yes, Activate</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

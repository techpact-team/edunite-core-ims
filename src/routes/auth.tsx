import { useState, useEffect } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BRAND_LOGO_URL } from "@/lib/ims-context";
import { requestPasswordResetFn } from "@/lib/password-reset.functions";
import { sendPasswordChangedEmailFn } from "@/lib/account-emails.functions";
import { Loader2, Eye, EyeOff, Mail, KeyRound, ArrowLeft, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in · Edunite2Serve IMS" },
      {
        name: "description",
        content: "Secure access to the Edunite2Serve Integrated Management System.",
      },
      { property: "og:title", content: "Edunite2Serve IMS — Sign in" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "forgot" | "reset-sent" | "reset" | "reset-done";

function AuthPage() {
  const navigate = useNavigate();
  const requestPasswordReset = useServerFn(requestPasswordResetFn);
  const sendPasswordChangedEmail = useServerFn(sendPasswordChangedEmailFn);
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function clearError() {
    if (error) setError(null);
  }

  // Detect a password-recovery or invitation token in the URL hash.
  // Cloud appends #access_token=...&type=recovery (or type=invite) when the
  // user clicks the link. Instead of redirecting to /app, we switch to the
  // "reset" mode so the user can set a new password using the verified session.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash;
    if (!hash) return;

    const params = new URLSearchParams(hash.replace(/^#/, ""));
    const tokenType = params.get("type");
    const hasAccessToken = params.has("access_token") || params.has("refresh_token");

    if (!hasAccessToken) return;

    if (tokenType === "recovery" || tokenType === "invite") {
      // The link established a session. Verify it's usable, then show the
      // password-setup form. If the token is expired/invalid, show an error.
      supabase.auth
        .getSession()
        .then(({ data, error: sessionErr }) => {
          if (sessionErr || !data.session) {
            setError(
              "This link has expired or is no longer valid. Please request a new one below.",
            );
            setMode("forgot");
            // Clean the stale hash so it doesn't loop.
            if (typeof window !== "undefined") {
              window.history.replaceState(null, "", window.location.pathname);
            }
            return;
          }
          setMode("reset");
        })
        .catch(() => {
          setError("We couldn't verify this link. Please request a new one below.");
          setMode("forgot");
        });
    }
  }, []);

  async function handleResetSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearError();

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords you entered don't match.");
      return;
    }

    setBusy(true);
    try {
      // Update the password for the identity established by the verified
      // recovery/invite session — not an email submitted by the browser.
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError(
          updateErr.message === "Invalid login credentials"
            ? "We couldn't update your password. Please request a new link."
            : updateErr.message,
        );
        return;
      }

      // Send a security notification (no password in the email).
      try {
        const { data: userData } = await supabase.auth.getUser();
        const userEmail = userData.user?.email ?? "";
        if (userEmail) {
          await sendPasswordChangedEmail({ data: { email: userEmail } });
        }
      } catch {
        // Notification failure must not undo a successful password change.
      }

      // Sign out so the user re-authenticates with the new password.
      await supabase.auth.signOut();

      // Clean the hash.
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", window.location.pathname);
      }

      setPassword("");
      setConfirmPassword("");
      setMode("reset-done");
    } catch (unexpectedErr: any) {
      setError(unexpectedErr?.message || "We couldn't update your password. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearError();
    if (!email || (mode !== "forgot" && !password)) return;
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) {
          setError(
            err.message === "Invalid login credentials"
              ? "Invalid email or password. Please verify your credentials."
              : err.message,
          );
          return;
        }
        toast.success("Authentication successful. Redirecting to your dashboard...");
        navigate({ to: "/app" });
      } else if (mode === "forgot") {
        const redirectTo =
          typeof window !== "undefined" ? `${window.location.origin}/auth` : undefined;
        await requestPasswordReset({ data: { email: email.trim(), redirectTo } });
        setMode("reset-sent");
      }
    } catch (unexpectedErr: any) {
      setError(unexpectedErr?.message || "An unexpected sign-in error occurred.");
    } finally {
      setBusy(false);
    }
  }

  const showPasswordFields = mode === "signin" || mode === "reset";

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-xs p-6 sm:p-8 space-y-6">
        {/* Centered Logo & Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2 pb-2 border-b border-border">
          <img
            src={BRAND_LOGO_URL}
            alt="Edunite2Serve logo"
            className="h-20 w-auto max-w-[220px] object-contain"
            style={{ imageRendering: "-webkit-optimize-contrast" }}
          />
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground leading-tight">
              Edunite2Serve
            </h2>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mt-0.5">
              Integrated Management System
            </p>
          </div>
        </div>

        {/* Title */}
        <div className="text-center sm:text-left">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {mode === "signin" && "Sign in to your account"}
            {mode === "forgot" && "Reset your password"}
            {mode === "reset-sent" && "Check your email"}
            {mode === "reset" && "Set your new password"}
            {mode === "reset-done" && "Password updated"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {mode === "signin" && "Enter your credentials to access your workspace."}
            {mode === "forgot" &&
              "Enter your registered email and we'll send a secure recovery link."}
            {mode === "reset-sent" &&
              "If an account exists for that email, a password reset link is on its way."}
            {mode === "reset" &&
              "Choose a new password for your account. This secure link expires shortly."}
            {mode === "reset-done" &&
              "Your password has been changed successfully. You can now sign in with your new password."}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-destructive/20 bg-destructive/10 text-destructive text-sm px-3.5 py-2.5 font-medium"
          >
            {error}
          </div>
        )}

        {/* Password successfully changed */}
        {mode === "reset-done" ? (
          <div className="space-y-4">
            <div className="flex items-center justify-center">
              <CheckCircle2 className="w-12 h-12 text-primary" />
            </div>
            <button
              onClick={() => {
                setMode("signin");
                clearError();
              }}
              className="w-full h-10 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors cursor-pointer"
            >
              Continue to sign in
            </button>
          </div>
        ) : mode === "reset-sent" ? (
          <button
            onClick={() => {
              setMode("signin");
              clearError();
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back to sign in
          </button>
        ) : mode === "reset" ? (
          <form onSubmit={handleResetSubmit} className="space-y-4" onChange={clearError}>
            <div className="space-y-1.5">
              <label className="ims-field-label text-sm flex items-center gap-1">
                New password
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="w-full h-10 rounded-md border border-input bg-background pl-9 pr-10 text-sm focus:ring-1 focus:ring-ring focus:outline-none"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="ims-field-label text-sm flex items-center gap-1">
                Confirm new password
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="w-full h-10 rounded-md border border-input bg-background pl-9 pr-3 text-sm focus:ring-1 focus:ring-ring focus:outline-none"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full h-10 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              Save new password
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" onChange={clearError}>
            <div className="space-y-1.5">
              <label className="ims-field-label text-sm flex items-center gap-1">
                {mode === "forgot" ? "Registered email" : "Email"}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="w-full h-10 rounded-md border border-input bg-background pl-9 pr-3 text-sm focus:ring-1 focus:ring-ring focus:outline-none"
                  placeholder="you@edunite2serve.org"
                />
              </div>
            </div>

            {showPasswordFields && (
              <div className="space-y-1.5">
                <label className="ims-field-label text-sm flex items-center gap-1">Password</label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete="current-password"
                    className="w-full h-10 rounded-md border border-input bg-background pl-9 pr-10 text-sm focus:ring-1 focus:ring-ring focus:outline-none"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === "signin" && (
              <div className="flex items-center justify-between text-xs pt-1">
                <Link
                  to="/setup"
                  className="font-medium text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
                >
                  Super Admin Setup
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    clearError();
                  }}
                  className="font-medium text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-10 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === "signin" && "Sign in"}
              {mode === "forgot" && "Send recovery link"}
            </button>
          </form>
        )}

        {mode === "forgot" && (
          <div className="text-center text-sm pt-2">
            <button
              onClick={() => {
                setMode("signin");
                clearError();
              }}
              className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground underline-offset-4 hover:underline font-medium"
            >
              <ArrowLeft className="w-4 h-4" /> Back to sign in
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

import { useState, useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BRAND_LOGO_URL } from "@/lib/ims-context";
import { requestPasswordResetFn } from "@/lib/password-reset.functions";
import { sendPasswordChangedEmailFn } from "@/lib/account-emails.functions";
import {
  Loader2,
  Eye,
  EyeOff,
  Mail,
  KeyRound,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sun,
  Moon,
} from "lucide-react";

function useThemeToggle() {
  const [isDark, setIsDark] = useState<boolean>(
    typeof document !== "undefined" && document.documentElement.classList.contains("dark"),
  );

  function toggleTheme() {
    const root = document.documentElement;
    const next = !root.classList.contains("dark");
    root.classList.toggle("dark", next);
    try {
      localStorage.setItem("emis-theme", next ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
    setIsDark(next);
  }

  return { isDark, toggleTheme };
}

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

type Mode = "signin" | "forgot" | "reset-sent" | "reset" | "reset-done" | "mfa";

function AuthPage() {
  const navigate = useNavigate();
  const requestPasswordReset = useServerFn(requestPasswordResetFn);
  const sendPasswordChangedEmail = useServerFn(sendPasswordChangedEmailFn);
  const { isDark, toggleTheme } = useThemeToggle();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [factorId, setFactorId] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [mfaAttempts, setMfaAttempts] = useState(0);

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

  async function handleMfaSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearError();
    if (!mfaCode || mfaCode.length !== 6) {
      setError("Please enter the 6-digit code from your authenticator app.");
      return;
    }
    setBusy(true);
    try {
      const { error: verifyErr } = await supabase.auth.mfa.verify({
        factorId,
        challengeId,
        code: mfaCode.trim(),
      });
      if (verifyErr) {
        const newAttempts = mfaAttempts + 1;
        setMfaAttempts(newAttempts);
        if (newAttempts >= 3) {
          await supabase.auth.signOut();
          setMode("signin");
          setMfaCode("");
          setMfaAttempts(0);
          setError("Too many failed verification attempts. Please sign in again.");
        } else {
          setError(`Invalid code. ${3 - newAttempts} attempt${3 - newAttempts === 1 ? "" : "s"} remaining.`);
        }
        return;
      }
      toast.success("Authentication successful. Redirecting to your dashboard...");
      navigate({ to: "/app" });
    } catch (unexpectedErr: any) {
      setError(unexpectedErr?.message || "Verification failed. Please try again.");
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
        // Check if MFA is enrolled
        const { data: factorsData } = await supabase.auth.mfa.listFactors();
        const totpFactor = factorsData?.totp?.[0];
        if (totpFactor && totpFactor.status === "verified") {
          // MFA required — initiate challenge
          const { data: challengeData } = await supabase.auth.mfa.challenge({
            factorId: totpFactor.factor_id,
          });
          setFactorId(totpFactor.factor_id);
          setChallengeId(challengeData?.id ?? "");
          setMode("mfa");
        } else {
          toast.success("Authentication successful. Redirecting to your dashboard...");
          navigate({ to: "/app" });
        }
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
      {/* Light / Dark theme toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
        title={isDark ? "Switch to light theme" : "Switch to dark theme"}
        className="fixed top-4 right-4 z-50 inline-flex items-center justify-center w-10 h-10 rounded-full border border-border bg-card text-foreground shadow-sm hover:bg-muted hover:text-primary transition-colors cursor-pointer"
      >
        {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

      {/* Stitch Sign-in Card with Top Brand Accent Bar */}
      <div className="relative w-full max-w-[440px] bg-card rounded-2xl shadow-md border border-border overflow-hidden transition-all duration-300">
        {/* Top Brand Teal Accent */}
        <div className="h-1.5 w-full bg-primary"></div>

        <div className="p-6 sm:p-8 flex flex-col items-center">
          {/* Brand Logo Section */}
          <div className="flex flex-col items-center mb-6 text-center">
            <div className="w-16 h-16 rounded-full p-1 bg-muted flex items-center justify-center shadow-xs mb-2 transition-transform duration-200 hover:scale-105">
              <img
                src={BRAND_LOGO_URL}
                alt="Edunite2Serve Circular Compass Logo"
                className="w-14 h-14 object-contain rounded-full"
              />
            </div>
            <h1 className="text-xl font-extrabold text-foreground tracking-tight">Edunite2Serve</h1>
            <p className="text-[11px] font-semibold tracking-wider uppercase text-secondary mt-0.5">
              Integrated Management System
            </p>
          </div>

          {/* Form Header */}
          <div className="w-full text-center mb-6">
            <h2 className="text-lg font-bold text-foreground">
              {mode === "signin" && "Sign in to your account"}
              {mode === "forgot" && "Reset your password"}
              {mode === "reset-sent" && "Check your email"}
              {mode === "reset" && "Set your new password"}
              {mode === "reset-done" && "Password updated"}
              {mode === "mfa" && "Two-factor verification"}
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              {mode === "signin" && "Enter your organizational credentials to continue"}
              {mode === "forgot" &&
                "Enter your registered email and we'll send a secure recovery link"}
              {mode === "reset-sent" &&
                "If an account exists for that email, a password reset link is on its way"}
              {mode === "reset" &&
                "Choose a new password for your account. This secure link expires shortly"}
              {mode === "reset-done" &&
                "Your password has been changed successfully. You can now sign in with your new password"}
              {mode === "mfa" && "A second-factor challenge is required to access the system"}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="w-full mb-4 rounded-lg border border-destructive/20 bg-destructive/10 text-destructive text-xs px-3.5 py-2.5 font-medium text-left"
            >
              {error}
            </div>
          )}

          {/* Password successfully changed */}
          {mode === "reset-done" ? (
            <div className="w-full space-y-4">
              <div className="flex items-center justify-center">
                <CheckCircle2 className="w-12 h-12 text-primary" />
              </div>
              <button
                onClick={() => {
                  setMode("signin");
                  clearError();
                }}
                className="w-full h-11 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition-all cursor-pointer shadow-xs"
              >
                Continue to sign in
              </button>
            </div>
          ) : mode === "reset-sent" ? (
            <div className="w-full text-center space-y-3">
              <button
                onClick={() => {
                  setMode("signin");
                  clearError();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                <ArrowLeft className="w-4 h-4" /> Back to sign in
              </button>
            </div>
          ) : mode === "reset" ? (
            <form
              onSubmit={handleResetSubmit}
              className="w-full flex flex-col gap-3.5"
              onChange={clearError}
            >
              <div className="flex flex-col gap-1 text-left">
                <label className="text-xs font-semibold text-foreground">New password</label>
                <div className="relative flex items-center">
                  <KeyRound className="absolute left-3 w-4 h-4 text-muted-foreground pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="w-full h-10 pl-9 pr-10 rounded-lg bg-muted/50 border border-border/80 text-foreground text-xs placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:border-primary transition-all"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1 text-left">
                <label className="text-xs font-semibold text-foreground">
                  Confirm new password
                </label>
                <div className="relative flex items-center">
                  <KeyRound className="absolute left-3 w-4 h-4 text-muted-foreground pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-muted/50 border border-border/80 text-foreground text-xs placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:border-primary transition-all"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 mt-1 rounded-lg bg-primary hover:bg-primary/90 active:scale-95 text-white text-xs font-semibold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Save new password</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          ) : mode === "mfa" ? (
            <form onSubmit={handleMfaSubmit} className="w-full flex flex-col gap-3.5" onChange={clearError}>
              <div className="flex flex-col gap-1 text-left">
                <label className="text-xs font-semibold text-foreground">
                  Authenticator code
                </label>
                <p className="text-xs text-muted-foreground mb-1">
                  Enter the 6-digit code from your authenticator app to complete sign-in.
                </p>
                <div className="relative flex items-center">
                  <ShieldCheck className="absolute left-3 w-4 h-4 text-muted-foreground pointer-events-none" />
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))}
                    required
                    autoFocus
                    autoComplete="one-time-code"
                    className="w-full h-10 pl-9 pr-3.5 rounded-lg bg-muted/50 border border-border/80 text-foreground text-xs placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:border-primary transition-all tracking-widest font-mono"
                    placeholder="000000"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy || mfaCode.length !== 6}
                className="w-full h-11 mt-1 rounded-lg bg-primary hover:bg-primary/90 active:scale-95 text-white text-xs font-semibold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Verify identity</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="text-center text-xs pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.auth.signOut();
                    setMode("signin");
                    setMfaCode("");
                    setMfaAttempts(0);
                    clearError();
                  }}
                  className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground font-medium"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Cancel and sign in again
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="w-full flex flex-col gap-3.5"
              onChange={clearError}
            >
              {/* Email Field */}
              <div className="flex flex-col gap-1 text-left">
                <label className="text-xs font-semibold text-foreground" htmlFor="email">
                  {mode === "forgot" ? "Registered email" : "Email address"}
                </label>
                <div className="relative flex items-center">
                  <Mail className="absolute left-3 w-4 h-4 text-muted-foreground pointer-events-none" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    className="w-full h-10 pl-9 pr-3.5 rounded-lg bg-muted/50 border border-border/80 text-foreground text-xs placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:border-primary transition-all"
                    placeholder="name@edunite2serve.org"
                  />
                </div>
              </div>

              {/* Password Field */}
              {showPasswordFields && (
                <div className="flex flex-col gap-1 text-left">
                  <label className="text-xs font-semibold text-foreground" htmlFor="password">
                    Password
                  </label>
                  <div className="relative flex items-center">
                    <KeyRound className="absolute left-3 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      autoComplete="current-password"
                      className="w-full h-10 pl-9 pr-10 rounded-lg bg-muted/50 border border-border/80 text-foreground text-xs placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:border-primary transition-all"
                      placeholder="••••••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-2.5 p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {/* Secondary Links */}
              {mode === "signin" && (
                <div className="flex items-center justify-end pt-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      clearError();
                    }}
                    className="font-medium text-muted-foreground hover:text-secondary transition-colors focus:outline-none"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 mt-1 rounded-lg bg-primary hover:bg-primary/90 active:scale-95 text-white text-xs font-semibold shadow-xs transition-all flex items-center justify-center gap-2 group cursor-pointer disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>{mode === "signin" ? "Sign in" : "Send recovery link"}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </>
                )}
              </button>
            </form>
          )}

          {mode === "forgot" && (
            <div className="text-center text-xs pt-3">
              <button
                onClick={() => {
                  setMode("signin");
                  clearError();
                }}
                className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground font-medium"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

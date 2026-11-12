import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BRAND_LOGO_URL } from "@/lib/ims-context";
import { Loader2, Eye, EyeOff, Mail, KeyRound, ArrowLeft } from "lucide-react";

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

type Mode = "signin" | "forgot" | "reset-sent";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function clearError() {
    if (error) setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearError();
    if (!email || (mode !== "forgot" && !password)) return;
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) {
          setError(err.message);
          return;
        }
        toast.success("Signed in.");
        navigate({ to: "/app" });
      } else if (mode === "forgot") {
        const redirectTo =
          typeof window !== "undefined" ? `${window.location.origin}/auth` : undefined;
        const { error: err } = await supabase.auth.resetPasswordForEmail(
          email,
          redirectTo ? { redirectTo } : undefined,
        );
        if (err) {
          setError(err.message);
          return;
        }
        setMode("reset-sent");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-xs p-6 sm:p-8 space-y-6">
        {/* Centered Logo & Brand Header without background boxes */}
        <div className="flex flex-col items-center text-center space-y-2 pb-2 border-b border-border">
          <img
            src={BRAND_LOGO_URL}
            alt="Edunite2Serve logo"
            className="h-16 w-16 sm:h-20 sm:w-20 object-contain drop-shadow-xs"
            style={{ imageRendering: "-webkit-optimize-contrast" }}
          />
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground leading-tight">
              Edunite2Serve
            </h2>
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-primary mt-0.5">
              Integrated Management System
            </p>
            <p className="text-xs text-muted-foreground font-medium mt-0.5">
              Enterprise for Wholeness
            </p>
          </div>
        </div>

        {/* Title */}
        <div className="text-center sm:text-left">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {mode === "signin" && "Sign in to your account"}
            {mode === "forgot" && "Reset your password"}
            {mode === "reset-sent" && "Check your email"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {mode === "signin" && "Access your Edunite2Serve workspace."}
            {mode === "forgot" &&
              "Enter your registered email and we'll send a secure recovery link."}
            {mode === "reset-sent" &&
              "If an account exists for that email, a password reset link is on its way."}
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

        {mode === "reset-sent" ? (
          <button
            onClick={() => {
              setMode("signin");
              clearError();
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back to sign in
          </button>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" onChange={clearError}>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-foreground">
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

            {mode !== "forgot" && (
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">Password</label>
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
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    clearError();
                  }}
                  className="text-xs font-medium text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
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

        {/* Footer info note */}
        <div className="pt-2 border-t border-border text-center text-xs text-muted-foreground">
          Staff accounts are managed by the System Administrator.
        </div>
      </div>
    </div>
  );
}

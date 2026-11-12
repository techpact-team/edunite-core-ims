import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BRAND_LOGO_URL } from "@/lib/ims-context";
import { Loader2, ShieldCheck, Eye, EyeOff, Mail, KeyRound, ArrowLeft } from "lucide-react";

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

type Mode = "signin" | "signup" | "forgot" | "reset-sent";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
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
      } else if (mode === "signup") {
        const opts: { emailRedirectTo?: string; data?: { full_name: string } } = {};
        if (typeof window !== "undefined") opts.emailRedirectTo = window.location.origin;
        if (name) opts.data = { full_name: name };
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: opts,
        });
        if (err) {
          setError(err.message);
          return;
        }
        if (data.session && data.user) {
          try {
            const eid = "E2S-" + Math.floor(1000 + Math.random() * 9000);
            await supabase.from("employee_profiles").insert({
              user_id: data.user.id,
              employee_id: eid,
              job_title: "Staff",
              employment_status: "Full-Time Active",
            });
            await supabase.from("user_roles").insert({ user_id: data.user.id, role: "employee" });
          } catch {
            /* bootstrap may race; app shell retries */
          }
          toast.success("Account created.");
          navigate({ to: "/app" });
        } else {
          toast.success("Account created — check your email to confirm and sign in.");
          setMode("signin");
        }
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
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Brand panel */}
      <div className="hidden lg:flex w-1/2 bg-sidebar text-sidebar-foreground flex-col justify-between p-12">
        <div className="flex items-center gap-3">
          <img
            src={BRAND_LOGO_URL}
            alt="Edunite2Serve logo"
            className="h-12 w-12 rounded-lg bg-white/10 object-contain p-1"
          />
          <div>
            <div className="font-bold text-lg leading-tight">Edunite2Serve</div>
            <div className="text-sidebar-foreground/60 text-xs">Enterprise for Wholeness</div>
          </div>
        </div>
        <div className="max-w-sm">
          <h1 className="text-3xl font-bold leading-tight">Integrated Management System</h1>
          <p className="mt-3 text-sidebar-foreground/70 text-sm leading-relaxed">
            Secure organisational platform for HR, Finance, Procurement, Grants, Assets and
            Compliance — with role-based access, approval workflows and full audit trails.
          </p>
          <div className="mt-6 flex items-center gap-2 text-xs text-sidebar-foreground/60">
            <ShieldCheck className="w-4 h-4 text-brand-green" />
            Protected by role-based access control & row-level security
          </div>
        </div>
        <div className="text-[11px] text-sidebar-foreground/40">
          © {new Date().getFullYear()} Edunite2Serve. All rights reserved.
        </div>
      </div>

      {/* Auth form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-6">
          <div className="lg:hidden flex items-center gap-3">
            <img
              src={BRAND_LOGO_URL}
              alt="Edunite2Serve logo"
              className="h-10 w-10 rounded-lg object-contain"
            />
            <div>
              <div className="font-bold">Edunite2Serve</div>
              <div className="text-xs text-muted-foreground">Enterprise for Wholeness</div>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              {mode === "signin" && "Sign in to your account"}
              {mode === "signup" && "Create your account"}
              {mode === "forgot" && "Reset your password"}
              {mode === "reset-sent" && "Check your email"}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {mode === "signin" && "Access your Edunite2Serve workspace."}
              {mode === "signup" && "New employees are assigned the default Staff role."}
              {mode === "forgot" &&
                "Enter your registered email and we'll send a secure recovery link."}
              {mode === "reset-sent" &&
                "If an account exists for that email, a password reset link is on its way."}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 text-red-700 text-xs px-3 py-2"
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
              className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
            >
              <ArrowLeft className="w-4 h-4" /> Back to sign in
            </button>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" onChange={clearError}>
              {mode === "signup" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Full name</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm focus:ring-1 focus:ring-ring focus:outline-none"
                    placeholder="Jane Doe"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  {mode === "forgot" ? "Registered email" : "Email"}
                </label>
                <div className="relative">
                  <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full h-9 rounded-md border border-input bg-background pl-8 pr-3 text-sm focus:ring-1 focus:ring-ring focus:outline-none"
                    placeholder="you@edunite2serve.org"
                  />
                </div>
              </div>

              {mode !== "forgot" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Password</label>
                  <div className="relative">
                    <KeyRound className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      className="w-full h-9 rounded-md border border-input bg-background pl-8 pr-9 text-sm focus:ring-1 focus:ring-ring focus:outline-none"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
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
                    className="text-xs text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full h-9 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                {mode === "signin" && "Sign in"}
                {mode === "signup" && "Create account"}
                {mode === "forgot" && "Send recovery link"}
              </button>
            </form>
          )}

          <div className="text-center text-sm">
            {mode === "signin" && (
              <button
                onClick={() => {
                  setMode("signup");
                  clearError();
                }}
                className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
              >
                Need an account? Create one
              </button>
            )}
            {mode === "signup" && (
              <button
                onClick={() => {
                  setMode("signin");
                  clearError();
                }}
                className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
              >
                Already have an account? Sign in
              </button>
            )}
            {mode === "forgot" && (
              <button
                onClick={() => {
                  setMode("signin");
                  clearError();
                }}
                className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
              >
                <ArrowLeft className="w-4 h-4" /> Back to sign in
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

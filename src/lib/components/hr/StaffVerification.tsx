import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { field, errorMessage } from "./workspace";
import { PrimaryButton, SectionCard } from "../ui-primitives";
export function StaffVerification({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false),
    [checked, setChecked] = useState(false),
    [busy, setBusy] = useState(false),
    [factor, setFactor] = useState(""),
    [qr, setQr] = useState(""),
    [code, setCode] = useState(""),
    [message, setMessage] = useState("");
  useEffect(() => {
    let live = true;
    async function inspect() {
      const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (live) {
        setReady(data?.currentLevel === "aal2");
        setChecked(true);
        if (error) setMessage(error.message);
      }
    }
    void inspect();
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session && live) setReady(false);
    });
    return () => {
      live = false;
      data.subscription.unsubscribe();
    };
  }, []);
  async function run() {
    setBusy(true);
    setMessage("");
    try {
      if (!factor) {
        const factors = await supabase.auth.mfa.listFactors();
        if (factors.error) throw factors.error;
        const verified = factors.data.totp[0];
        if (verified) {
          setFactor(verified.id);
          return;
        }
        const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp" });
        if (error) throw error;
        setQr(data.totp.qr_code);
        setFactor(data.id);
      } else {
        const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor, code });
        if (error) throw error;
        setReady(true);
      }
    } catch (err) {
      setMessage(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  if (ready) return <>{children}</>;
  if (!checked) return <p role="status">Checking staff session…</p>;
  return (
    <SectionCard title="Verify your staff account" bodyClassName="space-y-3">
      <p>Use your authenticator to open protected HR records.</p>
      {qr && <img src={qr} alt="Scan this code with your authenticator" width="180" height="180" />}
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        {factor && (
          <label>
            Authenticator code
            <input
              className={field}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
        )}
        <PrimaryButton disabled={busy}>
          {factor ? "Verify code" : "Continue with authenticator"}
        </PrimaryButton>
      </form>
      {message && <p role="alert">{message}</p>}
    </SectionCard>
  );
}

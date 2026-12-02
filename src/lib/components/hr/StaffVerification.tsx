import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SectionCard } from "../ui-primitives";

/**
 * Verifies an active authenticated Supabase session before loading protected HR
 * workspace records. MFA AAL2 enforcement is deferred for this phase while strict
 * backend permission checks remain enforced by Postgres RPCs and RLS.
 */
export function StaffVerification({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let live = true;
    async function inspect() {
      const { data } = await supabase.auth.getSession();
      if (live) {
        setReady(Boolean(data?.session?.user));
        setChecked(true);
      }
    }
    void inspect();
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (live) {
        setReady(Boolean(session?.user));
        setChecked(true);
      }
    });
    return () => {
      live = false;
      data.subscription.unsubscribe();
    };
  }, []);

  if (ready) return <>{children}</>;
  if (!checked) return <p role="status">Checking staff session…</p>;
  return (
    <SectionCard title="Sign in required" bodyClassName="space-y-2">
      <p className="text-sm text-muted-foreground">
        Sign in with your verified staff account to access protected HR records.
      </p>
    </SectionCard>
  );
}

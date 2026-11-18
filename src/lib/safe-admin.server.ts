/**
 * Safe accessor for the Cloud admin (service-role) client.
 *
 * The service role key is a server-only Cloud secret injected into the hosted
 * runtime (preview + published). It is NOT present in the local `.env` (which
 * only holds browser-safe publishable keys) and is not injected into a local
 * `vite dev` process. When the key is missing, `supabaseAdmin` throws on first
 * access — this helper catches that and returns `null` so callers can degrade
 * gracefully instead of crashing the SSR response.
 *
 * In the hosted environment the key is always present, so this returns the
 * real admin client.
 */
export async function getSafeAdmin(): Promise<
  import("@supabase/supabase-js").SupabaseClient<any> | null
> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Touch a property to trigger lazy client creation — throws if key missing.
    void supabaseAdmin.auth;
    return supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient<any>;
  } catch {
    return null;
  }
}

/** Human-readable message for the "backend not configured" fallback state. */
export const BACKEND_NOT_CONFIGURED =
  "Cloud backend is not configured in this environment. Use the hosted preview, or add SUPABASE_SERVICE_ROLE_KEY to your local environment.";
